import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class GetUserWorkingTimeRegulationsDto {
 @IsString()
 @IsNotEmpty()
 @ApiProperty()
 dateFrom: string;

 @ApiProperty()
 @IsString()
 @IsNotEmpty()
 dateTo: string;

 @IsString()
 @IsNotEmpty()
 @ApiProperty()
 userId: string;
}
