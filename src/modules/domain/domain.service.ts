import { Injectable } from '@nestjs/common';
import { CreateDomainDto } from './dto/create-domain.dto';
import { UpdateDomainDto } from './dto/update-domain.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { DomainDocument } from './schemas/domain.schema';
import { DomainRepository } from './repositories/domain.repository';

@Injectable()
export class DomainService extends BaseService<DomainDocument> {
	constructor(private readonly domainRepository: DomainRepository) {
		super(domainRepository);
	}
}
