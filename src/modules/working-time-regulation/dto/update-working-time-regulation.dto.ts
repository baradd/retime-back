import { PartialType } from '@nestjs/mapped-types';
import { CreateWorkingTimeRegulationDto } from './create-working-time-regulation.dto';
import { IsOptional, IsString, MaxLength, IsBoolean } from 'class-validator';

export class UpdateWorkingTimeRegulationDto {
 @IsOptional()
 @IsString()
 @MaxLength(255)
 title?: string;

 @IsOptional()
 @IsBoolean()
 isActive?: boolean;
}
