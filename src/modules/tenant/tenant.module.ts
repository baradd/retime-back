import { Module, forwardRef } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { TenantController } from './tenant.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Tenant, TenantSchema } from './schemas/tenant.schema';
import { TenantRepository } from './repositories/tenant.repository';
import { UserModule } from '../user/user.module';
import { DomainModule } from '../domain/domain.module';

@Module({
	imports: [
		forwardRef(() => UserModule),
		DomainModule,
		MongooseModule.forFeature([{ name: Tenant.name, schema: TenantSchema }]),
	],
	controllers: [TenantController],
	providers: [TenantService, TenantRepository],
	exports: [TenantService, TenantRepository],
})
export class TenantModule {}
