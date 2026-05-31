import { PartialType } from '@nestjs/mapped-types';
import { Coordinate, CreateLimitationDto } from './create-limitation.dto';
import { ApiHideProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateLimitationDto {
    @IsArray()
    @IsOptional()
    ips?: string[];

    @IsArray()
    @IsOptional()
    attendanceSubmitTypes?: string[];

    @IsArray()
    @IsOptional()
    coordinates?: Coordinate[];

    @IsString()
    @IsOptional()
    @ApiHideProperty()
    modifiedAt?: Date;

    @IsString()
    @IsOptional()
    @ApiHideProperty()
    modifiedBy?: string;
}
