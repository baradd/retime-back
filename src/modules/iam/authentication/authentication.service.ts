/* eslint-disable prettier/prettier */
import {
	BadRequestException,
	HttpStatus,
	Inject,
	Injectable,
	NotFoundException,
	UnauthorizedException,
} from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { HashingService } from '../hashing/hashing.service';
import { LoginDto } from './dto/login.dto';
import { UserService } from 'src/modules/user/user.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigType } from '@nestjs/config';
import jwtConfig from 'src/modules/iam/config/jwt.config';
import { ActiveUserData } from './interfaces/active-user-data.interface';
import { DeviceData, UserDocument } from 'src/modules/user/schemas/user.schema';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { randomUUID } from 'crypto';
import {
	InvalidateRefreshTokenError,
	RefreshTokenIdsStorage,
} from './refresh-token-ids.storage';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { DomainService } from 'src/modules/domain/domain.service';
import { DomainDocument } from 'src/modules/domain/schemas/domain.schema';

@Injectable()
export class AuthenticationService {
	constructor(
		private readonly hashingService: HashingService,
		private readonly usersService: UserService,
		private readonly jwtService: JwtService,
		@Inject(jwtConfig.KEY)
		private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
		private readonly refreshTokenIdsStorage: RefreshTokenIdsStorage,
		private readonly domainService: DomainService,
	) {}

	async register(registerDto: RegisterDto, activeUser?: ActiveUserData) {
		const isExistUser = await this.usersService.isExist({
			$or: [
				{ username: registerDto.username },
				{ phoneNo: registerDto.phoneNo },
				{ nationalCode: registerDto.nationalCode },
			],
		});
		if (isExistUser) {
			throw new CustomError(
				HttpStatus.BAD_REQUEST,
				CustomHttpCodes[4001],
				null,
				null,
				4001,
			);
		}

		const { user } = await this.usersService.register({
			...registerDto,
			password: await this.hashingService.hash(registerDto.password),
			creatorId: activeUser?.id,
		});

		return { user };
	}

	async login(loginDto: LoginDto, deviceData?: DeviceData) {
		let domain: DomainDocument;

		if (loginDto.username.toLowerCase() === 'sysadmin') {
			domain = await this.domainService.findOne({ url: 'http://attendance' });
		} else {
			if (loginDto.domainKey) {
				domain = await this.domainService.findOne({
					domainKey: loginDto.domainKey,
				});
			} else {
				domain = await this.domainService.findOne({ url: loginDto.origin });
			}
		}
		if (!domain) {
			throw new NotFoundException('Domain not found');
		}

		const user: UserDocument = await this.usersService.findOne(
			{
				username: loginDto.username.toLowerCase(),
				domainId: domain?._id.toString(),
			},
			null,
		);

		if (!user || !user.isActive) {
			throw new CustomError(HttpStatus.UNAUTHORIZED, 'Invalid login');
		}
		const userDeviceIds = user.devices.map((device) => device.id);

		const isEqual = await this.hashingService.compare(
			loginDto.password,
			user.password,
		);

		if (!isEqual) {
			throw new CustomError(HttpStatus.UNAUTHORIZED, 'Invalid login');
		}

		if (
			// deviceData.id &&
			!userDeviceIds.includes(deviceData.id) &&
			userDeviceIds.length < user.deviceCount
		) {
			user.devices = [...user.devices, deviceData];
			await user.save();
		}
		const token = await this.generateTokens(user);
		return { token };
	}

	async refreshTokens(refreshTokenDto: RefreshTokenDto) {
		try {
			const { id, refreshTokenId } = await this.jwtService.verifyAsync<
				Pick<ActiveUserData, 'id'> & { refreshTokenId: string }
			>(refreshTokenDto.refreshToken, {
				audience: this.jwtConfiguration.audience,
				secret: this.jwtConfiguration.secret,
				issuer: this.jwtConfiguration.issuer,
			});

			const user = await this.usersService.findById(id, '');

			const isValid = await this.refreshTokenIdsStorage.validate(
				user.id,
				refreshTokenId,
			);

			if (isValid) {
				await this.refreshTokenIdsStorage.invalidate(user.id);
			} else {
				console.log('invalid');

				throw new Error('Refresh token is Invalid.');
			}
			return this.generateTokens(user);
		} catch (error) {
			if (error instanceof InvalidateRefreshTokenError) {
				throw new UnauthorizedException('Access denied');
			}
			throw new UnauthorizedException();
		}
	}
	async generateTokens(user: any) {
		const refreshTokenId = randomUUID();
		const [accessToken, refreshToken] = await Promise.all([
			this.signToken<Partial<ActiveUserData>>(
				user.id,
				this.jwtConfiguration.accessTokenExpireIn,
				{
					phoneNo: user.phoneNo,
					email: user.email,
					fullName: `${user.firstname} ${user.lastname}`,
					type: user.userType,
					tenantId: user.tenantId,
				},
			),
			this.signToken(user.id, this.jwtConfiguration.refreshTokenExpireIn, {
				refreshTokenId,
			}),
		]);
		await this.refreshTokenIdsStorage.insert(user.id, refreshTokenId);
		return { accessToken, refreshToken };
	}

	async getUserFromToken(token: string) {
		try {
			const payload: ActiveUserData = await this.jwtService.verifyAsync(
				token,
				this.jwtConfiguration,
			);
			return payload;
		} catch (error) {
			return false;
		}
	}

	private async signToken<T>(userId: string, expiresIn: number, payload?: T) {
		return this.jwtService.signAsync(
			{
				id: userId,
				...payload,
			},
			{
				audience: this.jwtConfiguration.audience,
				secret: this.jwtConfiguration.secret,
				issuer: this.jwtConfiguration.issuer,
				expiresIn,
			},
		);
	}

	async findAllPermissionsOfUser(userId: string): Promise<any[]> {
		return this.usersService.findAllPermissions(userId);
	}
}
