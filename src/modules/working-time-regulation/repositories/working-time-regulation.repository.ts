import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import {
 WorkingTimeRegulation,
 WorkingTimeRegulationDocument,
} from '../schemas/working-time-regulation.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class WorkingTimeRegulationRepository extends BaseRepositoryImpl<WorkingTimeRegulationDocument> {
 constructor(
  @InjectModel(WorkingTimeRegulation.name)
  private readonly workingTimeRegulationModel: Model<WorkingTimeRegulationDocument>,
 ) {
  super(workingTimeRegulationModel);
 }
}
