import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { REQUEST_STATUS, REQUEST_TYPE } from '../schemas/request.schema';
import { Optional } from '@nestjs/common';
import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';

export class CreateRequestDto {
 @IsString()
 @IsNotEmpty()
 dateFrom: string;

 @IsString()
 @IsNotEmpty()
 dateTo: string;

 @IsString()
 @IsNotEmpty()
 timeFrom: string;

 @IsString()
 @IsNotEmpty()
 timeTo: string;

 @IsString()
 @IsEnum(REQUEST_TYPE)
 @IsNotEmpty()
 @ApiProperty({ enum: REQUEST_TYPE })
 type: string;

 @IsString()
 @IsOptional()
 @ApiHideProperty()
 approvers?: string[];

 @IsString()
 @IsOptional()
 description?: string;
}
