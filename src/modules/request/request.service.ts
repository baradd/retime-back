import {
	BadRequestException,
	ForbiddenException,
	HttpStatus,
	Inject,
	Injectable,
	NotFoundException,
	forwardRef,
} from '@nestjs/common';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import {
	REQUEST_STATUS,
	REQUEST_TYPE,
	RequestDocument,
} from './schemas/request.schema';
import { RequestRepositoryImpl } from './repositories/request.repository';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import {
	addTwoTimeStrings,
	calculateDateDifference,
	calculateTimeDifference,
	checkOfficePresence,
	compareTimes,
	getDatesBetween,
	getTehranCurrentDateString,
	subtractDurations,
} from 'src/common/utils/date-utils';
import { AttendanceService } from '../attendance/attendance.service';
import {
	Attendance,
	ATTENDANCE_STATUS,
	AttendanceDocument,
} from '../attendance/schemas/attendance.schema';
import CustomError from 'src/common/providers/custom-error';
import { UpdateStatusDto } from './dto/update-status.dto';
import { TenantService } from '../tenant/tenant.service';
import { UserService } from '../user/user.service';
import {
	UserDocument,
	UserTypes,
	WorkingTypes,
} from '../user/schemas/user.schema';
import { UpdateWriteOpResult } from 'mongoose';
import { TenantTypes } from 'src/common/const/enums';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';

@Injectable()
export class RequestService extends BaseService<RequestDocument> {
	constructor(
		private readonly requestRepository: RequestRepositoryImpl,
		@Inject(forwardRef(() => AttendanceService))
		private readonly attendanceService: AttendanceService,
		private readonly tenantService: TenantService,
		private readonly userService: UserService,
	) {
		super(requestRepository);
	}
	/**
	 * create Requests (extra, dailyLeave, hourlyLeave, dailyMission, hourlyMission, selfExtra)
	 * @param CreateRequestDto
	 * @param activeUser
	 * @returns Request Document Or Custom error
	 */
	async create(
		createRequestDto: CreateRequestDto,
		user?: ActiveUserData,
	): Promise<RequestDocument | CustomError> {
		const { type, dateFrom, dateTo, timeFrom, timeTo } = createRequestDto;
		let userRecord = await this.userService.findById(user.id);

		// get ancestors to find request's approvers
		let ancestors: string[] = await this.tenantService.getAncestorIds(
			userRecord.tenantId,
		);

		//* time validation
		if (createRequestDto.timeFrom > createRequestDto.timeTo) {
			throw new CustomError(
				HttpStatus.BAD_REQUEST,
				CustomHttpCodes[4002],
				null,
				null,
				4002,
			);
		}

		//* part time staffs are not allowed to submit leave requests
		if (
			userRecord.workingType === WorkingTypes.PART_TIME &&
			(type === REQUEST_TYPE.HOURLY_LEAVE || type === REQUEST_TYPE.HOURLY_MISSION)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[4035],
				null,
				null,
				4035,
			);
		}

		let userTenant = await this.tenantService.findById(userRecord.tenantId);

		ancestors.push(userRecord.tenantId.toString());

		/**
		 ** determine approvers for each type of users
		 * - normal and personnel -> lead(same tenant), hrManager, ceo, sysadmin(ancestors)
		 * - lead ->  hrManager, ceo, sysadmin(ancestors)
		 * - manager ->  hrManager, ceo, sysadmin(ancestors)
		 * - hrManager -> ceo, sysAdmin(ancestors)
		 */
		let approverRoles = [UserTypes.SYSTEM, UserTypes.CEO];
		if (
			userRecord.userType !== UserTypes.HR_MANAGER &&
			userRecord.userType !== UserTypes.CEO
		) {
			approverRoles.push(UserTypes.HR_MANAGER);
		}

		if (
			userRecord.userType === UserTypes.NORMAL ||
			userRecord.userType === UserTypes.PERSONNEL
		) {
			approverRoles.push(UserTypes.LEAD);
		}

		let approvers = await this.userService.findWithOutPagination({
			$and: [
				{ tenantId: { $in: ancestors } },
				{
					userType: { $in: approverRoles },
				},
			],
		});

