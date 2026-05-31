import { ApiProperty } from '@nestjs/swagger';
import {
 IsEmail,
 IsEnum,
 IsNotEmpty,
 IsNumberString,
 IsOptional,
 IsString,
 Length,
 MinLength,
 IsNumber,
 MaxLength,
} from 'class-validator';

export class ManualTimeDto {
 @IsNotEmpty()
 @IsString()
 time: string;

 @IsNotEmpty()
 @IsString()
 date: string;
}
