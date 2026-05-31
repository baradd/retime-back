import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
 IsArray,
 IsNotEmpty,
 IsNumber,
 IsOptional,
 IsString,
} from 'class-validator';

export class GetReportDto {
 @ApiProperty({
  default: 0,
 })
 @IsNumber()
 @Type(() => Number)
 readonly page: number;

 @ApiProperty({
  default: 10,
 })
 @IsNumber()
 @Type(() => Number)
 readonly size: number;

 @IsString()
 @ApiProperty()
 dateFrom: string;

 @IsString()
 @ApiProperty()
 dateTo: string;

 @IsString()
 @ApiPropertyOptional()
 @IsOptional()
 sort?: string;

 @IsOptional()
 @ApiPropertyOptional()
 populate?: any;

 @IsArray()
 @IsNotEmpty()
 userIds: string[];
}
