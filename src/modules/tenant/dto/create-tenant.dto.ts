import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
	ValidateIf,
} from 'class-validator';
import { TenantTypes } from 'src/common/const/enums';
export class CreateTenantDto {
	@IsString()
	@IsNotEmpty()
	title: string;

	@ValidateIf((o) => o.type === TenantTypes.HEADQUARTER)
	@IsString()
	@IsNotEmpty({ message: 'enName is required when type is headquarter' })
	enName?: string;

	@IsString()
	@IsOptional()
	parentId?: string;

	@IsString()
	@IsOptional()
	@IsEnum(TenantTypes)
	@ApiProperty({ enum: TenantTypes })
	type?: string;

	@ApiHideProperty()
	@IsOptional()
	@IsString()
	domainId?: string;

	@IsOptional()
	@IsString()
	@ApiHideProperty()
	creatorId: string;
}

export class CreateTenantWithFileDto extends CreateTenantDto {
	@ApiPropertyOptional({
		type: 'string',
		format: 'binary',
	})
	@IsOptional()
	file?: any;
}
