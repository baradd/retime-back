/* eslint-disable prettier/prettier */
import {
	Body,
	Controller,
	HttpCode,
	HttpStatus,
	Post,
	Req,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Auth } from './decorators/auth.decorator';
import { AuthType } from './enums/auth-type.enum';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ApiTags } from '@nestjs/swagger';
import CustomResponse from 'src/common/providers/custom-response.service';
import CustomError from 'src/common/providers/custom-error';
import { CustomMessages } from 'src/common/const/custom-messages';
import * as useragent from 'useragent';
import { DeviceData } from 'src/modules/user/schemas/user.schema';

@Auth(AuthType.None)
@ApiTags('authentication')
@Controller('authentication')
export class AuthenticationController {
	constructor(private authService: AuthenticationService) {}

	@Post('register')
	async register(
		@Body() registerDto: RegisterDto,
	): Promise<CustomResponse | CustomError> {
		const { user } = await this.authService.register(registerDto);
		const temp = new CustomResponse(
			HttpStatus.OK,
			CustomMessages.USER_CREATED,
			user,
		);

		return temp;
	}

	@HttpCode(HttpStatus.OK)
	@Post('login')
	async login(
		@Body() loginDto: LoginDto,
		@Req() request: any,
	): Promise<CustomResponse | CustomError> {
		if (!loginDto.domainKey) {
			loginDto.origin = (request.headers as any).origin;
		}
		let deviceData: DeviceData = new DeviceData();

		let agent = request['headers']['user-agent'];
		let parsedUserAgent = useragent.parse(agent);
		deviceData.id = request['headers']['advertisement-id'] || null;
		deviceData.os = request['headers']['x-os'] || parsedUserAgent.os.family;
		deviceData.name =
			request['headers']['x-device-name'] || parsedUserAgent.family;
		deviceData.registeredAt = new Date();

		const token = await this.authService.login(loginDto, deviceData);
		return new CustomResponse(
			HttpStatus.OK,
			CustomMessages.LOGIN_SUCCESSFULLY,
			token,
		);
	}

	@HttpCode(HttpStatus.OK)
	@Post('refresh-tokens')
	async refreshTokens(@Body() refreshTokenDto: RefreshTokenDto) {
		return this.authService.refreshTokens(refreshTokenDto);
	}
}
