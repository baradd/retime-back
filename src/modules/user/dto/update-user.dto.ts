/* eslint-disable prettier/prettier */
import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import {
 IsArray,
 IsBoolean,
 IsDateString,
 IsEmail,
 IsEnum,
 IsNumber,
 IsOptional,
 IsString,
 MaxLength,
 MinLength,
} from 'class-validator';
import { ApiHideProperty, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkingTypes, UserTypes, DeviceData } from '../schemas/user.schema';
import { Transform } from 'class-transformer';

export class UpdateUserDto {
	@IsOptional()
	@IsString()
	firstname?: string;

	@IsOptional()
	@IsString()
	lastname?: string;

	@IsOptional()
	@Transform(({ value }) => (value === '' ? undefined : value))
	@IsEmail()
	email?: string;

	@IsOptional()
	@IsDateString()
	birthDate?: string;

	@IsOptional()
	@MaxLength(10)
	@IsString()
	nationalCode?: string;

	@IsOptional()
	@IsString()
	@MaxLength(10)
	userCode?: string;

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
	@IsOptional()
	@IsEnum(WorkingTypes)
	workingType?: string;

	@ApiProperty({ enum: UserTypes })
	@IsOptional()
	@IsEnum(UserTypes)
	userType?: string;

	@IsString()
	@IsOptional()
	maxExtraTime?: string;

	@IsString()
	@IsOptional()
	maxDailyLeave?: string;

	@IsOptional()
	@Transform(({ value }) => parseFloat(value))
	@IsNumber()
	maxManualTime?: number;

	@IsOptional()
	@Transform(({ value }) => (Array.isArray(value) ? value : [value]))
	@IsArray()
	devices?: DeviceData[];

	@IsOptional()
	@Transform(({ value }) => value === 'true')
	@IsBoolean()
	isActive?: boolean;

	@IsOptional()
	@Transform(({ value }) => parseFloat(value))
	@IsNumber()
	deviceCount: number;

	@IsOptional()
	@Transform(({ value }) => (value === undefined || value === '' ? true : value === 'true'))
	@IsBoolean()
	autoCalculateExtraHours?: boolean;

	@IsOptional()
	@Transform(({ value }) => (value === undefined || value === '' ? true : value === 'true'))
	@IsBoolean()
	allowEditAfterTime?:boolean;
}

export class UpdateUserWithFileDto extends UpdateUserDto {
	@ApiPropertyOptional({
		type: 'string',
		format: 'binary',
	})
	@IsOptional()
	file?: any;
}
