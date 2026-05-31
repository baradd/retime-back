import { Module, forwardRef } from '@nestjs/common';
import { RequestService } from './request.service';
import { RequestController } from './request.controller';
import { RequestRepositoryImpl } from './repositories/request.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { RequestSchema, Request } from './schemas/request.schema';
import { AttendanceModule } from '../attendance/attendance.module';
import { UserModule } from '../user/user.module';
import { TenantModule } from '../tenant/tenant.module';

@Module({
 imports: [
  forwardRef(() => AttendanceModule),
  UserModule,
  TenantModule,
  MongooseModule.forFeature([{ name: Request.name, schema: RequestSchema }]),
 ],
 controllers: [RequestController],
 providers: [RequestService, RequestRepositoryImpl],
 exports: [RequestService, RequestRepositoryImpl],
})
export class RequestModule {}
