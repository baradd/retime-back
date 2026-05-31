import { BaseRepositoryImpl } from 'src/shared/crud/repositories/base.repository.impl';
import { Domain, DomainDocument } from '../schemas/domain.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

export class DomainRepository extends BaseRepositoryImpl<DomainDocument> {
	constructor(
		@InjectModel(Domain.name)
		private readonly domainModel: Model<DomainDocument>,
	) {
		super(domainModel);
	}
}
