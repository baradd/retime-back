import { ApiHideProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateRoleDto {
	@IsString()
	@IsNotEmpty()
	parentId: string;

	@IsString()
	@IsNotEmpty()
	title: string;

	@IsString()
	@IsOptional()
	description?: string;

	@IsString()
	@IsNotEmpty()
	tenantId: string;

	@ApiHideProperty()
	@IsOptional()
	@IsString()
	domainId?: string;

	@IsString()
	@IsOptional()
	@ApiHideProperty()
	creatorId?: string;
}
