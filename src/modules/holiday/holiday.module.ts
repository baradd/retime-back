import { Module } from '@nestjs/common';
import { HolidayService } from './holiday.service';
import { HolidayController } from './holiday.controller';
import { HolidayRepository } from './repositories/holiday.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { Holiday, HolidaySchema } from './schemas/holiday.schema';
import { UserModule } from '../user/user.module';
import { TenantModule } from '../tenant/tenant.module';

@Module({
 imports: [
  TenantModule,
  UserModule,
  MongooseModule.forFeature([{ name: Holiday.name, schema: HolidaySchema }]),
 ],
 controllers: [HolidayController],
 providers: [HolidayService, HolidayRepository],
 exports: [HolidayRepository, HolidayService],
})
export class HolidayModule {}
