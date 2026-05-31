/* eslint-disable prefer-const */
/* eslint-disable prettier/prettier */
import {
	Controller,
	Get,
	Post,
	Body,
	Patch,
	Param,
	Delete,
	Query,
	Inject,
	forwardRef,
	UseGuards,
	NotFoundException,
	ForbiddenException,
	HttpStatus,
	BadRequestException,
	UseInterceptors,
	UploadedFile,
	Request,
} from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto, CreateUserWithFileDto } from './dto/create-user.dto';
import { UpdateUserDto, UpdateUserWithFileDto } from './dto/update-user.dto';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { TenantService } from '../tenant/tenant.service';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { GetUserWorkingTimeRegulationsDto } from '../attendance/dto/get-user-working-time-regulations-dto';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { AssignRoleDto } from './dto/assign-role.dto';
import { EditProfileDto } from './dto/edit-profile.dto';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import CustomError from 'src/common/providers/custom-error';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UserDocument } from './schemas/user.schema';
import { HashingService } from '../iam/hashing/hashing.service';
import { SmsService } from '../sms/sms.service';
import { VerificationCodeDto } from './dto/verification.dto';
import { GetAllQueryDto } from 'src/shared/crud/dtos/get-all-query.dto';
import { UploadImageInterceptor } from 'src/common/interceptors/upload-image.interceptor';

@Controller('user')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('User')
@UseGuards(CheckPermissionGuard)
export class UserController {
	constructor(
		private readonly userService: UserService,
		@Inject(forwardRef(() => TenantService))
		private readonly tenantService: TenantService,
		private readonly hashingService: HashingService,
		private readonly smsService: SmsService,
	) {}

	@ApiConsumes('multipart/form-data')
	@ApiBody({ type: CreateUserWithFileDto })
	@UseInterceptors(new (UploadImageInterceptor('profile'))())
	@Post()
	async create(
		@Body() createUserDto: CreateUserDto,
		@UploadedFile() file,
		@ActiveUser() activeUser: ActiveUserData,
		@Request() req: any,
	) {
		try {
			const user = await this.userService.create(
				{
					...createUserDto,
					creatorId: activeUser.id,
					domainUrl: (req.headers as any).origin,
				},
				activeUser,
				file,
			);
			return user;
		} catch (error) {
			if (req.cleanupUploadedFile) {
				await req.cleanupUploadedFile();
			  }
		  
			  throw error;
		}
	}

	@Get()
	async get(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		const childrenTenantIds = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		let filter: any;
		filter = getQueryDto?.filters;
		if (filter) {
			filter = JSON.parse(filter);
			filter.tenantId = { $in: childrenTenantIds.concat(activeUser.tenantId) };
		} else {
			filter = {
				tenantId: { $in: childrenTenantIds.concat(activeUser.tenantId) },
			};
		}

		getQueryDto.filters = JSON.stringify(filter);
		return await this.userService.findAll(getQueryDto);
	}

	@Get('/active')
	async getActiveUser(
		@ActiveUser() activeUser: ActiveUserData,
		@Query() query: GetAllQueryDto,
	) {
		return await this.userService.findById(activeUser.id, query.populate || '');
	}

	@Get('/permissions')
	async getUserPermissions(
		@ActiveUser() activeUser: ActiveUserData,
		@Query() query: any,
	) {
		return await this.userService.getUserPermissions(activeUser, query);
	}

	@Post('assign-role')
	async assignRole(
		@Body() assignRoleDto: AssignRoleDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.userService.assignRole(assignRoleDto, activeUser);
	}

	@Patch('edit-profile')
	async editProfile(
		@Body() editProfileDto: EditProfileDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.userService.updateById(activeUser.id, {
			...editProfileDto,
		});
	}

	@Patch('change-password')
	async changePassword(
		@ActiveUser() activeUser: ActiveUserData,
		@Body() changePasswordDto: ChangePasswordDto,
	) {
		const user: UserDocument = await this.userService.findOne(
			{
				_id: activeUser.id,
			},
			null,
		);
		if (!user) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4041],
				null,
				null,
				4041,
			);
		}
		const isEqual = await this.hashingService.compare(
			changePasswordDto.oldPassword,
			user.password,
		);
		if (!isEqual) {
			throw new CustomError(HttpStatus.FORBIDDEN, 'Invalid credentials');
		}
		user.password = await this.hashingService.hash(changePasswordDto.newPassword);
		return user.save();
	}

	@Get('/count-person/:tenantId')
	async countPerson(
		@Param('tenantId') tenantId: string,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.userService.countPerson(tenantId, activeUser);
	}

	@Get('forget-password')
	async forgetPassword(@Param() phoneNo: string) {
		return await this.smsService.sendVerificationCode(phoneNo);
	}

	@Post('verify')
	async verifyCode(@Body() verificationCodeDto: VerificationCodeDto) {
		return await this.userService.checkVerificationCode(verificationCodeDto);
	}

	@Get('duplicated-devices')
	async getDuplicatedDevices(@ActiveUser() activeUser: ActiveUserData) {
		return this.userService.findDuplicatedDevices(activeUser);
	}

	@Get(':id')
	async getById(
		@Param('id') userId: string,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		const childrenTenantIds = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		return await this.userService.findOne(
			{
				_id: userId,
				tenantId: { $in: childrenTenantIds.concat(activeUser.tenantId) },
			},
			null,
			'roles tenantId',
		);
	}

	@ApiConsumes('multipart/form-data')
	@ApiBody({ type: UpdateUserWithFileDto })
	@UseInterceptors(new (UploadImageInterceptor('profile'))())
	@Patch(':userId')
	async update(
		@Param('userId') userId: string,
		@UploadedFile() file,
		@ActiveUser() activeUser: ActiveUserData,
		@Body() updateUserDto: UpdateUserDto,
	) {
		let childrenIds: string[] = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		let targetUser: UserDocument = await this.userService.findById(userId);
		if (!targetUser) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4041],
				null,
				null,
				4041,
			);
		}
		const userDeviceIds = await targetUser.devices.map((device) => device.id);

		if (updateUserDto.deviceCount < updateUserDto.devices.length) {
			throw new BadRequestException(
				'Device count cloud not be lower than device ids ',
			);
		}

		if (updateUserDto.deviceCount && updateUserDto.deviceCount > 0) {
			if (updateUserDto.devices) {
				if (updateUserDto.devices.length > updateUserDto.deviceCount) {
					throw new ForbiddenException(
						'You have reached the maximum number of devices',
					);
				}
			} else if (userDeviceIds.length > updateUserDto.deviceCount) {
				throw new ForbiddenException(
					'You have reached the maximum number of devices',
				);
			}
		}

		if (updateUserDto.devices && !updateUserDto.deviceCount) {
			if (userDeviceIds.length > targetUser.deviceCount) {
				throw new ForbiddenException(
					'You have reached the maximum number of devices',
				);
			}
		}

		if (
			activeUser.tenantId != targetUser.tenantId.toString() &&
			!childrenIds.includes(targetUser.tenantId.toString())
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40323],
				null,
				null,
				40323,
			);
		}
		await this.userService.findOneAndUpdate(
			{ _id: userId},
			{ image: file ? `${file.destination}/${file.filename}` : null },
		);
		return await this.userService.updateById(userId, updateUserDto);
	}
}
