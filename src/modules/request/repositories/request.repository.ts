import { Injectable, Scope } from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Request, RequestDocument } from '../schemas/request.schema';

@Injectable()
export class RequestRepositoryImpl extends BaseRepositoryImpl<RequestDocument> {
 constructor(
  @InjectModel(Request.name)
  protected requestModel: Model<RequestDocument>,
 ) {
  super(requestModel);
 }
}
