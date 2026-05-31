import { PartialType } from '@nestjs/mapped-types';
import { CreateRequestDto } from './create-request.dto';
import { IsOptional, IsString } from 'class-validator';

export class UpdateRequestDto extends PartialType(CreateRequestDto) {
 @IsString()
 @IsOptional()
 description: string;
}
