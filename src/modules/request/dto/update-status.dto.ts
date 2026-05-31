import { ApiProperty } from '@nestjs/swagger';
import { REQUEST_STATUS } from '../schemas/request.schema';
import { IsArray, IsEnum, IsNotEmpty, IsString } from 'class-validator';

export class UpdateStatusDto {
 @IsNotEmpty()
 @IsArray()
 requestIds: string[];

 @IsNotEmpty()
 @IsString()
 @IsEnum(REQUEST_STATUS)
 @ApiProperty({ enum: REQUEST_STATUS })
 status: string;
}
