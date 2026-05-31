import { Module, forwardRef } from '@nestjs/common';
import { PermissionService } from './permission.service';
import { PermissionController } from './permission.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { PermissionSchema, Permission } from './schemas/permission.schema';
import { TenantModule } from '../tenant/tenant.module';
import { PermissionRepository } from './repository/permissions.repository';
import { UserModule } from '../user/user.module';

@Module({
 imports: [
  forwardRef(() => UserModule),
  forwardRef(() => TenantModule),
  MongooseModule.forFeature([
   { name: Permission.name, schema: PermissionSchema },
  ]),
 ],
 controllers: [PermissionController],
 providers: [PermissionService, PermissionRepository],
 exports: [PermissionRepository, PermissionService],
})
export class PermissionModule {}
