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
	ForbiddenException,
	Inject,
	forwardRef,
	UseGuards,
	HttpStatus,
	Request,
	Req,
	Headers,
	NotFoundException,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { TenantService } from '../tenant/tenant.service';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { UserService } from '../user/user.service';
import { AssignPermissionDto } from './dto/assign-permission.dto';
import CustomResponse from 'src/common/providers/custom-response.service';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import CustomError from 'src/common/providers/custom-error';
import { defaultPermissions } from 'src/shared/seeders/all-data';
import { RoleDocument } from './schemas/role.schema';
import { UserTypes } from '../user/schemas/user.schema';
import { DomainService } from '../domain/domain.service';
import { DomainDocument } from '../domain/schemas/domain.schema';
import { TenantDocument } from '../tenant/schemas/tenant.schema';

@Controller('roles')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Role')
@UseGuards(CheckPermissionGuard)
export class RolesController {
	constructor(
		private readonly rolesService: RolesService,
		@Inject(forwardRef(() => TenantService))
		private readonly tenantService: TenantService,
		private readonly userService: UserService,
		private readonly domainService: DomainService,
	) {}

	@Post()
	async create(
		@Body() createRoleDto: CreateRoleDto,
		@ActiveUser() activeUser: ActiveUserData,
		@Request() req: Request,
	) {
		let children = await this.tenantService.childrenIds(activeUser.tenantId);
		if (
			createRoleDto.tenantId != activeUser.tenantId &&
			!children?.includes(createRoleDto.tenantId)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40317],
				null,
				null,
				40317,
			);
		}
		let origin = (req.headers as any).origin;

		const domain: DomainDocument = await this.domainService.findOne({
			url: origin,
		});
		createRoleDto.creatorId = activeUser.id;
		createRoleDto.domainId = domain._id as string;
		return await this.rolesService.create({
			...createRoleDto,
			permissions: defaultPermissions,
		});
	}

	@Get()
	async findAll(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		const userTenant: TenantDocument = await this.tenantService.findById(
			activeUser.tenantId,
		);

		const childrenTenantIds: string[] = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);

		let filter: any;
		filter = getQueryDto?.filters;
		if (filter) {
			filter = JSON.parse(filter);
			filter.domainId = userTenant.domainId;
		} else {
			filter = {
				domainId: userTenant.domainId,
			};
		}

		getQueryDto.filters = JSON.stringify(filter);
		let roles = await this.rolesService.findAll(getQueryDto);

		//users only can select permissions from their own roles
		const user = await this.userService.findById(activeUser.id);
		// for(let role of roles.data){
		// }

		let sanitizedRoles: any[] = [];

		for (let role of roles.data) {
			const roleAncestors = await this.rolesService.getAncestorIds(
				role._id.toString(),
			);
			let hasCommonElement = user.roles.some((userRole) =>
				roleAncestors.includes(userRole.toString()),
			);
			sanitizedRoles.push({
				...JSON.parse(JSON.stringify(role)),
				editAble: hasCommonElement,
			});
		}

		return { data: sanitizedRoles, count: roles.count };
	}

	@Post('assign-permission')
	async assignPermission(
		@Body() assignPermissionDto: AssignPermissionDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.rolesService.assignPermission(
			assignPermissionDto,
			activeUser,
		);
	}

	@Get(':id')
	async findOne(
		@Param('id') id: string,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let hasCommonElement: boolean;
		//users only can select permissions from their own roles
		const user = await this.userService.findById(activeUser.id);
		if (user.userType !== UserTypes.SYSTEM) {
			const roleAncestors = await this.rolesService.getAncestorIds(id);
			hasCommonElement = user.roles.some((userRole) =>
				roleAncestors.includes(userRole.toString()),
			);

			// if (!hasCommonElement) {
			// 	throw new CustomError(
			// 		HttpStatus.FORBIDDEN,
			// 		CustomHttpCodes[40327],
			// 		null,
			// 		null,
			// 		40327,
			// 	);
			// }
		}

		let role = await this.rolesService.findOne(
			{ _id: id, domainId: user.domainId },
			null,
			'tenantId permissions',
		);
		if (!role) {
			throw new NotFoundException('Role not found');
		}
		//serialize permissions
		let serializedPermissions = JSON.parse(JSON.stringify(role.permissions));
		//Filtering permissions and deny default permissions
		let essentialPermissions = serializedPermissions.filter(
			(permission) => !defaultPermissions.includes(permission._id),
		);
		role.permissions = essentialPermissions;
		await role.populate('permissions');
		let sanitizedRole = {
			...JSON.parse(JSON.stringify(role)),
			editable: hasCommonElement,
		};
		return sanitizedRole;
	}

	@Patch(':id')
	async update(
		@Param('id') id: string,
		@Body() updateRoleDto: UpdateRoleDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let childrenIds = await this.tenantService.childrenIds(activeUser.tenantId);
		let role = await this.rolesService.findById(id);
		if (
			role.creatorId !== activeUser.id &&
			!childrenIds.includes(role.tenantId.toString()) &&
			role.tenantId.toString() !== activeUser.tenantId
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40317],
				null,
				null,
				40317,
			);
		}
		return await this.rolesService.findByIdAndUpdate(id, updateRoleDto);
	}

	@Delete(':id')
	async remove(@Param('id') id: string) {
		let usersHasThisRole = await this.userService.findWithOutPagination({
			roles: { $elemMatch: { $eq: id } },
		});
		if (usersHasThisRole.length !== 0) {
			throw new ForbiddenException(
				`This role is Assigned to ${usersHasThisRole.length} users`,
			);
		}
		return await this.rolesService.deleteById(id);
	}
}
