import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { IsArrayValidDatesConstraint } from 'src/common/decorators/is-array-valid-dates-constraint.decorator';

export class CreateScheduleDto {
 @IsArray()
 @IsOptional()
 userIds?: string[];

 @IsArray()
 @IsNotEmpty()
 @IsArrayValidDatesConstraint()
 dates: string[];

 @IsString()
 @IsOptional()
 workingTimeRegulationId?: string;

 @IsString()
 @IsOptional()
 tenantId?: string;
}
