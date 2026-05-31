import {
	Controller,
	Post,
	Body,
	Patch,
	Param,
	Get,
	Query,
	UseGuards,
	ForbiddenException,
	HttpStatus,
	Request,
	UseInterceptors,
	UploadedFile
} from '@nestjs/common';
import { TenantService } from './tenant.service';
import {
	CreateTenantDto,
	CreateTenantWithFileDto,
} from './dto/create-tenant.dto';
import {
	ApiBearerAuth,
	ApiBody,
	ApiConsumes,
	ApiTags
} from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import {
	UpdateTenantDto,
	UpdateTenantWithFileDto,
} from './dto/update-tenant.dto';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { TenantTypes } from 'src/common/const/enums';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { DomainService } from '../domain/domain.service';
import { DomainDocument } from '../domain/schemas/domain.schema';
import { UploadImageInterceptor } from 'src/common/interceptors/upload-image.interceptor';
import * as fs from 'fs';

@Controller('tenant')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Tenant')
@UseGuards(CheckPermissionGuard)
export class TenantController {
	constructor(
		private readonly tenantService: TenantService,
		private readonly domainService: DomainService,
	) {}

	
	@ApiConsumes('multipart/form-data')
	@ApiBody({ type: CreateTenantWithFileDto })
	@UseInterceptors(new (UploadImageInterceptor('logo'))())
	@Post()
	async create(
		@Body() createTenantDto: CreateTenantDto,
		@UploadedFile() file,
		@ActiveUser() activeUser: ActiveUserData,
		@Request() req: any,
	) {
		try {
			let origin = (req.headers as any).origin;
			const domain: DomainDocument = await this.domainService.findOne({
				url: origin,
			});

			let myChildrenIds = await this.tenantService.childrenIds(
				activeUser.tenantId,
			);
			if (createTenantDto.type === TenantTypes.SYSTEM) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40316],
					null,
					null,
					40316,
				);
			}
			if (
				createTenantDto.parentId != activeUser.tenantId &&
				!myChildrenIds.includes(createTenantDto.parentId)
			) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40321],
					null,
					null,
					40321,
				);
			}
			let tenant = await this.tenantService.create({
				...createTenantDto,
				creatorId: activeUser.id,
				domainId: domain._id,
				image: file ? `${file.destination}/${file.filename}` : undefined,
			});

			if (!tenant) {
				fs.unlinkSync(file.path);
			}
			let ancestorIds = await this.tenantService.getAncestorIds(tenant._id);
			let path: string;
			path = ancestorIds.join('.');
			path = path.concat(`.${tenant._id.toString()}`);
			await this.tenantService.updateById(tenant._id, { path });
			return tenant;
		} catch (e) {
			if (req.cleanupUploadedFile) {
				await req.cleanupUploadedFile();
			}

			throw e;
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
			filter._id = { $in: childrenTenantIds.concat(activeUser.tenantId) };
		} else {
			filter = { _id: { $in: childrenTenantIds.concat([activeUser.tenantId]) } };
		}
		getQueryDto.filters = JSON.stringify(filter);

		return await this.tenantService.findAll(getQueryDto);
	}

	@ApiConsumes('multipart/form-data')
	@ApiBody({ type: UpdateTenantWithFileDto })
	@UseInterceptors(new (UploadImageInterceptor('logo'))())
	@Patch(':id')
	async update(
		@Body() updateTenantDto: UpdateTenantDto,
		@Param('id') tenantId: string,
		@UploadedFile() file,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let myChildrenIds = await this.tenantService.childrenIds(activeUser.tenantId);
		if (!myChildrenIds.includes(tenantId)) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40322],
				null,
				null,
				40322,
			);
		}

		await this.tenantService.findOneAndUpdate(
			{ _id: tenantId },
			{ image: file ? `${file.destination}/${file.filename}` : null },
		);

		return await this.tenantService.updateById(tenantId, updateTenantDto);
	}

	@Get('/my-children')
	async children(@ActiveUser() activeUser: ActiveUserData) {
		return await this.tenantService.children(activeUser.tenantId);
	}

	@Get('/my-children-ids')
	async childrenIds(@ActiveUser() activeUser: ActiveUserData) {
		return await this.tenantService.childrenIds(activeUser.tenantId);
	}

	@Get('/ancestors')
	async getAncestors(@ActiveUser() activeUser: ActiveUserData) {
		return await this.tenantService.getAncestors(activeUser.tenantId);
	}

	@Get('/ancestor-ids')
	async getAncestorIds(@ActiveUser() activeUser: ActiveUserData) {
		return await this.tenantService.getAncestorIds(activeUser.tenantId);
	}

	@Get('/user-headQuarter')
	async getHeadQuarter(@ActiveUser() ActiveUser: ActiveUserData) {
		return await this.tenantService.findHeadQuarterOrBranch(ActiveUser.tenantId);
	}
}