		let approverIds = approvers.map((approver) => approver._id.toString());

		switch (type) {
			case REQUEST_TYPE.EXTRA: {
				return await this.requestRepository.create({
					dateFrom,
					dateTo: dateFrom,
					timeFrom,
					timeTo,
					type: REQUEST_TYPE.EXTRA,
					status: userRecord.autoCalculateExtraHours
						? REQUEST_STATUS.WAITING_CONFIRMATION
						: REQUEST_STATUS.IN_PROGRESS,
					userId: user.id,
					approvers: approverIds,
					tenantId: userRecord.tenantId,
					modifiedAt: new Date(),
				});
				break;
			}

			case REQUEST_TYPE.DAILY_LEAVE: {
				const datesBetween = getDatesBetween(dateFrom, dateTo);

				//Check Request Overlap
				let requestExists = await this.requestRepository.findOne({
					$and: [
						{ dateFrom: { $lte: createRequestDto.dateFrom } },
						{ dateTo: { $gte: createRequestDto.dateTo } },
						{ userId: user.id },
						{
							$or: [
								{ status: REQUEST_STATUS.CONFIRMED },
								{ status: REQUEST_STATUS.COUNTED },
								{ status: REQUEST_STATUS.WAITING_CONFIRMATION },
							],
						},
					],
				});

				//* While user is submitting daily leave request. No other requests should be filed during these days.
				if (requestExists) {
					throw new CustomError(
						HttpStatus.CONFLICT,
						CustomHttpCodes[4092],
						null,
						null,
						4092,
					);
				}
				const attendances = await this.attendanceService.findWithOutPagination(
					{
						userId: user.id,
						date: {
							$gte: dateFrom,
							$lte: dateTo,
						},
					},
					'workingTimeRegulation',
				);

				//* for those days that users wants to submit a daily leave request, attendances should be defined
				if (attendances.length !== datesBetween.length) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[4036],
						null,
						null,
						4036,
					);
				}
				let totalLeaveHour = '00:00:00';
				for (let i = 0; i < attendances.length; i++) {
					let workingTimeRegulation = JSON.parse(
						JSON.stringify(attendances[i]),
					).workingTimeRegulation;
					totalLeaveHour = addTwoTimeStrings(
						totalLeaveHour,
						calculateTimeDifference(
							workingTimeRegulation.entryTime,
							workingTimeRegulation.exitTime,
						),
					);
					//* If user attended at office so he is not allowed to submit a daily request
					if (attendances[i].entriesExits.length > 0) {
						throw new CustomError(
							HttpStatus.FORBIDDEN,
							`${CustomHttpCodes[4038]} ${attendances[i].date}`,
							null,
							null,
							4038,
						);
					}
				}

