import { Injectable, Scope } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Limitation, LimitationDocument } from '../schemas/limitation.schema';

@Injectable()
export class LimitationRepository extends BaseRepositoryImpl<LimitationDocument> {
 constructor(
  @InjectModel(Limitation.name)
  protected limitationModel: Model<LimitationDocument>,
 ) {
  super(limitationModel);
 }
}
