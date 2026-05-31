/* eslint-disable prettier/prettier */
import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
	IsArray,
	IsBoolean,
	IsEnum,
	IsNotEmpty,
	IsOptional,
	IsString,
} from 'class-validator';
import { AttendanceSubmitTypes } from 'src/common/const/enums';

export class Coordinate {
	@ApiProperty()
	latitude: number;

	@ApiProperty()
	longitude: number;

	@ApiProperty()
	@IsOptional()
	id?: string;
}

export class CreateLimitationDto {
	@IsArray()
	@IsOptional()
	ips?: string[];

	@ApiProperty({ enum: AttendanceSubmitTypes })
	@IsArray()
	@IsEnum(AttendanceSubmitTypes, { each: true }) // Validates each item in the array against the enum
	@IsOptional()
	attendanceSubmitTypes?: string[];

	@IsArray()
	@IsOptional()
	coordinates?: Coordinate[];

	@IsArray()
	@IsNotEmpty()
	tenantIds: string[];

	@IsString()
	@IsOptional()
	@ApiHideProperty()
	createdBy?: string;

	// @IsBoolean()
	// @IsOptional()
	// forChildren: boolean;
}
