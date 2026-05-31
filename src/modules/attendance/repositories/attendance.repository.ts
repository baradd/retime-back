import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Attendance, AttendanceDocument } from '../schemas/attendance.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class AttendanceRepository extends BaseRepositoryImpl<AttendanceDocument> {
 constructor(
  @InjectModel(Attendance.name)
  private readonly attendanceModel: Model<AttendanceDocument>,
 ) {
  super(attendanceModel);
 }
}
