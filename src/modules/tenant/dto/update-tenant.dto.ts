import { PartialType } from '@nestjs/mapped-types';
import { CreateTenantDto } from './create-tenant.dto';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTenantDto extends PartialType(CreateTenantDto) {
 @IsString()
 @IsNotEmpty()
 title: string;
}

export class UpdateTenantWithFileDto extends UpdateTenantDto {
	@ApiPropertyOptional({
		type: 'string',
		format: 'binary',
	})
	@IsOptional()
	file?: any;
}
