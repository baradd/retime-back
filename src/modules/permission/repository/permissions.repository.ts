import { Injectable, Scope } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Permission, PermissionDocument } from '../schemas/permission.schema';

@Injectable()
export class PermissionRepository extends BaseRepositoryImpl<PermissionDocument> {
 constructor(
  @InjectModel(Permission.name)
  protected permissionModel: Model<PermissionDocument>,
 ) {
  super(permissionModel);
 }
}
