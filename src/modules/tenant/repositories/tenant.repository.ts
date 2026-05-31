import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Tenant, TenantDocument } from '../schemas/tenant.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class TenantRepository extends BaseRepositoryImpl<TenantDocument> {
 constructor(
  @InjectModel(Tenant.name)
  protected readonly tenantModel: Model<TenantDocument>,
 ) {
  super(tenantModel);
 }
}
