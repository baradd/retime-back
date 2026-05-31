/* eslint-disable prettier/prettier */
import { IsArray, IsOptional, IsString } from 'class-validator';

export class EditProfileDto {
	@IsString()
	@IsOptional()
	email?: string;

	@IsString()
	@IsOptional()
	internalPhoneNo?: string;

	@IsString()
	@IsOptional()
	phoneNo?: string;

	@IsString()
	@IsOptional()
	address?: string;

	//  @IsArray()
	//  @IsOptional()
	//  deviceId?: string[];
}
