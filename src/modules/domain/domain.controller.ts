import {
	Controller,
	Get,
	Post,
	Body,
	Patch,
	Param,
	Delete,
	NotFoundException,
} from '@nestjs/common';
import { DomainService } from './domain.service';
import { CreateDomainDto } from './dto/create-domain.dto';
import { UpdateDomainDto } from './dto/update-domain.dto';
import { ApiBasicAuth, ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { DomainDocument } from './schemas/domain.schema';
import { domains } from 'src/shared/seeders/all-data';
import { PickType } from '@nestjs/mapped-types';

@Controller('domain')
@ApiTags('domain')
export class DomainController {
	constructor(private readonly domainService: DomainService) {}

	@Get()
	async find() {
		let domains: Pick<DomainDocument, 'domainKey'>[] =
			await this.domainService.findWithOutPagination();

		let extractedKeys: { domainKey: string }[] = [];
		for (let domain of domains) {
			if (domain.domainKey) extractedKeys.push({ domainKey: domain.domainKey });
		}
		if (extractedKeys.length === 0) {
			throw new NotFoundException('Domains not found');
		}
		return extractedKeys;
	}
}
