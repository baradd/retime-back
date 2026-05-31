/* eslint-disable prefer-const */
/* eslint-disable prettier/prettier */
import {
	BadRequestException,
	Inject,
	Injectable,
	UnauthorizedException,
	HttpStatus,
	NotFoundException,
	ForbiddenException,
	forwardRef,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { HashingService } from '../iam/hashing/hashing.service';
import { IamModule } from '../iam/iam.module';
import { Model } from 'mongoose';
import { ConfigType } from '@nestjs/config';
import { User, UserDocument, UserTypes } from './schemas/user.schema';
import { InjectModel } from '@nestjs/mongoose';
import { RegisterDto } from '../iam/authentication/dto/register.dto';
import CustomError from 'src/common/providers/custom-error';
import { UserRepositoryImpl } from './repository/users.repository';
import { BaseService } from 'src/shared/crud/services/base.service';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { RolesService } from '../roles/roles.service';
import { PermissionService } from '../permission/permission.service';
import { AssignRoleDto } from './dto/assign-role.dto';
import { TenantService } from '../tenant/tenant.service';
import { LimitationService } from '../limitation/limitation.service';
import { TenantDocument } from '../tenant/schemas/tenant.schema';
import { LimitationDocument } from '../limitation/schemas/limitation.schema';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { SmsService } from '../sms/sms.service';
import { VerificationCodeDto } from './dto/verification.dto';
import { RedisService } from '../redis/redis.service';
import { DomainService } from '../domain/domain.service';
import { DomainDocument } from '../domain/schemas/domain.schema';
import { defaultPermissions } from 'src/shared/seeders/all-data';
import { RoleDocument } from '../roles/schemas/role.schema';
import { IDuplicatedDevices } from './interfaces/duplicate-devices.interface';
import * as moment from 'moment-jalaali';
import { CronJobService } from 'src/common/providers/corntab.service';
import { addTwoTimeStrings } from 'src/common/utils/date-utils';
@Injectable()
export class UserService extends BaseService<UserDocument> {
	constructor(
		@InjectModel(User.name) private userModel: Model<User>,
		private userRepositoryImpl: UserRepositoryImpl,
		private readonly hashingService: HashingService,
		private readonly roleService: RolesService,
		private readonly permissionService: PermissionService,
		@Inject(forwardRef(() => TenantService))
		private readonly tenantService: TenantService,
		@Inject(forwardRef(() => LimitationService))
		private readonly limitationService: LimitationService,
		private readonly smsService: SmsService,
		private readonly redisService: RedisService,
		private readonly domainService: DomainService,
		private readonly cronJobService: CronJobService,
	) {
		super(userRepositoryImpl);

		this.cronJobService.startJob(
			'1 0 * * *', //12:01 AM every day
			this.resetManualTimeCounterMonthly.bind(this),
			'Asia/Tehran',
		);
	}

	async isExist(query: any) {
		return this.userModel.exists(query);
	}

	async create(userDto: CreateUserDto, activeUser?: ActiveUserData, file?: any) {
		let tenant: TenantDocument = await this.tenantService.findOne({
			_id: userDto.tenantId,
		});
		let domain: DomainDocument = await this.domainService.findOne({
			url: userDto.domainUrl,
		});

		let splittedTenantPath = tenant.path.split('.');
		let ancestors = splittedTenantPath.splice(1, splittedTenantPath.length - 1);

		const isExistUser = await this.isExist({
			$and: [
				{ username: userDto.username.replaceAll(' ', '').toLowerCase() },
				{ domainId: domain._id },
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
		if (activeUser) {
			let currentUser = await this.userRepositoryImpl.findById(activeUser?.id);
			if (currentUser.userType !== UserTypes.SYSTEM) {
				if (
					userDto.userType === UserTypes.SYSTEM ||
					userDto.userType === UserTypes.MANAGER
				) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40324],
						null,
						null,
						40324,
					);
				}
			}
			let myChildrenTenantIds = await this.tenantService.childrenIds(
				activeUser.tenantId,
			);
			if (
				userDto.tenantId != activeUser.tenantId &&
				!myChildrenTenantIds.includes(userDto.tenantId)
			) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40325],
					null,
					null,
					40325,
				);
			}
		}

		/**
		 * #for et limit on user number for each tenant
		 * */
		if (userDto.userType !== UserTypes.SYSTEM) {
			const headQuarterTenant = await this.tenantService.findHeadQuarterOrBranch(
				userDto.tenantId,
			);
			const { childUsersCount, ownerUserscount } =
				await this.countHeadQuarterPersons(headQuarterTenant._id);
			const tenantLimitation: LimitationDocument =
				await this.limitationService.findOne({
					tenantId: headQuarterTenant._id.toString(),
				});
			if (tenantLimitation) {
				if (childUsersCount + ownerUserscount >= tenantLimitation.maxUsers) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[40326],
						null,
						null,
						40326,
					);
				}
			}
		}

		const user = await this.userRepositoryImpl.create({
			...userDto,
			domainId: domain?._id,
			username: userDto.username.toLowerCase(),
			password: await this.hashingService.hash(userDto.password),
			adId: userDto.deviceId,
			image: file ? `${file.destination}/${file.filename}` : undefined,
		});
		return user;
	}

	async register(registerDto: RegisterDto) {
		try {
			const user = await this.userRepositoryImpl.create(registerDto);
			return { user };
		} catch (error) {
			throw new CustomError(
				HttpStatus.INTERNAL_SERVER_ERROR,
				'Error in registering user',
			);
		}
	}

	async createUserByAdmin(userDto: CreateUserDto) {
		const isExistUser = await this.isExist({
			$or: [
				{ $and: [{ email: userDto.email }, { email: { $ne: null } }] },
				{ $and: [{ username: userDto.username }, { username: { $ne: null } }] },
				{ $and: [{ phoneNo: userDto.phoneNo }, { phoneNo: { $ne: null } }] },
				{
					$and: [
						{ nationalCode: userDto.nationalCode },
						{ nationalCode: { $ne: null } },
					],
				},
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
		const meta = null;
		if (userDto.userType === UserTypes.NORMAL) {
			// meta = {
			//   representativeName: userDto.representativeName,
			//   registrationNo: userDto.registrationNo,
			// };
		}
		const user = await this.create({
			...userDto,
			...meta,
			password: await this.hashingService.hash(userDto.password),
		});
		return { user };
	}

	async hashPassword(password: string) {
		return this.hashingService.hash(password);
	}

	async filterUsers(query: any) {
		const params = { filters: JSON.stringify(query) } as any;
		params.projection = { _id: 1 };
		const users = await this.find(params);
		return users.map((u) => u.id);
	}

	async findAllPermissions(userId: string): Promise<any[]> {
		const userWithRoleAndPermissions: any = await this.userModel
			.findById(userId)
			.populate({ path: 'groups', populate: { path: 'permissions' } })
			.select('groups');

		return (
			userWithRoleAndPermissions?.groups.reduce((acc, cur) => {
				if (cur?.permissions) {
					return cur.permissions.concat(acc);
				} else {
					return acc;
				}
			}, []) || []
		);
	}

	async getUserPermissions(activeUser: ActiveUserData, query?: any) {
		let user = await this.userRepositoryImpl.findById(activeUser.id);
		let roles = await this.roleService.findWithOutPagination({
			_id: { $in: user.roles },
		});
		let permissionIds = [];
		for (let role of roles) {
			permissionIds.push(...role.permissions);
		}

		if (query?.excludeDefault == 'true') {
			permissionIds = permissionIds.filter(
				(permissionId) => !defaultPermissions.includes(permissionId.toString()),
			);
		}

		let permissions = await this.permissionService.findWithOutPagination(
			{ _id: { $in: permissionIds } },
			null,
			'_id url method title',
		);

		return permissions;
	}

	async assignRole(assignRoleDto: AssignRoleDto, activeUser: ActiveUserData) {
		let activeUserInfo: UserDocument = await this.userModel.findById(
			activeUser.id,
		);
		let targetUser: UserDocument = await this.userModel.findById(
			assignRoleDto.userId,
		);

		if (!targetUser) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4041],
				null,
				null,
				4041,
			);
		}

		for (let roleId of assignRoleDto.rolesIds) {
			// let roleInfo: RoleDocument = await this.roleService.findById(roleId);
			let roleParents: string[] = await this.roleService.getAncestorIds(roleId);
			if (
				!activeUserInfo.roles.some((role) => {
					return roleParents.includes(role.toString());
				})
			) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40327],
					null,
					null,
					40327,
				);
			}
		}

		targetUser.roles = assignRoleDto.rolesIds;
		return await targetUser.save();
	}

	async countPerson(tenantId: string, activeUser: ActiveUserData) {
		let activeUserChildren = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);

		if (
			activeUser.tenantId != tenantId &&
			!activeUserChildren.includes(tenantId)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40328],
				null,
				null,
				40328,
			);
		}
		let childrenIds = await this.tenantService.childrenIds(tenantId);
		let childUsersCount = await this.userRepositoryImpl.count({
			tenantId: { $in: childrenIds },
		});
		let ownerUserscount = await this.userRepositoryImpl.count({
			tenantId: tenantId.toString(),
		});
		return { childUsersCount, ownerUserscount };
	}

	async countHeadQuarterPersons(tenantId: string) {
		let childrenIds = await this.tenantService.childrenIds(tenantId);
		let childUsersCount = await this.userRepositoryImpl.count({
			tenantId: { $in: childrenIds },
		});

		let ownerUserscount = await this.userRepositoryImpl.count({
			tenantId: tenantId.toString(),
		});
		return { childUsersCount, ownerUserscount };
	}

	async forgetPassword(phoneNumber: string) {
		return await this.smsService.sendVerificationCode(phoneNumber);
	}

	async checkVerificationCode(
		verificationCodeDto: VerificationCodeDto,
	): Promise<boolean> {
		let storedVerificationCode = await this.redisService.getVerificationCode(
			verificationCodeDto.phoneNo,
		);
		return storedVerificationCode === verificationCodeDto.verificationCode;
	}

	async findDuplicatedDevices(activeUser: ActiveUserData) {
		let childrenTenantIds: string[] = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		childrenTenantIds.push(activeUser.tenantId);
		let duplicatedDevices: IDuplicatedDevices[] = [];

		let users = await this.userRepositoryImpl.findWithOutPagination(
			{
				tenantId: { $in: childrenTenantIds },
			},
			'',
			'firstname lastname devices',
		);
		for (let user of users) {
			for (let device of user.devices) {
				const deviceExists = duplicatedDevices.find(
					(duplicated) => duplicated.deviceId === device.id,
				);
				if (deviceExists) {
					deviceExists.users.push({
						fullname: user.firstname + ' ' + user.lastname,
						registerAt: device.registeredAt,
					});
				} else {
					duplicatedDevices.push({
						deviceId: device.id,
						os: device.os,
						name: device.name,
						users: [
							{
								fullname: user.firstname + ' ' + user.lastname,
								registerAt: device.registeredAt,
							},
						],
					});
				}
			}
		}
		duplicatedDevices = duplicatedDevices.filter(
			(device) => device.users.length > 1 && device.deviceId !== null,
		);
		return duplicatedDevices;
	}

	async resetManualTimeCounterMonthly() {
		const today = moment().startOf('day');
		const firstDayOfMonth = moment().startOf('jMonth');

		if (today.isSame(firstDayOfMonth, 'day')) {
			console.log('Resetting manualTimeCounter for all users.');
			await this.userModel.updateMany({}, { $set: { manualTimeCounter: 0 } });
		}
	}

	async addMonthlyLeave() {
		const users = await this.userRepositoryImpl.findWithOutPagination();
		for (let user of users) {
			user.maxDailyLeave = addTwoTimeStrings(
				user.maxDailyLeave,
				user.addMonthlyLeave,
			);
			const hours = parseInt(user.maxDailyLeave.split(':')[0]);
			if (hours >= 240) {
				user.maxDailyLeave = '240:00:00';
			}
			user.save();
		}
	}
}
