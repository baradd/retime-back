import { Module } from '@nestjs/common';
import { WorkingTimeRegulationService } from './working-time-regulation.service';
import { WorkingTimeRegulationController } from './working-time-regulation.controller';
import { WorkingTimeRegulationRepository } from './repositories/working-time-regulation.repository';
import { MongooseModule } from '@nestjs/mongoose';
import {
 WorkingTimeRegulation,
 WorkingTimeRegulationSchema,
} from './schemas/working-time-regulation.schema';
import { TenantModule } from '../tenant/tenant.module';
import { UserModule } from '../user/user.module';
import { DomainModule } from '../domain/domain.module';

@Module({
	imports: [
		UserModule,
		TenantModule,
		DomainModule,
		MongooseModule.forFeature([
			{ name: WorkingTimeRegulation.name, schema: WorkingTimeRegulationSchema },
		]),
	],
	controllers: [WorkingTimeRegulationController],
	providers: [WorkingTimeRegulationService, WorkingTimeRegulationRepository],
	exports: [WorkingTimeRegulationService, WorkingTimeRegulationRepository],
})
export class WorkingTimeRegulationModule {}
