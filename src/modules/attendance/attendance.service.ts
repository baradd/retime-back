/* eslint-disable prefer-const */
import {
	ForbiddenException,
	HttpStatus,
	Inject,
	Injectable,
	NotFoundException,
	Query,
	UnauthorizedException,
	forwardRef,
} from '@nestjs/common';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import {
	ATTENDANCE_STATUS,
	AttendanceDocument,
	GeneralReportType,
} from './schemas/attendance.schema';
import { AttendanceRepository } from './repositories/attendance.repository';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import {
	addTwoTimeStrings,
	calculateTimeDifference,
	checkOfficePresence,
	checkTimeFormat,
	compareTimes,
	getDatesBetween,
	getTehranCurrentDateString,
	gregorianToJalaali,
	subtractDurations,
} from '../../common/utils/date-utils';
import { HolidayService } from '../holiday/holiday.service';
import { UserService } from '../user/user.service';
import { ResetTimesDto } from './dto/reset-times.dto';
import { TenantService } from '../tenant/tenant.service';
import { ManualTimeDto } from './dto/manual-time.dto';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { RequestService } from '../request/request.service';
import {
	REQUEST_STATUS,
	REQUEST_TYPE,
} from '../request/schemas/request.schema';
import { GetReportDto } from './dto/get-report.dto';
import {
	UserDocument,
	UserTypes,
	WorkingTypes,
} from '../user/schemas/user.schema';
import { GetUserWorkingTimeRegulationsDto } from './dto/get-user-working-time-regulations-dto';
import { UserMissPeriodsDto } from './dto/user-miss-periods.dto';
import CustomError from 'src/common/providers/custom-error';
import { WorkingTimeRegulationService } from '../working-time-regulation/working-time-regulation.service';
import { WorkingTimeRegulationDocument } from '../working-time-regulation/schemas/working-time-regulation.schema';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { MyReportDto } from './dto/my-report.dto';
import { TenantDocument } from '../tenant/schemas/tenant.schema';
import { IUserWorkingStatusResponse } from './dto/user-working-status.response.interface';
import { CronJobService } from 'src/common/providers/corntab.service';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { ATTEND_TYPE } from 'src/common/const/enums';
import { UserGeneralReportDto } from './dto/get-user-general-report';
import { Server } from 'socket.io';

export interface ITimeGap {
	timeFrom: string;
	timeTo: string;
}

@Injectable()
export class AttendanceService extends BaseService<AttendanceDocument> {
	private attendanceSocket: Server;
	setSocket(server: Server) {
		this.attendanceSocket = server;
	}

	constructor(
		private readonly attendanceRepository: AttendanceRepository,
		private readonly holidayService: HolidayService,
		private readonly userService: UserService,
		private readonly tenantService: TenantService,
		private readonly requestService: RequestService,
		private readonly workingTimeRegulationService: WorkingTimeRegulationService,
		private readonly cronJobService: CronJobService,
	) {
		super(attendanceRepository);
		//Closing attendances at 00:00:00 every night
		this.cronJobService.startJob(
			'59 23 * * *',
			this.closeAttendances.bind(this),
			'Asia/Tehran',
		);
	}

	async record(
		time: string,
		user: ActiveUserData,
		date: string,
		attendType: string,
	): Promise<AttendanceDocument | CustomError> {
		//Check time validation hh:mm:ss
		if (!checkTimeFormat(time)) {
			throw new CustomError(
				HttpStatus.BAD_REQUEST,
				CustomHttpCodes[4003],
				null,
				null,
				4003,
			);
		}
		/**
		 *! if date is valid so request is executed by system to update
		 */

		let attendance = await this.attendanceRepository.findOne(
			{ userId: user.id, date },
			null,
			'workingTimeRegulation',
		);

		if (
			attendance?.status === ATTENDANCE_STATUS.OFF ||
			attendance?.status === ATTENDANCE_STATUS.MISSION
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[4031],
				null,
				null,
				4031,
			);
		}

		/**
		 *! if you are not supposed to attend in office but you did so system creates a record for your attendance but without regulation
		 */
		if (!attendance) {
			const holiday = await this.holidayService.findOne({
				date,
				tenantId: user.tenantId,
			});
			attendance = await this.attendanceRepository.create({
				date,
				userId: user.id,
				workingTimeRegulationId: null,
				isHoliday: !!holiday,
				attendType,
				tenantId: user.tenantId,
			});
		}

		attendance.entriesExits = [...attendance.entriesExits, time];
		const times = attendance.entriesExits;

		if (times.length % 2 !== 0) {
			attendance.status = ATTENDANCE_STATUS.WORKING;
			attendance.attendType = attendType;
			return await attendance.save();
		}

