import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
 IsArray,
 IsNotEmpty,
 IsNumber,
 IsOptional,
 IsString,
} from 'class-validator';

export class UserMissPeriodsDto {
 @ApiProperty({
  default: 0,
 })
 @IsString()
 @IsNotEmpty()
 date: string;
}
