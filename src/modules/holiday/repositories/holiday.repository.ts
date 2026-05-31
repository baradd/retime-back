import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Holiday, HolidayDocument } from '../schemas/holiday.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class HolidayRepository extends BaseRepositoryImpl<HolidayDocument> {
 constructor(@InjectModel(Holiday.name) holidayModel: Model<HolidayDocument>) {
  super(holidayModel);
 }
}
