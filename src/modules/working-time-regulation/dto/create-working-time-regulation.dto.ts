import { ApiHideProperty } from '@nestjs/swagger';
import { Exclude, Type } from 'class-transformer';
import {
 IsBoolean,
 IsNotEmpty,
 IsOptional,
 IsString,
 MaxLength,
 ValidateNested,
} from 'class-validator';

class ForbiddenLeaveHour {
	@IsOptional()
	@IsString()
	forbiddenLeaveHourFrom?: string;
  
	@IsOptional()
	@IsString()
	forbiddenLeaveHourTo?: string;
  }
export class CreateWorkingTimeRegulationDto {
	@IsNotEmpty()
	@IsString()
	entryTime: string;

	@IsNotEmpty()
	@IsString()
	exitTime: string;

	@IsNotEmpty()
	@IsString()
	flexible: string;

	@IsNotEmpty()
	@IsString()
	@MaxLength(255)
	title: string;

	@IsNotEmpty()
	@IsBoolean()
	isActive: boolean;

	@IsNotEmpty()
	@IsString()
	legalExtra: string;

	@IsNotEmpty()
	@IsString()
	tenantId: string;

	@IsBoolean()
	@IsNotEmpty()
	forChildren: boolean;

	@ApiHideProperty()
	@IsOptional()
	@IsString()
	domainId?: string;

	@IsOptional()
	@ValidateNested({ each: true })
	@Type(() => ForbiddenLeaveHour)
	forbiddenLeaveHours?:ForbiddenLeaveHour[];
	
}
