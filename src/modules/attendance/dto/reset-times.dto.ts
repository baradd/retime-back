import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
	IsEmail,
	IsEnum,
	IsNotEmpty,
	IsNumberString,
	IsOptional,
	IsString,
	Length,
	MinLength,
	IsNumber,
	MaxLength,
} from 'class-validator';
import { ATTEND_TYPE } from 'src/common/const/enums';

export class ResetTimesDto {
	@IsNotEmpty()
	@IsString()
	times: string;

	@IsOptional()
	@IsString()
	userId?: string;

	@IsNotEmpty()
	@IsString()
	date: string;

	@ApiHideProperty()
	@IsEnum(ATTEND_TYPE)
	@IsOptional()
	attendType?: string;
}
