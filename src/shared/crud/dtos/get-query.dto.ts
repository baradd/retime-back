import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class GetQueryDto {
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
 @ApiPropertyOptional()
 @IsOptional()
 filters: string;

 @IsString()
 @ApiPropertyOptional()
 @IsOptional()
 sort: string;

 @IsString()
 @ApiPropertyOptional()
 @IsOptional()
 readonly dateFilters: string;

 @IsString()
 @ApiPropertyOptional()
 @IsOptional()
 readonly search: string;

 @ApiPropertyOptional()
 @IsOptional()
 populate: string;

 @ApiPropertyOptional()
 @IsOptional()
 projection?: string | any;
}
