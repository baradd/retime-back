/* eslint-disable prettier/prettier */
import { Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { TenantTypes } from 'src/common/const/enums';
import { PermissionService } from 'src/modules/permission/permission.service';
import { RolesService } from 'src/modules/roles/roles.service';
import { TenantService } from 'src/modules/tenant/tenant.service';
import { UserTypes, WorkingTypes } from 'src/modules/user/schemas/user.schema';
import { UserService } from 'src/modules/user/user.service';
import { domains, permissions, roles, tenants, users } from './all-data';
import { DomainService } from 'src/modules/domain/domain.service';

@Injectable()
export class SeederService {
	constructor(
		private readonly tenantService: TenantService,
		private readonly userService: UserService,
		private readonly permissionService: PermissionService,
		private readonly roleService: RolesService,
		private readonly domainService: DomainService,
	) {}
	async run() {
		let tenant = await this.tenantService.findOne({});
		if (tenant) {
			return false;
		}
		await this.tenantService.create(tenants);

		await this.permissionService.create(permissions);

		// create a role
		await this.roleService.create(roles);

		await this.domainService.create(domains);

		//creating User
		for (let user of users) {
			await this.userService.create({ ...user });
		}
	}
}
