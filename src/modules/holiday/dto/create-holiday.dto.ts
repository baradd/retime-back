import {
 IsBoolean,
 IsEnum,
 IsNotEmpty,
 IsOptional,
 IsString,
} from 'class-validator';
import { Countries } from '../schemas/holiday.schema';

export class CreateHolidayDto {
 @IsString()
 @IsNotEmpty()
 date: string;

 @IsString()
 @IsOptional()
 description: string;

 @IsString()
 @IsEnum(Countries)
 @IsNotEmpty()
 country: string;

 @IsString()
 @IsNotEmpty()
 tenantId: string;

 @IsBoolean()
 @IsOptional()
 forChildren: boolean;
}
