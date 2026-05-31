import {
	Controller,
	Get,
	Post,
	Body,
	Patch,
	Param,
	Delete,
	NotFoundException,
	Query,
	UseGuards,
	HttpCode,
	HttpStatus,
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { ResetTimesDto } from './dto/reset-times.dto';
import { ManualTimeDto } from './dto/manual-time.dto';
import { GetReportDto } from './dto/get-report.dto';
import { GetUserWorkingTimeRegulationsDto } from './dto/get-user-working-time-regulations-dto';
import { UserMissPeriodsDto } from './dto/user-miss-periods.dto';
import { MyReportDto } from './dto/my-report.dto';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import {
	getTehranCurrentDateString,
	getTehranCurrentTimeString,
} from 'src/common/utils/date-utils';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { ATTEND_TYPE } from 'src/common/const/enums';
import { CheckLimitationGuard } from 'src/common/guards/check-limitation.guard';
import { TenantService } from '../tenant/tenant.service';
import { isPointInPolygon } from 'src/common/utils/location.utils';
import { UserGeneralReportDto } from './dto/get-user-general-report';

@Controller('attendance')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Attendance')
@UseGuards(CheckPermissionGuard)
export class AttendanceController {
	constructor(
		private readonly AttendanceService: AttendanceService,
		private readonly tenantService: TenantService,
	) {}

	@Post('/record/:time')
	@UseGuards(CheckLimitationGuard)
	async record(
		@Param('time') time: string,
		@ActiveUser() activeUser: ActiveUserData,
		@Query() query: any,
	) {
		//get current date time in Tehran zone
		const tehranTime = getTehranCurrentTimeString();
		const tehranDate = getTehranCurrentDateString();
		return await this.AttendanceService.record(
			tehranTime,
			activeUser,
			tehranDate,
			ATTEND_TYPE.SYSTEM,
		);
	}

	@Get()
	async get(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let filter: any;
		filter = getQueryDto?.filters;
		if (filter) {
			filter = JSON.parse(filter);
			filter.userId = activeUser.id;
		} else {
			filter = { userId: activeUser.id };
		}
		getQueryDto.filters = JSON.stringify(filter);
		return await this.AttendanceService.findAll(getQueryDto);
	}

	@Get('/personnel')
	async getPersonnelAttendance(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		const childrenTenantIds = await this.tenantService.childrenIds(
			activeUser.tenantId,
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
		getQueryDto.filters = JSON.stringify(filter);
		return await this.AttendanceService.findAll(getQueryDto);
	}

	@Get('/user-working-status')
	async userWorkingStatus(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.userWorkingStatus(
			getQueryDto,
			activeUser,
		);
	}

	@Post('/schedule')
	async createSchedule(
		@Body() createScheduleDto: CreateScheduleDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.createSchedule(
			createScheduleDto,
			activeUser,
		);
	}

	@Post('/reset-times')
	async resetTimes(
		@Body() resetTimesDto: ResetTimesDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.resetTimes(resetTimesDto, activeUser);
	}

	@Post('/manual-time')
	async manualTime(
		@Body() manualTimeDto: ManualTimeDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.manualTime(manualTimeDto, activeUser);
	}

	@Get('by-date/:date')
	async byDate(
		@Param('date') date: Date,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let result = this.AttendanceService.findOne(
			{ date, userId: activeUser.id },
			null,
			'workingTimeRegulation',
		);
		if (!result) {
			throw new CustomError(HttpStatus.NOT_FOUND, CustomHttpCodes[404]);
		}
		return result;
	}

	@Post('report/general')
	async getDateByDate(@Body() getReportDto: GetReportDto) {
		return await this.AttendanceService.generalReport(getReportDto);
	}

	@Post('report/my')
	async getMyReport(
		@Body() myReportDto: MyReportDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.getMyReport(myReportDto, activeUser);
	}

	@Post('/getUserWorkingTimeRegulations')
	async getUserWorkingTimeRegulations(
		@Body() getUserWorkingTimeRegulationsDto: GetUserWorkingTimeRegulationsDto,
	) {
		return await this.AttendanceService.getUserWorkingTimeRegulations(
			getUserWorkingTimeRegulationsDto,
		);
	}

	@Post('getMissPeriods')
	async getMissPeriods(
		@Body() userMissPeriodsDto: UserMissPeriodsDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.getUserMissPeriods(
			userMissPeriodsDto,
			activeUser,
		);
	}

	@Post('report/general/user')
	async getUserGeneralReport(
		@Body() getReportDto: UserGeneralReportDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.AttendanceService.userGeneralReport(
			getReportDto,
			activeUser.id,
		);
	}
}
