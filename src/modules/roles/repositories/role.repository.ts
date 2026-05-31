import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Role, RoleDocument } from '../schemas/role.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class RoleRepository extends BaseRepositoryImpl<RoleDocument> {
 constructor(
  @InjectModel(Role.name)
  private readonly roleModel: Model<RoleDocument>,
 ) {
  super(roleModel);
 }
}
