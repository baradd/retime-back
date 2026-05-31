import { ApiHideProperty } from '@nestjs/swagger';
import {
 IsDateString,
 IsEmail,
 IsEnum,
 IsNotEmpty,
 IsNumber,
 IsOptional,
 IsString,
 MaxLength,
 MinLength,
} from 'class-validator';
import { WorkingTypes } from 'src/modules/user/schemas/user.schema';

export class RegisterDto {
 @IsNotEmpty()
 @IsString()
 firstname: string;

 @IsNotEmpty()
 @IsString()
 lastname: string;

 @IsOptional()
 @IsEmail()
 email?: string;

 @IsNotEmpty()
 @IsString()
 username: string;

 @IsNotEmpty()
 @IsString()
 @MinLength(4)
 password: string;

 @IsNotEmpty()
 @IsDateString()
 birthDate: string;

 @IsOptional()
 @MaxLength(10)
 @IsString()
 nationalCode?: string;

 @IsNotEmpty()
 @IsString()
 @MaxLength(10)
 userCode: string;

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

 @IsNotEmpty()
 @IsEnum(WorkingTypes)
 workingType: string;

 @IsNotEmpty()
 // @IsEnum(UserTypes)
 type: string; // type:UserTypes

 @IsString()
 @IsOptional()
 maxExtraTime: string;

 @IsString()
 @IsOptional()
 maxDailyLeave: string;

 @IsOptional()
 @IsNumber()
 maxManualTime: number;

 @IsNotEmpty()
 @IsString()
 tenantId: string;

 @IsOptional()
 @IsString()
 @ApiHideProperty()
 creatorId: string;
}