				// if (compareTimes(userRecord.maxDailyLeave, totalLeaveHour)) {
				// 	// user does not have sufficient hours to submit a request
				// 	throw new CustomError(
				// 		HttpStatus.FORBIDDEN,
				// 		CustomHttpCodes[4037],
				// 		null,
				// 		null,
				// 		4037,
				// 	);
				// }
				return await this.requestRepository.create({
					...createRequestDto,
					status: REQUEST_STATUS.WAITING_CONFIRMATION,
					type: REQUEST_TYPE.DAILY_LEAVE,
					userId: user.id,
					tenantId: userRecord.tenantId,
					approvers: approverIds,
					modifiedAt: new Date(),
				});
				break;
			}

			case REQUEST_TYPE.HOURLY_LEAVE: {
				// if (
				// 	userRecord.maxDailyLeave <
				// 	calculateTimeDifference(createRequestDto.timeFrom, createRequestDto.timeTo)
				// ) {
				// 	//* user does not have sufficient leaveHours to submit a request
				// 	throw new CustomError(
				// 		HttpStatus.FORBIDDEN,
				// 		CustomHttpCodes[4039],
				// 		null,
				// 		null,
				// 		4039,
				// 	);
				// }

				const attendance = await this.attendanceService.findOne(
					{
						date: dateFrom,
						userId: user.id,
					},
					null,
					'workingTimeRegulation',
				);

				if (attendance?.workingTimeRegulation?.forbiddenLeaveHours) {
					const forbiddenLeaveHours =
						attendance.workingTimeRegulation.forbiddenLeaveHours;
					for (let i = 0; i < forbiddenLeaveHours.length; i += 2) {
						const forbiddenFrom = forbiddenLeaveHours[i];
						const forbiddenTo = forbiddenLeaveHours[i + 1];

						if (
							(createRequestDto.timeFrom >= forbiddenFrom &&
								createRequestDto.timeFrom < forbiddenTo) ||
							(createRequestDto.timeTo >= forbiddenFrom &&
								createRequestDto.timeTo <= forbiddenTo)
						) {
							throw new CustomError(
								HttpStatus.FORBIDDEN,
								CustomHttpCodes[4005],
								null,
								null,
								4005,
							);
						}
					}
				}

				if (
					attendance.status === ATTENDANCE_STATUS.ABSENCE ||
					attendance.status === ATTENDANCE_STATUS.WORKING ||
					attendance.status === ATTENDANCE_STATUS.ABANDONED ||
					attendance.status === ATTENDANCE_STATUS.REJECTED ||
					attendance.status === ATTENDANCE_STATUS.OFF
				) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40310],
						null,
						null,
						40310,
					);
				}

				if (attendance.miss === '00:00:00') {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40311],
						null,
						null,
						40311,
					);
				}

				const workingTimeRegulation = JSON.parse(
					JSON.stringify(attendance),
				).workingTimeRegulation;

				const definiteEnterTime = workingTimeRegulation.entryTime;
				const flexibleEnterTime = addTwoTimeStrings(
					definiteEnterTime,
					workingTimeRegulation.flexible,
				);
				const definiteExitTime = workingTimeRegulation.exitTime;
				const definiteDuration = calculateTimeDifference(
					definiteEnterTime,
					definiteExitTime,
				);
				let flexibleExitTime: string = addTwoTimeStrings(
					definiteExitTime,
					workingTimeRegulation.flexible,
				);
				let validEnterTime: string;
				const entriesExits = attendance.entriesExits;

				for (let i = 0; i < entriesExits.length; i++) {
					if (
						entriesExits[i] >= definiteEnterTime &&
						entriesExits[i] < flexibleExitTime
					) {
						validEnterTime = entriesExits[i];
						break;
					}
				}
				if (
					validEnterTime >= definiteEnterTime &&
					validEnterTime < flexibleEnterTime
				) {
					flexibleExitTime = addTwoTimeStrings(validEnterTime, definiteDuration);
				} else {
					flexibleExitTime = addTwoTimeStrings(flexibleEnterTime, definiteDuration);
				}

				if (!(timeFrom >= flexibleEnterTime) || !(timeTo <= flexibleExitTime)) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						'You are not allowed to make request out of flexible enter and exit time',
					);
				}
				const wasInOffice = checkOfficePresence(entriesExits, timeFrom, timeTo);

				//! You are not allowed to record a leave in the time when you where in the office
				if (wasInOffice) {
					throw new CustomError(
						HttpStatus.CONFLICT,
						CustomHttpCodes[4091],
						null,
						null,
						4091,
					);
				}
				const requests = await this.requestRepository.findWithOutPagination({
					$and: [
						{ status: { $ne: REQUEST_STATUS.REJECTED } },
						{ status: { $ne: REQUEST_STATUS.SYSTEM_REJECTED } },
					],
					dateFrom: dateFrom,
					userId: user.id,
				});

				const enterTimes = [],
					exitTimes = [];
				for (const request of requests) {
					enterTimes.push(request.timeFrom);
					exitTimes.push(request.timeTo);
				}

				//! You are not allowed record request with overlap
				if (this.checkRequestOverlap(enterTimes, exitTimes, timeFrom, timeTo)) {
					throw new CustomError(
						HttpStatus.CONFLICT,
						CustomHttpCodes[4092],
						null,
						null,
						4092,
					);
				}

				if (
					!wasInOffice ||
					(timeFrom >= entriesExits[entriesExits.length - 1] &&
						timeTo <= flexibleExitTime)
				) {
					return await this.requestRepository.create({
						...createRequestDto,
						dateFrom: dateFrom,
						dateTo: dateFrom,
						status: REQUEST_STATUS.WAITING_CONFIRMATION,
						userId: user.id,
						type: REQUEST_TYPE.HOURLY_LEAVE,
						tenantId: userRecord.tenantId,
						approvers: approverIds,
						modifiedAt: new Date(),
					});
				} else {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40312],
						null,
						null,
						40312,
					);
				}

				break;
			}

			case REQUEST_TYPE.DAILY_MISSION: {
				const datesBetween = getDatesBetween(dateFrom, dateTo);
				const attendances = await this.attendanceService.findWithOutPagination({
					userId: user.id,
					date: {
						$gte: dateFrom,
						$lte: dateTo,
					},
				});
				//* for those days that users wants to submit a daily leave request, attendances should be defined
				if (attendances.length !== datesBetween.length) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[4036],
						null,
						null,
						4036,
					);
				}

				//Check Request Overlap
				let requestExists = await this.requestRepository.findOne({
					$and: [
						{ dateFrom: { $lte: createRequestDto.dateFrom } },
						{ dateTo: { $gte: createRequestDto.dateTo } },
						{ userId: user.id },
						{
							$or: [
								{ status: REQUEST_STATUS.CONFIRMED },
								{ status: REQUEST_STATUS.COUNTED },
								{ status: REQUEST_STATUS.WAITING_CONFIRMATION },
							],
						},
					],
				});

				//* While user is submitting daily leave request. No other requests should be filed during these days.
				if (requestExists) {
					throw new CustomError(
						HttpStatus.CONFLICT,
						CustomHttpCodes[4092],
						null,
						null,
						4092,
					);
				}

				for (let i = 0; i < attendances.length; i++) {
					if (attendances[i].entriesExits.length > 0) {
						throw new CustomError(
							HttpStatus.FORBIDDEN,
							CustomHttpCodes[40313],
							null,
							null,
							40313,
						);
					}
				}

				return await this.requestRepository.create({
					...createRequestDto,
					userId: user.id,
					status: REQUEST_STATUS.WAITING_CONFIRMATION,
					type: REQUEST_TYPE.DAILY_MISSION,
					approvers: approverIds,
					tenantId: userRecord.tenantId,
					modifiedAt: new Date(),
				});
				break;
			}

			case REQUEST_TYPE.HOURLY_MISSION: {
				const requests = await this.requestRepository.findWithOutPagination({
					userId: user.id,
					dateFrom,
				});
				const dailyRequests = requests.filter((req) => {
					if (
						req.status !== REQUEST_STATUS.REJECTED &&
						(req.type === REQUEST_TYPE.DAILY_LEAVE ||
							req.type === REQUEST_TYPE.DAILY_MISSION)
					)
						return req;
				});
				if (dailyRequests.length > 0) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40314],
						null,
						null,
						40314,
					);
				}
				const hourlyRequests = requests.filter((req) => {
					if (
						req.status !== REQUEST_STATUS.REJECTED &&
						(req.type === REQUEST_TYPE.HOURLY_LEAVE ||
							req.type === REQUEST_TYPE.HOURLY_MISSION)
					)
						return req;
				});
				const enterTimes: string[] = [],
					exitTimes: string[] = [];
				for (let i = 0; i < hourlyRequests.length; i++) {
					enterTimes.push(hourlyRequests[i].timeFrom);
					exitTimes.push(hourlyRequests[i].timeTo);
				}

				const checkRequestOverlap = this.checkRequestOverlap(
					enterTimes,
					exitTimes,
					timeFrom,
					timeTo,
				);
				if (checkRequestOverlap) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40315],
						null,
						null,
						40315,
					);
				}

				const attendance = await this.attendanceService.findOne({
					userId: user.id,
					date: dateFrom,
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

				const wasInOffice = checkOfficePresence(
					attendance.entriesExits,
					timeFrom,
					timeTo,
				);

				//! You are not allowed to record a mission in the time when you where in the office
				if (wasInOffice) {
					throw new CustomError(
						HttpStatus.CONFLICT,
						CustomHttpCodes[4091],
						null,
						null,
						4091,
					);
				}
				let request = await this.requestRepository.create({
					userId: user.id,
					dateFrom,
					dateTo: dateTo,
					timeFrom,
					timeTo,
					status: REQUEST_STATUS.WAITING_CONFIRMATION,
					type: REQUEST_TYPE.HOURLY_MISSION,
					approvers: approverIds,
					tenantId: userRecord.tenantId,
					modifiedAt: new Date(),
				});

				break;
			}

			case REQUEST_TYPE.SELF_EXTRA: {
				const currentTehranDate = getTehranCurrentDateString();

				if (dateFrom !== dateTo || currentTehranDate <= dateFrom) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40335],
						null,
						null,
						40335,
					);
				}
				let attendance: AttendanceDocument = await this.attendanceService.findOne({
					date: dateFrom,
					userId: userRecord._id,
				});

				if (!attendance) {
					attendance = await this.attendanceService.create({
						date: dateFrom,
						tenantId: userRecord.tenantId,
						userId: userRecord._id.toString(),
						workingTimeRegulationId: null,
					});
				}

				if (
					attendance.status === ATTENDANCE_STATUS.ABANDONED ||
					attendance.status === ATTENDANCE_STATUS.WORKING ||
					attendance.status === ATTENDANCE_STATUS.MISSION ||
					attendance.status === ATTENDANCE_STATUS.OFF ||
					attendance.status === ATTENDANCE_STATUS.ABANDONED ||
					attendance.status === ATTENDANCE_STATUS.REJECTED
				) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40335],
						null,
						null,
						40335,
					);
				}

				const enterTimes: string[] = [],
					exitTimes: string[] = [];
				if (checkOfficePresence(attendance.entriesExits, timeFrom, timeTo)) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40312],
						null,
						null,
						40312,
					);
				}

				const dailyRequests: RequestDocument[] =
					await this.requestRepository.findWithOutPagination({
						dateFrom: { $lte: dateFrom },
						dateTo: { $gte: dateFrom },
						userId: user.id,
						$or: [
							{ type: REQUEST_TYPE.DAILY_LEAVE },
							{ type: REQUEST_TYPE.DAILY_MISSION },
						],
					});
				if (dailyRequests.length > 0) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40314],
						null,
						null,
						40314,
					);
				}
				const requests: RequestDocument[] =
					await this.requestRepository.findWithOutPagination({
						dateFrom: dateFrom,
						dateTo: dateFrom,
						userId: user.id,
						$or: [
							{ type: REQUEST_TYPE.EXTRA },
							{ type: REQUEST_TYPE.HOURLY_LEAVE },
							{ type: REQUEST_TYPE.HOURLY_MISSION },
							{ type: REQUEST_TYPE.SELF_EXTRA },
						],
						status: {
							$in: [
								REQUEST_STATUS.CONFIRMED,
								REQUEST_STATUS.COUNTED,
								REQUEST_STATUS.WAITING_CONFIRMATION,
							],
						},
					});
				for (let i = 0; i < requests.length; i++) {
					enterTimes.push(requests[i].timeFrom);
					exitTimes.push(requests[i].timeTo);
				}
				if (this.checkRequestOverlap(enterTimes, exitTimes, timeFrom, timeTo)) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40315],
						null,
						null,
						40315,
					);
				}

				return await this.requestRepository.create({
					dateFrom,
					dateTo: dateFrom,
					timeFrom,
					timeTo,
					type: REQUEST_TYPE.SELF_EXTRA,
					status: REQUEST_STATUS.WAITING_CONFIRMATION,
					userId: user.id,
					approvers: approverIds,
					tenantId: userRecord.tenantId,
					modifiedAt: new Date(),
				});
			}
		}
	}

	// checking overlaps between requests
	checkRequestOverlap(
		enterTimes: string[],
		exitTimes: string[],
		timeFrom: string,
		timeTo: string,
	) {
		for (let i = 0; i < enterTimes.length; i++) {
			if (
				(timeFrom > enterTimes[i] || timeFrom === enterTimes[i]) &&
				(exitTimes[i] > timeTo || exitTimes[i] === timeTo)
			)
				return true;
		}
		return false;
	}

	async updateStatus(
		updateStatusDto: UpdateStatusDto,
		activeUser: ActiveUserData,
	) {
		const { requestIds, status } = updateStatusDto;
		let requests = await this.requestRepository.findWithOutPagination({
			_id: { $in: requestIds },
			status: REQUEST_STATUS.WAITING_CONFIRMATION,
		});

		let requestsToUpdate: Promise<RequestDocument>[] = [];

		for (let i = 0; i < requests.length; i++) {
			requests[i].status = status;
			requests[i].modifiedAt = new Date();
			requests[i].modifiedBy = activeUser.id;
			requestsToUpdate.push(requests[i].save());
		}
		await Promise.all(requestsToUpdate);

		if (status === REQUEST_STATUS.CONFIRMED) {
			//update miss time
			//update extra time
			//update mission time
			await this.updateAttendances(requests);
		}
		return requests;
	}

	async updateAttendances(requests: RequestDocument[]) {
		const attendancesToUpdate: Promise<AttendanceDocument>[] = [];
		const requestsToUpdate: Promise<UpdateWriteOpResult>[] = [];
		let usersToUpdate: Promise<UserDocument>[] = [];
		//! daily request sections
		let dailyRequests = requests.filter((req) => {
			if (
				req.type === REQUEST_TYPE.DAILY_LEAVE ||
				req.type === REQUEST_TYPE.DAILY_MISSION
			)
				return req;
		});
		for (let i = 0; i < dailyRequests.length; i++) {
			let attendances = await this.attendanceService.findWithOutPagination(
				{
					userId: dailyRequests[i].userId,
					$and: [
						{ date: { $gte: dailyRequests[i].dateFrom } },
						{ date: { $lte: dailyRequests[i].dateTo } },
					],
				},
				'workingTimeRegulation',
			);

			for (let j = 0; j < attendances.length; j++) {
				let workingTimeRegulation = JSON.parse(
					JSON.stringify(attendances[j]),
				).workingTimeRegulation;
				attendances[j].miss = '00:00:00';
				if (dailyRequests[i].type === REQUEST_TYPE.DAILY_LEAVE) {
					let userRecord = await this.userService.findById(dailyRequests[i].userId);

					userRecord.maxDailyLeave = subtractDurations(
						userRecord.maxDailyLeave,
						calculateTimeDifference(
							workingTimeRegulation.entryTime,
							workingTimeRegulation.exitTime,
						),
					);
					usersToUpdate.push(userRecord.save());

					attendances[j].duration = calculateTimeDifference(
						workingTimeRegulation.entryTime,
						workingTimeRegulation.exitTime,
					);
					attendances[j].status = ATTENDANCE_STATUS.OFF;
					requestsToUpdate.push(
						this.requestRepository.updateById(dailyRequests[i]._id, {
							status: REQUEST_STATUS.COUNTED,
						}),
					);
				} else if (dailyRequests[i].type === REQUEST_TYPE.DAILY_MISSION) {
					attendances[j].mission = calculateTimeDifference(
						workingTimeRegulation.entryTime,
						workingTimeRegulation.exitTime,
					);
					attendances[j].miss = '00:00:00';
					attendances[j].extra = '00:00:00';
					attendances[j].studying = '00:00:00';
				}
				attendancesToUpdate.push(attendances[j].save());
				requestsToUpdate.push(
					this.requestRepository.updateById(dailyRequests[i]._id, {
						status: REQUEST_STATUS.COUNTED,
					}),
				);
			}
		}
		//! daily request sections -- END

		//! extra requests section
		let extraRequests = requests.filter((req) => {
			if (req.type === REQUEST_TYPE.EXTRA || req.type === REQUEST_TYPE.SELF_EXTRA)
				return req;
		});
		for (let i = 0; i < extraRequests.length; i++) {
			let attendance = await this.attendanceService.findOne({
				userId: extraRequests[i].userId,
				date: extraRequests[i].dateFrom,
			});
			attendance.extra = addTwoTimeStrings(
				attendance.extra,
				calculateTimeDifference(extraRequests[i].timeFrom, extraRequests[i].timeTo),
			);
			attendance.duration = addTwoTimeStrings(
				attendance.duration,
				calculateTimeDifference(extraRequests[i].timeFrom, extraRequests[i].timeTo),
			);
			attendance.status = ATTENDANCE_STATUS.COMPLETED;
			attendancesToUpdate.push(attendance.save());
			requestsToUpdate.push(
				this.requestRepository.updateById(extraRequests[i]._id, {
					status: REQUEST_STATUS.COUNTED,
				}),
			);
		}
		//! extra requests section -- END

		//! hourly requests section
		let hourlyRequest = requests.filter((req) => {
			if (
				req.type === REQUEST_TYPE.HOURLY_LEAVE ||
				req.type === REQUEST_TYPE.HOURLY_MISSION
			)
				return req;
		});

		for (let i = 0; i < hourlyRequest.length; i++) {
			let attendance = await this.attendanceService.findOne({
				date: hourlyRequest[i].dateFrom,
				userId: hourlyRequest[i].userId,
			});
			if (hourlyRequest[i].type === REQUEST_TYPE.HOURLY_LEAVE) {
				let userRecord = await this.userService.findById(hourlyRequest[i].userId);
				userRecord.maxDailyLeave = subtractDurations(
					userRecord.maxDailyLeave,
					calculateTimeDifference(
						hourlyRequest[i].timeFrom,
						hourlyRequest[i].timeTo,
					),
				);
				usersToUpdate.push(userRecord.save());
				attendance.miss = subtractDurations(
					attendance.miss,
					calculateTimeDifference(
						hourlyRequest[i].timeFrom,
						hourlyRequest[i].timeTo,
					),
				);
				attendance.duration = addTwoTimeStrings(
					attendance.duration,
					calculateTimeDifference(
						hourlyRequest[i].timeFrom,
						hourlyRequest[i].timeTo,
					),
				);
				attendancesToUpdate.push(attendance.save());
			} else if (hourlyRequest[i].type === REQUEST_TYPE.HOURLY_MISSION) {
				attendance.miss = subtractDurations(
					attendance.miss,
					calculateTimeDifference(
						hourlyRequest[i].timeFrom,
						hourlyRequest[i].timeTo,
					),
				);
				attendance.mission = addTwoTimeStrings(
					attendance.mission,
					calculateTimeDifference(
						hourlyRequest[i].timeFrom,
						hourlyRequest[i].timeTo,
					),
				);

				attendancesToUpdate.push(attendance.save());
			}
			requestsToUpdate.push(
				this.requestRepository.updateById(hourlyRequest[i]._id, {
					status: REQUEST_STATUS.COUNTED,
				}),
			);
		}
		//! hourly requests section -- END
		await Promise.all(usersToUpdate);
		await Promise.all(requestsToUpdate);
		await Promise.all(attendancesToUpdate);
	}

	async validateRequest(times: string[], request: RequestDocument) {
		let enterTimes: string[] = [],
			exitTimes: string[] = [];
		for (let i = 0; i < times.length; i += 2) {
			if (times[i]) {
				enterTimes.push(times[i]);
			}
			if (times[i + 1]) {
				exitTimes.push(times[i + 2]);
			}
		}
		return this.checkRequestOverlap(
			enterTimes,
			exitTimes,
			request.timeFrom,
			request.timeTo,
		);
	}

	//revert counted and confirmed leave requests
	async revert(requestIds: string[]): Promise<void> {
		const requests: RequestDocument[] =
			await this.requestRepository.findWithOutPagination({
				_id: { $in: requestIds },
			});
		const attendancesToClose = [],
			attendanceToUpdate = [],
			usersToUpdate = [];
		const users: UserDocument[] = await this.userService.findWithOutPagination({
			_id: { $in: requests.map((request) => request.userId) },
		});

		for (let request of requests) {
			const user = users.find(
				(user) => user._id.toString() === request.userId.toString(),
			);
			request.status = REQUEST_STATUS.SYSTEM_REJECTED;

			//Hourly leave requests
			/**
			 * ! leave duration should be returned to users max dailyLeave before rejected by system
			 */

			if (request.type === REQUEST_TYPE.HOURLY_LEAVE) {
				user.maxDailyLeave = addTwoTimeStrings(
					user.maxDailyLeave,
					calculateTimeDifference(request.timeFrom, request.timeTo),
				);
			}
			if (request.type === REQUEST_TYPE.DAILY_LEAVE) {
				const offDays = getDatesBetween(request.dateFrom, request.dateTo);

				for (let date of offDays) {
					const attendance: AttendanceDocument =
						await this.attendanceService.findOne(
							{ date, userId: user._id },
							null,
							'workingTimeRegulation',
						);
					const workingTimeRegulation = JSON.parse(
						JSON.stringify(attendance),
					)?.workingTimeRegulation;

					if (workingTimeRegulation) {
						user.maxDailyLeave = addTwoTimeStrings(
							user.maxDailyLeave,
							calculateTimeDifference(
								workingTimeRegulation.entryTime,
								workingTimeRegulation.exitTime,
							),
						);
					}
					attendance.duration = '00:00:00';
					attendance.status = ATTENDANCE_STATUS.ABSENCE;
					attendanceToUpdate.push(attendance.save());
					attendancesToClose.push(attendance._id.toString());
				}
			}
			usersToUpdate.push(user.save());
		}

		await Promise.all(attendanceToUpdate);
		await this.attendanceService.closeAttendances(attendancesToClose);
		await Promise.all(usersToUpdate);
	}

	async reject(requestIds: string[]) {
		let leaveRequestIds: string[] = [];
		let requestsToUpdate = [];
		const requests: RequestDocument[] =
			await this.requestRepository.findWithOutPagination({
				_id: { $in: requestIds },
				$or: [
					{ status: REQUEST_STATUS.CONFIRMED },
					{ status: REQUEST_STATUS.COUNTED },
					{ status: REQUEST_STATUS.WAITING_CONFIRMATION },
				],
			});
		requests.forEach((request) => {
			request.status = REQUEST_STATUS.SYSTEM_REJECTED;
			if (
				request.type === REQUEST_TYPE.DAILY_LEAVE ||
				request.type === REQUEST_TYPE.HOURLY_LEAVE
			) {
				leaveRequestIds.push(request._id as string);
			}
			requestsToUpdate.push(request.save());
		});
		await this.revert(leaveRequestIds);
		await Promise.all(requestsToUpdate);
	}

	async updateRequestDescription(
		id: string,
		updateRequestDto: UpdateRequestDto,
		activeUser: ActiveUserData,
	) {
		let request = await this.findById(id);
		if (!request) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4043],
				null,
				null,
				4043,
			);
		}
		const user = await this.userService.findById(activeUser.id);
		if (!user?.allowEditAfterTime) {
			const diff = calculateDateDifference(
				new Date().toString(),
				request.createdAt.toString(),
			);

			if (diff > 48) {
				throw new CustomError(
					HttpStatus.NOT_FOUND,
					CustomHttpCodes[4047],
					null,
					null,
					4047,
				);
			}
		}

		if (
			request.status == REQUEST_STATUS.CONFIRMED ||
			request.status == REQUEST_STATUS.COUNTED ||
			request.status == REQUEST_STATUS.REJECTED ||
			request.status == REQUEST_STATUS.SYSTEM_REJECTED
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[4034],
				null,
				null,
				4034,
			);
		}
		if (request.type === REQUEST_TYPE.EXTRA) {
			if (!updateRequestDto.description?.trim()) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[4006],
					null,
					null,
					4006,
				);
			}
			if (request.status === REQUEST_STATUS.IN_PROGRESS) {
				return this.updateById(id, {
					description: updateRequestDto.description,
					status: REQUEST_STATUS.WAITING_CONFIRMATION,
				});
			} else {
				return this.updateById(id, {
					description: updateRequestDto.description,
				});
			}
		}
		return this.updateById(id, updateRequestDto);
	}
}
