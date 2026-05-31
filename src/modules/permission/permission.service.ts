import { Injectable } from '@nestjs/common';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { PermissionDocument } from './schemas/permission.schema';
import { PermissionRepository } from './repository/permissions.repository';

@Injectable()
export class PermissionService extends BaseService<PermissionDocument> {
 constructor(permissionRepository: PermissionRepository) {
  super(permissionRepository);
 }
}
