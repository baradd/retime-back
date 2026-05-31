/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { TenantModule } from 'src/modules/tenant/tenant.module';
import { UserModule } from 'src/modules/user/user.module';
import { PermissionModule } from 'src/modules/permission/permission.module';
import { SeederService } from './seeder.service';
import { SeederController } from './seeder.controller';
import { RolesModule } from 'src/modules/roles/roles.module';
import { DomainModule } from 'src/modules/domain/domain.module';
@Module({
	imports: [
		TenantModule,
		UserModule,
		PermissionModule,
		RolesModule,
		DomainModule,
	],
	controllers: [SeederController],
	providers: [SeederService],
})
export class SeederModule {}
