import { Injectable } from '@nestjs/common';
import { CreateLimitationDto } from './dto/create-limitation.dto';
import { UpdateLimitationDto } from './dto/update-limitation.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { LimitationDocument } from './schemas/limitation.schema';
import { LimitationRepository } from './repositories/limitation.repository';

@Injectable()
export class LimitationService extends BaseService<LimitationDocument> {
 constructor(private readonly limitationRepository: LimitationRepository) {
  super(limitationRepository);
 }
}
