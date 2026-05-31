import { Module, forwardRef } from '@nestjs/common';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Role, RoleSchema } from './schemas/role.schema';
import { RoleRepository } from './repositories/role.repository';
import { TenantModule } from '../tenant/tenant.module';
import { UserModule } from '../user/user.module';
import { DomainModule } from '../domain/domain.module';

@Module({
	imports: [
		forwardRef(() => TenantModule),
		forwardRef(() => UserModule),
		DomainModule,
		MongooseModule.forFeature([{ name: Role.name, schema: RoleSchema }]),
	],
	controllers: [RolesController],
	providers: [RolesService, RoleRepository],
	exports: [RoleRepository, RolesService],
})
export class RolesModule {}
