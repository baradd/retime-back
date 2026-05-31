import {
	ForbiddenException,
	HttpStatus,
	Inject,
	Injectable,
	NotFoundException,
	forwardRef,
} from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RoleRepository } from './repositories/role.repository';
import { BaseService } from 'src/shared/crud/services/base.service';
import { RoleDocument } from './schemas/role.schema';
import { AssignPermissionDto } from './dto/assign-permission.dto';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { UserService } from '../user/user.service';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import CustomError from 'src/common/providers/custom-error';
import { defaultPermissions } from 'src/shared/seeders/all-data';
import { Types } from 'mongoose';

@Injectable()
export class RolesService extends BaseService<RoleDocument> {
	constructor(
		private readonly roleRepository: RoleRepository,
		@Inject(forwardRef(() => UserService))
		private readonly userService: UserService,
	) {
		super(roleRepository);
	}

	async assignPermission(
		assignPermissionDto: AssignPermissionDto,
		activeUser: ActiveUserData,
	) {
		let targetRole: RoleDocument = await this.roleRepository.findById(
			assignPermissionDto.roleId,
			'parentId',
		);

		let parentRole = JSON.parse(JSON.stringify(targetRole.parentId));

		let parentPermissionIds = parentRole.permissions.map((permission) =>
			permission.toString(),
		);

		if (!targetRole) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4045],
				null,
				null,
				4045,
			);
		}

		if (
			!assignPermissionDto.permissionIds.every((elem) =>
				parentPermissionIds.includes(elem),
			)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40319],
				null,
				null,
				40319,
			);
		}

		// add DefaultPermissions
		assignPermissionDto.permissionIds =
			assignPermissionDto.permissionIds.concat(defaultPermissions);

		//Remove deleted permissions from children roles
		const removedPermissions = targetRole.permissions.filter(
			(per) => !assignPermissionDto.permissionIds.includes(per.toString()),
		);
		//finding children roles
		//delete removed permissions from children roles
		const childrenRoleIds = await this.childrenIds(targetRole._id.toString());
		await this.roleRepository.updateMany(
			{ _id: { $in: childrenRoleIds } },
			{ $pull: { permissions: { $in: removedPermissions } } },
		);

		targetRole.permissions = assignPermissionDto.permissionIds;
		return await targetRole.save();
	}

	async getAncestors(roleId: string) {
		let ancestors = await this.roleRepository.aggregate([
			{
				$match: {
					_id: new Types.ObjectId(roleId), // Ensure this matches the document you're starting from
				},
			},
			{
				$graphLookup: {
					from: 'roles', // The collection name should match your tenants collection
					startWith: '$parentId', // Start the lookup with the parentId of the current document
					connectFromField: 'parentId', // Connect using the parentId field from the current document in the chain
					connectToField: '_id', // Connect to the _id field in the parent document
					as: 'ancestors', // The array field where the matched ancestors will be stored
				},
			},
			{
				$project: {
					title: 1, // Adjust these fields based on what information you want to include in the output
					ancestors: 1, // This includes the ancestors array in the output
				},
			},
		]);
		return ancestors[0];
	}

	async getAncestorIds(roleId: string) {
		let ancestors = await this.getAncestors(roleId);

		if (!ancestors) {
			throw new CustomError(
				HttpStatus.NOT_FOUND,
				CustomHttpCodes[4044],
				null,
				null,
				4044,
			);
		}
		let ancestorIds = ancestors.ancestors.map((ancestor: RoleDocument) =>
			ancestor._id.toString(),
		);
		return ancestorIds;
	}

	async children(roleId: string) {
		const childrenTenants = await this.roleRepository.aggregate([
			{
				$match: {
					_id: new Types.ObjectId(roleId),
				},
			},
			{
				$facet: {
					level1: [
						{
							$graphLookup: {
								from: 'roles',

								startWith: '$_id',

								connectFromField: '_id',

								connectToField: 'parentId',

								as: 'children',
							},
						},
					],
				},
			},
			{
				$addFields: {
					level1: { $first: '$level1' },
				},
			},
		]);

		return childrenTenants[0].level1;
	}

	async childrenIds(roleId: string) {
		const childrenTenants = await this.children(roleId);

		const childrenIds = childrenTenants.children.map((child: RoleDocument) =>
			child._id.toString(),
		);

		return childrenIds;
	}
}
