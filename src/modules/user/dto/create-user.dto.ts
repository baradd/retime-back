import {
	IsEmail,
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
	MinLength,
	IsNumber,
	MaxLength,
	IsDateString,
	IsArray,
	Matches,
	IsBoolean,
} from 'class-validator';
import { UserTypes, WorkingTypes } from '../schemas/user.schema';
import {
	ApiHideProperty,
	ApiProperty,
	ApiPropertyOptional,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateUserDto {
	@IsNotEmpty()
	@IsString()
	firstname: string;

	@IsNotEmpty()
	@IsString()
	lastname: string;

	@IsOptional()
	@Transform(({ value }) => (value === '' ? undefined : value))
	@IsEmail()
	email?: string;

	@IsNotEmpty()
	@IsString()
	username: string;

	@IsNotEmpty()
	@IsString()
	@MinLength(8)
	@Matches(
		/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
		{
			message:
				'Password must be at least 8 characters long, and contain at least one uppercase letter, one lowercase letter, one number, and one special character.',
		},
	)
	password: string;

	@IsNotEmpty()
	@IsDateString()
	birthDate: string;

	@IsOptional()
	@MaxLength(10)
	@IsString()
	nationalCode?: string;

	@IsNotEmpty()
	@IsString()
	@MaxLength(10)
	userCode: string;

	@IsOptional()
	@IsString()
	@MaxLength(10)
	internalPhoneNo?: string;

	@IsOptional()
	@IsString()
	phoneNo?: string;

	@IsOptional()
	@IsString()
	@MaxLength(255)
	birthPlace?: string;

	@IsOptional()
	@IsString()
	@MaxLength(255)
	address?: string;

	@ApiProperty({ enum: WorkingTypes })
	@IsNotEmpty()
	@IsEnum(WorkingTypes)
	workingType: string;

	@ApiProperty({ enum: UserTypes })
	@IsNotEmpty()
	@IsEnum(UserTypes)
	userType: string;

	@IsString()
	@IsOptional()
	maxExtraTime: string;

	@IsString()
	@IsOptional()
	maxDailyLeave: string;

	@IsOptional()
	@Transform(({ value }) => parseFloat(value))
	@IsNumber()
	maxManualTime?: number;

	@IsNotEmpty()
	@IsString()
	tenantId: string;

	@IsOptional()
	@ApiHideProperty()
	@IsString()
	roles: string[];

	@ApiHideProperty()
	@IsOptional()
	@IsString()
	creatorId?: string;

	@IsOptional()
	@Transform(({ value }) => (Array.isArray(value) ? value : [value]))
	@IsArray()
	deviceId?: string[];

	@ApiHideProperty()
	@IsOptional()
	@IsString()
	domainUrl?: string;

	@Transform(({ value }) => (value === undefined || value === '' ? true : value === 'true'))
	@IsBoolean()
	@IsOptional()
	autoCalculateExtraHours?: boolean;

	@Transform(({ value }) => (value === undefined || value === '' ? true : value === 'true'))
	@IsBoolean()
	@IsOptional()
	allowEditAfterTime?:boolean;
}
export class CreateUserWithFileDto extends CreateUserDto {
	@ApiPropertyOptional({
		type: 'string',
		format: 'binary',
	})
	@IsOptional()
	file?: any;
}
