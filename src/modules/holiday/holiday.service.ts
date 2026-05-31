import { Injectable } from '@nestjs/common';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { HolidayDocument } from './schemas/holiday.schema';
import { HolidayRepository } from './repositories/holiday.repository';

@Injectable()
export class HolidayService extends BaseService<HolidayDocument> {
 constructor(private readonly holidayRepository: HolidayRepository) {
  super(holidayRepository);
 }
}
