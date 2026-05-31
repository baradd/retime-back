import { OmitType, PartialType } from '@nestjs/mapped-types';
import { GetQueryDto } from './get-query.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetAllQueryDto extends PartialType(
	OmitType(GetQueryDto, ['page', 'size'] as const),
) {
	@ApiPropertyOptional()
	filters?: string;

	@ApiPropertyOptional()
	sort?: string;

	@ApiPropertyOptional()
	dateFilters?: string;

	@ApiPropertyOptional()
	search?: string;

	@ApiPropertyOptional()
	populate?: string;

	@ApiPropertyOptional()
	projection?: string | any;
}
