import { ApiHideProperty } from '@nestjs/swagger';
import {
	IsEmail,
	IsNotEmpty,
	IsObject,
	IsOptional,
	IsString,
	MinLength,
} from 'class-validator';
import { DeviceData } from 'src/modules/user/schemas/user.schema';

export class LoginDto {
	@IsString()
	@IsNotEmpty()
	username: string;
	@MinLength(4)
	@IsNotEmpty()
	password: string;
	@IsString()
	@IsOptional()
	domainKey: string;
	@IsString()
	@IsOptional()
	@ApiHideProperty()
	origin: string;

	@IsObject()
	@IsOptional()
	@ApiHideProperty()
	deviceData: DeviceData;
}
