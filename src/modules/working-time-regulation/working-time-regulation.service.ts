import { Injectable } from '@nestjs/common';
import { CreateWorkingTimeRegulationDto } from './dto/create-working-time-regulation.dto';
import { UpdateWorkingTimeRegulationDto } from './dto/update-working-time-regulation.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { WorkingTimeRegulationDocument } from './schemas/working-time-regulation.schema';
import { WorkingTimeRegulationRepository } from './repositories/working-time-regulation.repository';

@Injectable()
export class WorkingTimeRegulationService extends BaseService<WorkingTimeRegulationDocument> {
 constructor(
  private readonly workingTimeRegulationRepository: WorkingTimeRegulationRepository,
 ) {
  super(workingTimeRegulationRepository);
 }
}