		let userRecord = await this.userService.findById(user.id);
		if (!userRecord) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4041],
				null,
				null,
				4041,
			);
		}

		// for part time staffs
		if (userRecord.workingType === WorkingTypes.PART_TIME) {
			let totalDuration = '00:00:00';
			for (let i = 0; i < times.length - 1; i += 2) {
				totalDuration = addTwoTimeStrings(
					totalDuration,
					calculateTimeDifference(times[i], times[i + 1]),
				);
			}
			attendance.status = ATTENDANCE_STATUS.COMPLETED;
			attendance.duration = totalDuration;
			attendance.attendType = attendType;
			return await attendance.save();
		}

		//! if attendance record doesn't have any regulation so the system can not calculate
		if (!attendance.workingTimeRegulationId) {
			attendance.duration = '00:00:00';
			attendance.miss = '00:00:00';
			attendance.extra = '00:00:00';
			attendance.studying = '00:00:00';
			attendance.mission = '00:00:00';
			attendance.status = ATTENDANCE_STATUS.REJECTED;
			attendance.attendType = attendType;
			return attendance.save();
		}

		const workingTimeRegulation = JSON.parse(
			JSON.stringify(attendance),
		).workingTimeRegulation;

		const definiteEntryTime = workingTimeRegulation.entryTime;
		const definiteExitTime = workingTimeRegulation.exitTime;
		const definiteDuration = calculateTimeDifference(
			definiteEntryTime,
			definiteExitTime,
		);

		const flexibleEntryTime = addTwoTimeStrings(
			definiteEntryTime,
			workingTimeRegulation.flexible,
		);
		let flexibleExitTime = addTwoTimeStrings(flexibleEntryTime, definiteDuration);

		let legalExtraTime = addTwoTimeStrings(
			definiteExitTime,
			workingTimeRegulation.legalExtra,
		);

		let totalDuration = '00:00:00',
			totalStudying = '00:00:00',
			totalMiss = '00:00:00',
			totalExtra = '00:00:00';
		let firstValidEnter: string = null;
		for (let i = 0; i < times.length; i = i + 2) {
			let enterTime = times[i];
			let exitTime = times[i + 1];
			let nextEnterTime = times[i + 2];
			let previousExit = times[i - 1];

			// phase 1
			if (enterTime < definiteEntryTime) {
				if (exitTime <= definiteEntryTime) {
					totalStudying = addTwoTimeStrings(
						totalStudying,
						calculateTimeDifference(enterTime, exitTime),
					);

					if (nextEnterTime) {
						//I have to think about it
					} else {
						totalMiss = definiteDuration;
					}

					continue;
				}

				firstValidEnter = definiteEntryTime;
				if (exitTime <= definiteExitTime) {
					totalStudying = addTwoTimeStrings(
						totalStudying,
						calculateTimeDifference(enterTime, definiteEntryTime),
					);
					if (definiteEntryTime < exitTime && exitTime <= flexibleEntryTime) {
						enterTime = definiteEntryTime;
					}
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(definiteEntryTime, exitTime),
					);
					if (exitTime !== definiteExitTime) {
						if (nextEnterTime && nextEnterTime <= definiteExitTime) {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, nextEnterTime),
							);
						} else {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, definiteExitTime),
							);
						}
					}
					continue;
				}
				if (exitTime > definiteExitTime && exitTime <= legalExtraTime) {
					totalStudying = addTwoTimeStrings(
						totalStudying,
						calculateTimeDifference(enterTime, definiteEntryTime),
					);
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(definiteEntryTime, exitTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(definiteExitTime, exitTime),
					);
					continue;
				}
				if (exitTime > legalExtraTime) {
					totalStudying = addTwoTimeStrings(
						totalStudying,
						calculateTimeDifference(enterTime, definiteEntryTime),
					);
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(definiteEntryTime, legalExtraTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(definiteExitTime, legalExtraTime),
					);
					//darkhast ezafe kari az legal extra ta exit time
					await this.requestService.create(
						{
							type: REQUEST_TYPE.EXTRA,
							dateFrom: date,
							dateTo: date,
							timeFrom: legalExtraTime,
							timeTo: exitTime,
						},
						user,
					);
					continue;
				}
			}
			// phase 2
			if (enterTime == definiteEntryTime) {
				firstValidEnter = enterTime;
				if (exitTime <= definiteExitTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);
					if (exitTime < definiteExitTime) {
						if (nextEnterTime && nextEnterTime < definiteExitTime) {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, nextEnterTime),
							);
						} else {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, definiteExitTime),
							);
						}
					}
					continue;
				}
				if (exitTime > definiteExitTime && exitTime <= legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(definiteExitTime, exitTime),
					);
					continue;
				}
				if (exitTime > legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, legalExtraTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(definiteExitTime, legalExtraTime),
					);
					await this.requestService.create(
						{
							dateFrom: date,
							dateTo: date,
							timeFrom: legalExtraTime,
							timeTo: exitTime,
							type: REQUEST_TYPE.EXTRA,
						},
						user,
					);
					continue;
				}
			}
			//phase 3
			if (enterTime > definiteEntryTime && enterTime < flexibleEntryTime) {
				if (!firstValidEnter) {
					firstValidEnter = enterTime;
					//morning miss if is your first enter
					// totalMiss = addTwoTimeStrings(totalMiss, calculateTimeDifference(flexibleEntryTime, enterTime))
				} else {
				}
				//morning miss
				if (previousExit) {
					// totalMiss = addTwoTimeStrings(totalMiss, calculateTimeDifference(previousExit, enterTime))
				}
				flexibleExitTime = addTwoTimeStrings(firstValidEnter, definiteDuration);
				legalExtraTime = addTwoTimeStrings(
					flexibleExitTime,
					workingTimeRegulation.legalExtra,
				);
				if (exitTime <= flexibleExitTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);

					if (exitTime < flexibleExitTime) {
						if (nextEnterTime) {
							if (nextEnterTime <= flexibleExitTime) {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, nextEnterTime),
								);
							} else {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, flexibleExitTime),
								);
							}
						} else {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, flexibleExitTime),
							);
						}
					}
					continue;
				}
				if (exitTime > flexibleExitTime && exitTime <= legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(flexibleExitTime, exitTime),
					);
					continue;
				}
				if (exitTime > legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, legalExtraTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(flexibleExitTime, legalExtraTime),
					);
					//request ezafe kari az legal extra ta exit time
					await this.requestService.create(
						{
							type: REQUEST_TYPE.EXTRA,
							dateFrom: date,
							dateTo: date,
							timeFrom: legalExtraTime,
							timeTo: exitTime,
						},
						user,
					);
					continue;
				}
			}
			// phase 4
			if (enterTime >= flexibleEntryTime && enterTime < definiteExitTime) {
				if (!firstValidEnter) {
					firstValidEnter = enterTime;
					totalMiss = addTwoTimeStrings(
						totalMiss,
						calculateTimeDifference(flexibleEntryTime, enterTime),
					);
				}
				if (
					firstValidEnter >= definiteEntryTime &&
					firstValidEnter < flexibleEntryTime
				) {
					flexibleExitTime = addTwoTimeStrings(firstValidEnter, definiteDuration);
				} else {
					flexibleExitTime = addTwoTimeStrings(
						definiteExitTime,
						workingTimeRegulation.flexible,
					);
				}
				legalExtraTime = addTwoTimeStrings(
					flexibleExitTime,
					workingTimeRegulation.legalExtra,
				);
				//morning miss
				if (previousExit && previousExit > definiteEntryTime) {
					// totalMiss = addTwoTimeStrings(
					//   totalMiss,
					//   calculateTimeDifference(previousExit, enterTime),
					// );
				} else {
					// totalMiss = addTwoTimeStrings(
					//   totalMiss,
					//   calculateTimeDifference(flexibleEntryTime, enterTime),
					// );
				}
				if (exitTime <= flexibleExitTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);
					if (exitTime < flexibleExitTime) {
						if (nextEnterTime) {
							if (nextEnterTime <= flexibleExitTime) {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, nextEnterTime),
								);
							} else {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, flexibleExitTime),
								);
							}
						} else {
							totalMiss = addTwoTimeStrings(
								totalMiss,
								calculateTimeDifference(exitTime, flexibleExitTime),
							);
						}
					}
					continue;
				}
				if (exitTime > flexibleExitTime && exitTime <= legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, exitTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(flexibleExitTime, exitTime),
					);
					continue;
				}
				if (exitTime > legalExtraTime) {
					totalDuration = addTwoTimeStrings(
						totalDuration,
						calculateTimeDifference(enterTime, legalExtraTime),
					);
					totalExtra = addTwoTimeStrings(
						totalExtra,
						calculateTimeDifference(flexibleExitTime, legalExtraTime),
					);
					//request ezafe kar bezan az legal extra ta exit
					await this.requestService.create(
						{
							type: REQUEST_TYPE.EXTRA,
							dateFrom: date,
							dateTo: date,
							timeFrom: legalExtraTime,
							timeTo: exitTime,
						},
						user,
					);
					continue;
				}
			}
			// phase 5
			if (enterTime >= definiteExitTime && enterTime < flexibleExitTime) {
				//morning miss
				if (!firstValidEnter) {
					legalExtraTime = addTwoTimeStrings(
						flexibleExitTime,
						workingTimeRegulation.legalExtra,
					);
					firstValidEnter = enterTime;
					//morning miss
					totalMiss = addTwoTimeStrings(
						totalMiss,
						calculateTimeDifference(flexibleEntryTime, enterTime),
					);
					if (exitTime <= flexibleExitTime) {
						totalMiss = addTwoTimeStrings(
							totalMiss,
							calculateTimeDifference(exitTime, flexibleExitTime),
						);
						totalDuration = addTwoTimeStrings(
							totalDuration,
							calculateTimeDifference(enterTime, exitTime),
						);
					}

					if (exitTime > flexibleExitTime && exitTime <= legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(flexibleExitTime, exitTime),
						);
						totalDuration = addTwoTimeStrings(
							totalDuration,
							calculateTimeDifference(enterTime, exitTime),
						);
					}
					if (exitTime > legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(flexibleExitTime, legalExtraTime),
						);
						totalDuration = addTwoTimeStrings(
							totalDuration,
							calculateTimeDifference(enterTime, legalExtraTime),
						);

						await this.requestService.create(
							{
								type: REQUEST_TYPE.EXTRA,
								dateFrom: date,
								dateTo: date,
								timeFrom: legalExtraTime,
								timeTo: exitTime,
							},
							user,
						);
						continue;
					}
				} else {
					if (firstValidEnter === definiteEntryTime) {
						flexibleExitTime = addTwoTimeStrings(
							definiteExitTime,
							workingTimeRegulation.flexible,
						);
						legalExtraTime = addTwoTimeStrings(
							definiteExitTime,
							workingTimeRegulation.legalExtra,
						);
						if (exitTime <= legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, exitTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(enterTime, exitTime),
							);
							continue;
						}
						if (exitTime > legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, legalExtraTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(enterTime, legalExtraTime),
							);
							await this.requestService.create({
								dateFrom: date,
								dateTo: date,
								timeFrom: legalExtraTime,
								timeTo: exitTime,
								type: REQUEST_TYPE.EXTRA,
							});
							continue;
						}
					} else if (
						firstValidEnter > definiteEntryTime &&
						firstValidEnter < flexibleEntryTime
					) {
						flexibleExitTime = addTwoTimeStrings(firstValidEnter, totalDuration);
						legalExtraTime = addTwoTimeStrings(
							flexibleExitTime,
							workingTimeRegulation.legalExtra,
						);
						if (exitTime <= flexibleExitTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, exitTime),
							);
							if (nextEnterTime) {
								if (nextEnterTime < flexibleExitTime) {
									totalMiss = addTwoTimeStrings(
										totalMiss,
										calculateTimeDifference(exitTime, nextEnterTime),
									);
								} else {
									totalMiss = addTwoTimeStrings(
										totalMiss,
										calculateTimeDifference(exitTime, flexibleExitTime),
									);
								}
							} else {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, flexibleExitTime),
								);
							}
							continue;
						}
						if (exitTime > flexibleExitTime && exitTime <= legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, exitTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(flexibleExitTime, exitTime),
							);
							continue;
						}
						if (exitTime > legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, legalExtraTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(flexibleExitTime, legalExtraTime),
							);
							await this.requestService.create(
								{
									dateFrom: date,
									dateTo: date,
									timeFrom: legalExtraTime,
									timeTo: exitTime,
									type: REQUEST_TYPE.EXTRA,
								},
								user,
							);
							continue;
						}
					} else if (
						firstValidEnter >= flexibleEntryTime &&
						firstValidEnter < definiteExitTime
					) {
						flexibleExitTime = addTwoTimeStrings(
							definiteExitTime,
							workingTimeRegulation.flexible,
						);
						legalExtraTime = addTwoTimeStrings(
							flexibleExitTime,
							workingTimeRegulation.legalExtra,
						);
						// b dalil hesab shodn dar phase4 in ghesmat comment shod -__-
						// totalMiss = addTwoTimeStrings(
						// 	totalMiss,
						// 	calculateTimeDifference(previousExit, enterTime),
						// );
						if (exitTime <= flexibleExitTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, exitTime),
							);
							if (nextEnterTime) {
								if (nextEnterTime < flexibleExitTime) {
									totalMiss = addTwoTimeStrings(
										totalMiss,
										calculateTimeDifference(exitTime, nextEnterTime),
									);
								} else {
									totalMiss = addTwoTimeStrings(
										totalMiss,
										calculateTimeDifference(exitTime, flexibleExitTime),
									);
								}
							} else {
								totalMiss = addTwoTimeStrings(
									totalMiss,
									calculateTimeDifference(exitTime, flexibleExitTime),
								);
							}
							continue;
						}
						if (exitTime > flexibleExitTime && exitTime <= legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, exitTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(flexibleExitTime, exitTime),
							);
							continue;
						}
						if (exitTime > legalExtraTime) {
							totalDuration = addTwoTimeStrings(
								totalDuration,
								calculateTimeDifference(enterTime, legalExtraTime),
							);
							totalExtra = addTwoTimeStrings(
								totalExtra,
								calculateTimeDifference(flexibleExitTime, legalExtraTime),
							);
							await this.requestService.create({
								dateFrom: date,
								dateTo: date,
								timeFrom: legalExtraTime,
								timeTo: exitTime,
								type: REQUEST_TYPE.EXTRA,
							});
							continue;
						}
					}
				}
			}
			// phase 6
			if (enterTime >= flexibleExitTime && enterTime <= legalExtraTime) {
				if (!firstValidEnter) {
					legalExtraTime = addTwoTimeStrings(
						flexibleExitTime,
						workingTimeRegulation.legalExtra,
					);
					totalMiss = definiteDuration;
					if (exitTime <= legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(enterTime, exitTime),
						);
						totalDuration = addTwoTimeStrings(
							totalDuration,
							calculateTimeDifference(enterTime, exitTime),
						);
					}
					if (exitTime > legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(enterTime, legalExtraTime),
						);
						totalDuration = addTwoTimeStrings(
							totalDuration,
							calculateTimeDifference(enterTime, legalExtraTime),
						);
						await this.requestService.create(
							{
								type: REQUEST_TYPE.EXTRA,
								dateFrom: date,
								dateTo: date,
								timeFrom: legalExtraTime,
								timeTo: exitTime,
							},
							user,
						);
						continue;
					}
				} else if (firstValidEnter === definiteEntryTime) {
					legalExtraTime = addTwoTimeStrings(
						definiteExitTime,
						workingTimeRegulation.legalExtra,
					);
					if (exitTime <= legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(enterTime, exitTime),
						);
						flexibleExitTime;
					}
					if (exitTime > legalExtraTime) {
						totalExtra = addTwoTimeStrings(
							totalExtra,
							calculateTimeDifference(enterTime, legalExtraTime),
						);
						await this.requestService.create({
							dateFrom: date,
							dateTo: date,
							timeFrom: legalExtraTime,
							timeTo: exitTime,
							type: REQUEST_TYPE.EXTRA,
						});
						continue;
					}
				}
			}
			// phase 7
			if (enterTime > legalExtraTime) {
				if (!firstValidEnter) {
					totalMiss = definiteDuration;
				} else {
					totalMiss = addTwoTimeStrings(totalMiss, definiteDuration);
				}
				//request ezafe kari bezan az enter ta exit
				await this.requestService.create(
					{
						type: REQUEST_TYPE.EXTRA,
						dateFrom: date,
						dateTo: date,
						timeFrom: enterTime,
						timeTo: exitTime,
					},
					user,
				);
				continue;
			}
		}
		attendance.studying = totalStudying;
		attendance.duration = totalDuration;
		attendance.extra = totalExtra;
		attendance.miss = totalMiss;
		attendance.status = ATTENDANCE_STATUS.COMPLETED;
		attendance.attendType = attendType;

		return await attendance.save();
	}

	async createSchedule(
		createScheduleDto: CreateScheduleDto,
		activeUser?: ActiveUserData,
	): Promise<AttendanceDocument | CustomError> {
		const { dates, workingTimeRegulationId, userIds, tenantId } =
			createScheduleDto;
		let users: UserDocument[];
		// checking tenant restriction
		if (userIds.length > 0) {
			users = await this.userService.findWithOutPagination({
				_id: { $in: userIds },
			});
		} else {
			users = await this.userService.findWithOutPagination({
				tenantId,
			});
		}

		const workingTimeRegulation =
			await this.workingTimeRegulationService.findById(workingTimeRegulationId);
		// active user should have access to users that submitted
		const userTenants = users.map((user) => user.tenantId.toString());

		const childrenTenantIds = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		childrenTenantIds.push(activeUser.tenantId);
		const checkingUserTenants = userTenants.every((item) =>
			childrenTenantIds.includes(item),
		);

		if (!checkingUserTenants) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[4032],
				null,
				null,
				4032,
			);
		}
		const attendancesToCreate = [],
			attendancesToRecalculate = [];

		if (dates?.length > 0 && users?.length > 0) {
			for (let i = 0; i < dates?.length; i++) {
				const attendances = await this.findWithOutPagination({
					date: dates[i],
				});
				for (let j = 0; j < users.length; j++) {
					const userAttendanceExists = attendances.find(
						(a) => a.userId.toString() === users[j]._id.toString(),
					);

					if (userAttendanceExists) {
						// delete all request for this day
						attendancesToRecalculate.push(userAttendanceExists);
					} else {
						let user = await this.userService.findById(users[j]._id);
						if (!user) {
							throw new CustomError(
								HttpStatus.NOT_FOUND,
								CustomHttpCodes[4041],
								null,
								null,
								4041,
							);
						}
						let holiday = await this.holidayService.findOne({
							date: dates[i],
							tenantId: user.tenantId,
						});

						if (dates[i] < getTehranCurrentDateString()) {
							attendancesToCreate.push({
								date: dates[i],
								status: ATTENDANCE_STATUS.ABSENCE,
								mission: '00:00:00',
								duration: '00:00:00',
								miss: calculateTimeDifference(
									workingTimeRegulation.entryTime,
									workingTimeRegulation.exitTime,
								),
								extra: '00:00:00',
								studying: '00:00:00',
								entriesExists: [],
								workingTimeRegulationId,
								isHoliday: !!holiday, //isJalaaliHoliday(dates[i]),
								userId: users[j]._id,
								tenantId: user.tenantId,
							});
						} else {
							attendancesToCreate.push({
								date: dates[i],
								status: ATTENDANCE_STATUS.ABSENCE,
								mission: '00:00:00',
								duration: '00:00:00',
								miss: '00:00:00',
								extra: '00:00:00',
								studying: '00:00:00',
								entriesExists: [],
								workingTimeRegulationId,
								isHoliday: !!holiday, //isJalaaliHoliday(dates[i]),
								userId: users[j]._id,
								tenantId: user.tenantId,
							});
						}
					}
				}
			}
		}

		await this.recalculate(attendancesToRecalculate, workingTimeRegulationId);
		return await this.create(attendancesToCreate);
	}

	async recalculate(
		attendances: AttendanceDocument[],
		workingTimeRegulationId: string | null,
	) {
		let times = [];
		let previousAttendancesToClose: string[] = [];
		const totalRequest = [];
		for (let i = 0; i < attendances.length; i++) {
			// reject all request for this time
			//It should has better functionality that means request those don't have any conflict should not be removed and rest of them should get rejected
			let requests = await this.requestService.findWithOutPagination({
				userId: attendances[i].userId,
				$and: [
					{ dateFrom: { $lte: attendances[i].date } },
					{ dateTo: { $gte: attendances[i].date } },
				],
				$or: [
					{ status: REQUEST_STATUS.CONFIRMED },
					{ status: REQUEST_STATUS.COUNTED },
					{ status: REQUEST_STATUS.WAITING_CONFIRMATION },
				],
			});
			//avoid consider daily request several times
			for (let request of requests) {
				if (
					!totalRequest.some((tr) => tr._id.toString() === request._id.toString())
				) {
					totalRequest.push(request);
				}
			}
		}
		const totalRequestIds = totalRequest.map((tr) => tr._id.toString());
		await this.requestService.reject(totalRequestIds);

		for (let i = 0; i < attendances.length; i++) {
			if (!workingTimeRegulationId) {
				await this.attendanceRepository.deleteById(attendances[i]._id as string);
				continue;
			}
			times = attendances[i].entriesExits;
			await this.updateById(attendances[i]._id, {
				miss: '00:00:00',
				extra: '00:00:00',
				duration: '00:00:00',
				studying: '00:00:00',
				mission: '00:00:00',
				entriesExits: [],
				workingTimeRegulationId,
			});

			for (let j = 0; j < times.length; j++) {
				await this.record(
					times[j],
					{ id: attendances[i].userId, tenantId: attendances[i].tenantId },
					attendances[i].date,
					attendances[i].attendType,
				);
			}
			previousAttendancesToClose.push(attendances[i]._id.toString());
		}

		await this.closeAttendances(previousAttendancesToClose);
	}

	async resetTimes(
		resetTimesDto: ResetTimesDto,
		activeUser: ActiveUserData,
	): Promise<AttendanceDocument | CustomError> {
		let childrenIds = await this.tenantService.childrenIds(activeUser.tenantId);
		childrenIds.push(activeUser.tenantId);
		let splittedTimes = resetTimesDto.times.split(',');
		splittedTimes.sort();
		const attendance = await this.attendanceRepository.findOne({
			userId: resetTimesDto.userId,
			date: resetTimesDto.date,
		});
		if (!attendance) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4042],
				null,
				null,
				4042,
			);
		}

		//remove all request for this day
		// await this.requestService.updateMany(
		// 	{
		// 		userId: attendance.userId,
		// 		dateFrom: { $lte: attendance.date },
		// 		dateTo: { $gte: attendance.date },
		// 	},
		// 	{ status: REQUEST_STATUS.REJECTED },
		// );
		if (!childrenIds.includes(attendance.tenantId.toString())) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[4033],
				null,
				null,
				4033,
			);
		}
		//inja tamam request hasho pak kon ya dobare khodet bezan  vali ezafe kari hasho pak kon
		attendance.miss = '00:00:00';
		attendance.duration = '00:00:00';
		attendance.extra = '00:00:00';
		attendance.studying = '00:00:00';
		attendance.status = ATTENDANCE_STATUS.ABSENCE;
		attendance.entriesExits = [];
		await attendance.save();

		for (let time of splittedTimes) {
			if (time.split(':').length === 2) {
				time = time + ':00';
			}
			await this.record(
				time.trim(),
				{ id: attendance.userId, tenantId: attendance.tenantId },
				attendance.date,
				resetTimesDto.attendType ? resetTimesDto.attendType : ATTEND_TYPE.SYSTEM,
			);
		}
		await this.closeAttendances([attendance._id.toString()]);
		let updatedAttendance = await this.attendanceRepository.findById(
			attendance._id as string,
		);

		// await this.recalculate(
		// 	[updatedAttendance],
		// 	updatedAttendance.workingTimeRegulationId,
		// );
		return attendance;
	}

	async manualTime(manualTimeDto: ManualTimeDto, activeUser: ActiveUserData) {
		let userRecord: UserDocument = await this.userService.findById(activeUser.id);

		if (userRecord.manualTimeCounter == userRecord.maxManualTime) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40331],
				null,
				null,
				40331,
			);
		}

		const request = await this.requestService.findOne({
			dateFrom: { $lte: manualTimeDto.date },
			dateTo: { $gte: manualTimeDto.date },
			$or: [
				{ type: REQUEST_TYPE.DAILY_LEAVE },
				{ type: REQUEST_TYPE.DAILY_MISSION },
			],
			userId: activeUser.id,
		});

		if (request) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40331],
				null,
				null,
				40331,
			);
		}

		const attendance = await this.attendanceRepository.findOne({
			userId: activeUser.id,
			date: manualTimeDto.date,
		});

		if (!attendance) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4042],
				null,
				null,
				4042,
			);
		}

		let times = attendance.entriesExits;

		times.push(manualTimeDto.time);
		await this.resetTimes(
			{
				times: times.join(','),
				date: manualTimeDto.date,
				userId: activeUser.id,
				attendType: ATTEND_TYPE.MANUAL,
			},
			activeUser,
		);
		userRecord.manualTimeCounter++;
		await userRecord.save();
	}

	async generalReport(getReportDto: GetReportDto) {
		let attendances = await this.attendanceRepository.find(
			{
				date: {
					$gte: getReportDto.dateFrom,
					$lte: getReportDto.dateTo,
				},
				userId: { $in: getReportDto.userIds },
			},
			null,
			getReportDto.page,
			getReportDto.size,
			getReportDto.sort,
			'user',
		);
		let result: { [key: string]: any } = {};
		for (let i = 0; i < attendances.length; i++) {
			// Initialize result[userId] as an object if it doesn't exist
			if (!result[attendances[i].userId]) {
				result[attendances[i].userId] = {
					totalExtra: '00:00:00',
					totalMiss: '00:00:00',
					totalDuration: '00:00:00',
					name: '',
					lastname: '',
				};
			}
			result[attendances[i].userId].totalExtra = addTwoTimeStrings(
				result[attendances[i].userId].totalExtra,
				attendances[i].extra,
			);
			result[attendances[i].userId].totalMiss = addTwoTimeStrings(
				result[attendances[i].userId].totalMiss,
				attendances[i].miss,
			);
			result[attendances[i].userId].totalDuration = addTwoTimeStrings(
				result[attendances[i].userId].totalDuration,
				attendances[i].duration,
			);
			result[attendances[i].userId].name = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.firstname;
			result[attendances[i].userId].lastname = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.lastname;
			result[attendances[i].userId].remainingLeave = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.maxDailyLeave;
		}
		let finalResult: any = [];
		for (const key in result) {
			if (result.hasOwnProperty(key)) {
				finalResult.push(result[key]);
			}
		}
		return finalResult;
	}

	async getMyReport(myReportDto: MyReportDto, activeUser: ActiveUserData) {
		let attendances = await this.attendanceRepository.findWithOutPagination({
			$and: [
				{ date: { $gte: myReportDto.dateFrom } },
				{ date: { $lte: myReportDto.dateTo } },
				{ userId: activeUser.id },
			],
		});
		let result = {
			totalExtra: '00:00:00',
			totalMiss: '00:00:00',
			totalMission: '00:00:00',
			totalDuration: '00:00:00',
		};

		for (let i = 0; i < attendances.length; i++) {
			result.totalDuration = addTwoTimeStrings(
				attendances[i].duration,
				result.totalDuration,
			);
			result.totalExtra = addTwoTimeStrings(
				attendances[i].extra,
				result.totalExtra,
			);
			result.totalMiss = addTwoTimeStrings(attendances[i].miss, result.totalMiss);

			result.totalMission = addTwoTimeStrings(
				attendances[i].mission,
				result.totalMission,
			);
		}
		return result;
	}

	groupBy<T, K extends keyof any>(
		array: T[],
		getKey: (item: T) => K,
	): Record<K, T[]> {
		return array.reduce(
			(accumulator, currentItem) => {
				const key = getKey(currentItem);
				if (!accumulator[key]) {
					accumulator[key] = [];
				}
				accumulator[key].push(currentItem);
				return accumulator;
			},
			{} as Record<K, T[]>,
		);
	}

	async getUserWorkingTimeRegulations(
		getUserWorkingTimeRegulationsDto: GetUserWorkingTimeRegulationsDto,
	) {
		type SimplifiedAttendance = {
			date: string;
			workingTimeRegulationId: string;
		};
		const attendanceRegulations: SimplifiedAttendance[] = [];
		let workingTimeRegulations: WorkingTimeRegulationDocument[] = [];
		let attendances = await this.attendanceRepository.findWithOutPagination({
			userId: getUserWorkingTimeRegulationsDto.userId,
			$and: [
				{ date: { $gte: getUserWorkingTimeRegulationsDto.dateFrom } },
				{ date: { $lte: getUserWorkingTimeRegulationsDto.dateTo } },
			],
		});
		for (const { workingTimeRegulationId, date } of attendances) {
			attendanceRegulations.push({ workingTimeRegulationId, date });
			if (
				!workingTimeRegulations.some(
					(workingTimeRegulation) =>
						workingTimeRegulation?._id == workingTimeRegulationId?.toString(),
				)
			) {
				workingTimeRegulations.push(
					await this.workingTimeRegulationService.findById(workingTimeRegulationId),
				);
			}
		}
		return { attendanceRegulations, workingTimeRegulations };
	}

	async getUserMissPeriods(
		userMissPeriodsDto: UserMissPeriodsDto,
		activeUser: ActiveUserData,
	): Promise<any> {
		const attendance = await this.attendanceRepository.findOne(
			{ date: userMissPeriodsDto.date, userId: activeUser.id },
			null,
			'workingTimeRegulation',
		);

		const workingTimeRegulation = JSON.parse(
			JSON.stringify(attendance),
		)?.workingTimeRegulation;
		if (!workingTimeRegulation) {
			throw new CustomError(
				HttpStatus.NOT_ACCEPTABLE,
				CustomHttpCodes[4036],
				null,
				null,
				4036,
			);
		}
		const definiteEntryTime = workingTimeRegulation.entryTime;
		const definiteExitTime = workingTimeRegulation.exitTime;
		const flexibleEntryTime = addTwoTimeStrings(
			definiteEntryTime,
			workingTimeRegulation.flexible,
		);
		let flexibleExitTime = addTwoTimeStrings(
			definiteExitTime,
			workingTimeRegulation.flexible,
		);
		let entriesExits = attendance.entriesExits;

		let requests = await this.requestService.findWithOutPagination({
			dateFrom: userMissPeriodsDto.date,
			dateTo: userMissPeriodsDto.date,
			userId: activeUser.id,
			$and: [
				{
					$or: [
						{ status: REQUEST_STATUS.CONFIRMED },
						{ status: REQUEST_STATUS.COUNTED },
						{ status: REQUEST_STATUS.WAITING_CONFIRMATION },
					],
				},
				{
					$or: [
						{ type: REQUEST_TYPE.HOURLY_LEAVE },
						{ type: REQUEST_TYPE.HOURLY_MISSION },
					],
				},
			],
		});

		for (let request of requests) {
			entriesExits.push(request.timeFrom);
			entriesExits.push(request.timeTo);
		}

		let { time: firstValidEnter, isReal } = this.findFirstValidEnter(
			workingTimeRegulation,
			entriesExits,
		);

		if (!isReal) {
			//User record a time before definite entry and and exit after that so your first valid enter is definite entry
			entriesExits.push(workingTimeRegulation.entryTime);
		}

		if (
			firstValidEnter >= workingTimeRegulation.entryTime &&
			firstValidEnter <= flexibleEntryTime
		) {
			flexibleExitTime = addTwoTimeStrings(
				firstValidEnter,
				calculateTimeDifference(
					workingTimeRegulation.entryTime,
					workingTimeRegulation.exitTime,
				),
			);
		}
		entriesExits = entriesExits.filter((time) => time >= firstValidEnter);
		entriesExits.sort();

		let result: { timeFrom: string; timeTo: string }[] = [];
		for (let i = 0; i < entriesExits.length; i += 2) {
			if (entriesExits[i + 1] <= flexibleExitTime) {
				if (entriesExits[i + 2] && entriesExits[i + 2] < flexibleExitTime) {
					if (entriesExits[i + 1] !== entriesExits[i + 2]) {
						result.push({
							timeFrom: entriesExits[i + 1],
							timeTo: entriesExits[i + 2],
						});
					}
				} else {
					if (entriesExits[i + 1] !== flexibleExitTime) {
						result.push({ timeFrom: entriesExits[i + 1], timeTo: flexibleExitTime });
					}
				}
			}
		}
		if (
			firstValidEnter > flexibleEntryTime &&
			firstValidEnter <= flexibleExitTime
		) {
			result.push({
				timeFrom: flexibleEntryTime,
				timeTo: firstValidEnter,
			});
		} else if (firstValidEnter > flexibleEntryTime) {
			result.push({
				timeFrom: flexibleEntryTime,
				timeTo: firstValidEnter,
			});
		}
		return result;
	}

	async userWorkingStatus(getQueryDto: GetQueryDto, activeUser: ActiveUserData) {
		let user: UserDocument = await this.userService.findById(activeUser.id);
		let tenant: TenantDocument;

		if (user.userType === UserTypes.SYSTEM) {
			tenant = await this.tenantService.findById(activeUser.tenantId);
		} else {
			tenant = await this.tenantService.findHeadQuarterOrBranch(
				activeUser.tenantId,
			);
		}

		const childrenTenantIds = await this.tenantService.childrenIds(
			tenant._id as string,
		);

		let filter: any;
		filter = getQueryDto?.filters;
		if (filter) {
			filter = JSON.parse(filter);
			filter.tenantId = { $in: childrenTenantIds.concat(activeUser.tenantId) };
		} else {
			filter = {
				tenantId: { $in: childrenTenantIds.concat(activeUser.tenantId) },
			};
		}

		const tehranDateString = getTehranCurrentDateString();

		filter.date = { $eq: tehranDateString };
		getQueryDto.populate = 'userId';
		getQueryDto.filters = JSON.stringify(filter);

		let attendances = await this.findAll(getQueryDto);

		const data = JSON.parse(JSON.stringify(attendances.data));
		let result: IUserWorkingStatusResponse[] = [];
		for (let { status, userId } of data) {
			let user = result.push({
				status,
				name: userId.firstname + ' ' + userId.lastname,
				userType: userId.userType,
				workingType: userId.workingType,
			});
		}

		return { data: result, count: attendances.count };
	}

	closeAttendances(): Promise<AttendanceDocument[]>;
	closeAttendances(attendanceIds?: string[]): Promise<AttendanceDocument[]>;

	async closeAttendances(
		attendanceIds?: string[],
	): Promise<AttendanceDocument[]> {
		const today = new Date();

		// Extract only the date part (year, month, day)
		const year = today.getFullYear();
		const month = today.getMonth() + 1; // Months are zero-based, so add 1
		const day = today.getDate();
		const currentDate = `${year}-${month.toString().padStart(2, '0')}-${day
			.toString()
			.padStart(2, '0')}`;

		let attendances: AttendanceDocument[];
		if (attendanceIds) {
			attendances = await this.attendanceRepository.findWithOutPagination(
				{ _id: { $in: attendanceIds } },
				'workingTimeRegulation',
			);
		} else {
			attendances = await this.attendanceRepository.findWithOutPagination(
				{ date: currentDate },
				'workingTimeRegulation',
			);
		}

		for (let attendance of attendances) {
			let workingTimeRegulation = JSON.parse(
				JSON.stringify(attendance),
			).workingTimeRegulation;
			if (!workingTimeRegulation) {
				attendance.status = ATTENDANCE_STATUS.REJECTED;
				await attendance.save();
				continue;
			}
			switch (attendance.status) {
				case ATTENDANCE_STATUS.WORKING: {
					attendance.status = ATTENDANCE_STATUS.ABANDONED;
					if (attendance.entriesExits.length === 1) {
						attendance.miss = calculateTimeDifference(
							workingTimeRegulation.entryTime,
							workingTimeRegulation.exitTime,
						);
					}
					break;
				}
				case ATTENDANCE_STATUS.ABSENCE: {
					const isPast = new Date(attendance.date) <= new Date(currentDate);
					if (isPast) {
						attendance.miss = calculateTimeDifference(
							workingTimeRegulation.entryTime,
							workingTimeRegulation.exitTime,
						);
					}
				}
			}

			await attendance.save();
		}
		return attendances;
	}

	findFirstValidEnter(
		workingTimeRegulation: WorkingTimeRegulationDocument,
		entriesExists: string[],
	): any | undefined {
		const flexibleExitTime = addTwoTimeStrings(
			workingTimeRegulation.exitTime,
			workingTimeRegulation.flexible,
		);
		let exitTimes: string[] = [],
			enterTime: string[] = [],
			firstValidEnter: string;
		entriesExists.sort();
		for (let i = 0; i < entriesExists.length; i += 2) {
			enterTime.push(entriesExists[i]);
			exitTimes.push(entriesExists[i + 1]);
		}

		for (let i = 0; i < entriesExists.length; i++) {
			if (
				workingTimeRegulation.entryTime <= entriesExists[i] &&
				entriesExists[i] < flexibleExitTime
			) {
				firstValidEnter = entriesExists[i];
				break;
			}
		}

		if (exitTimes.includes(firstValidEnter)) {
			return { time: workingTimeRegulation.entryTime, isReal: false };
		}
		return { time: firstValidEnter, isReal: true };
	}

	async userGeneralReport(getUserReport: UserGeneralReportDto, userId: string) {
		let attendances = await this.attendanceRepository.find(
			{
				date: {
					$gte: getUserReport.dateFrom,
					$lte: getUserReport.dateTo,
				},
				userId,
			},
			null,
			null,
			null,
			null,
			'user workingTimeRegulation',
		);
		let result: { [key: string]: any } = {};
		for (let i = 0; i < attendances.length; i++) {
			if (!JSON.parse(JSON.stringify(attendances[i])).workingTimeRegulation) {
				throw new CustomError(
					HttpStatus.NOT_FOUND,
					CustomHttpCodes[4046],
					null,
					null,
					4046,
				);
			}
			if (!result[attendances[i].userId]) {
				result[attendances[i].userId] = {
					totalExtra: '00:00:00',
					totalMiss: '00:00:00',
					totalDuration: '00:00:00',
					totalRealDuration: '00:00:00',
					name: '',
					lastname: '',
				};
			}
			result[attendances[i].userId].totalExtra = addTwoTimeStrings(
				result[attendances[i].userId].totalExtra,
				attendances[i].extra,
			);
			result[attendances[i].userId].totalMiss = addTwoTimeStrings(
				result[attendances[i].userId].totalMiss,
				attendances[i].miss,
			);
			result[attendances[i].userId].totalDuration = addTwoTimeStrings(
				result[attendances[i].userId].totalDuration,
				attendances[i].duration,
			);

			result[attendances[i].userId].totalPureDuration = subtractDurations(
				result[attendances[i].userId].totalDuration,
				result[attendances[i].userId].totalExtra,
			);
			const attendance = JSON.parse(JSON.stringify(attendances[i]));
			const fakeMiss = subtractDurations(
				attendance.workingTimeRegulation.exitTime,
				attendance.workingTimeRegulation.entryTime,
			);
			result[attendances[i].userId].totalRealDuration = addTwoTimeStrings(
				result[attendances[i].userId].totalRealDuration,
				fakeMiss,
			);
			result[attendances[i].userId].name = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.firstname;
			result[attendances[i].userId].lastname = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.lastname;
			result[attendances[i].userId].remainingLeave = JSON.parse(
				JSON.stringify(attendances[i]),
			).user?.maxDailyLeave;
		}
		let finalResult: any = [];
		for (const key in result) {
			if (result.hasOwnProperty(key)) {
				finalResult.push(result[key]);
			}
		}
		return finalResult;
	}

	async recordByTiamDevice(data: any) {
		const { cmd, sn, count, logindex, record } = data;

		for (let rec of record) {
			const { enrollid, time, mode, inout, event, temp, verifymode } = rec;

			const user: UserDocument = await this.userService.findOne({
				userCode: enrollid.toString(),
			});
			if (!user) {
				continue;
			}

			const activeUser: ActiveUserData = {
				id: user._id as string,
				email: user.email,
				fullName: user.firstname + ' ' + user.lastname,
				groups: [],
				phoneNo: user.phoneNo,
				tenantId: user.tenantId,
				type: user.userType,
			};

			console.log(
				this.extractTime(time),
				activeUser,
				this.extractDate(time),
				this.detectAttendType(mode),
			);
			await this.record(
				this.extractTime(time),
				activeUser,
				this.extractDate(time),
				this.detectAttendType(mode),
			);
		}
	}

	detectAttendType(mode: number) {
		const attendType = {
			0: 'fingerprint',
			1: 'card',
			2: 'password',
			8: 'face',
		};
		return attendType[mode];
	}

	extractTime(dateTime: string) {
		let time = dateTime.split(' ')[1];
		const [hour, minute, second] = time.split(':');
		return `${hour}:${minute}:00`;
	}

	extractDate(dateTime: string) {
		let date = dateTime.split(' ')[0];
		return date;
	}
}
