import { PartialType } from '@nestjs/mapped-types';
import { CreateHolidayDto } from './create-holiday.dto';
import { IsOptional } from 'class-validator';

export class UpdateHolidayDto extends PartialType(CreateHolidayDto) {
 @IsOptional()
 country?: string;

 @IsOptional()
 description?: string;
}
