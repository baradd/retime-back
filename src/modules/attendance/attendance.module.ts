import { Module } from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { Attendance, AttendanceSchema } from './schemas/attendance.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { AttendanceRepository } from './repositories/attendance.repository';
import { HolidayService } from '../holiday/holiday.service';
import { HolidayRepository } from '../holiday/repositories/holiday.repository';
import { HolidayModule } from '../holiday/holiday.module';
import { UserModule } from '../user/user.module';
import { TenantModule } from '../tenant/tenant.module';
import { RequestModule } from '../request/request.module';
import { WorkingTimeRegulationModule } from '../working-time-regulation/working-time-regulation.module';
import { CronJobService } from 'src/common/providers/corntab.service';
import { LimitationModule } from '../limitation/limitation.module';
import { AttendanceGateway } from './attendance.gateway';
@Module({
	imports: [
		HolidayModule,
		UserModule,
		TenantModule,
		RequestModule,
		WorkingTimeRegulationModule,
		LimitationModule,
		MongooseModule.forFeature([
			{ name: Attendance.name, schema: AttendanceSchema },
		]),
	],
	controllers: [AttendanceController],
	providers: [
		AttendanceService,
		AttendanceRepository,
		CronJobService,
		AttendanceGateway,
	],
	exports: [AttendanceRepository, AttendanceService],
})
export class AttendanceModule {}
