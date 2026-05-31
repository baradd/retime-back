import { Module } from '@nestjs/common';
import { DomainService } from './domain.service';
import { DomainController } from './domain.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Domain } from 'domain';
import { DomainSchema } from './schemas/domain.schema';
import { DomainRepository } from './repositories/domain.repository';

@Module({
	imports: [
		MongooseModule.forFeature([{ name: Domain.name, schema: DomainSchema }]),
	],
	controllers: [DomainController],
	providers: [DomainService, DomainRepository],
	exports: [DomainService],
})
export class DomainModule {}
