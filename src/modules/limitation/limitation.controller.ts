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
	UseGuards,
	Inject,
	forwardRef,
	HttpStatus,
} from '@nestjs/common';
import { LimitationService } from './limitation.service';
import { CreateLimitationDto } from './dto/create-limitation.dto';
import { UpdateLimitationDto } from './dto/update-limitation.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { TenantService } from '../tenant/tenant.service';
import { LimitationDocument } from './schemas/limitation.schema';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';

@Controller('limitation')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Limitation')
@UseGuards(CheckPermissionGuard)
export class LimitationController {
	constructor(
		private readonly limitationService: LimitationService,
		@Inject(forwardRef(() => TenantService))
		private readonly tenantService: TenantService,
	) {}

	@Post()
	async create(
		@Body() createLimitationDto: CreateLimitationDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let childrenIds: string[] = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		childrenIds.push(activeUser.tenantId);
		if (
			!createLimitationDto.tenantIds.every((tenantId) =>
				childrenIds.includes(tenantId),
			)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40328],
				null,
				null,
				40328,
			);
		}
		let limitations: Promise<LimitationDocument>[] = [];
		for (let tenantId of createLimitationDto.tenantIds) {
			limitations.push(
				this.limitationService.create({
					...createLimitationDto,
					tenantId,
					createdBy: activeUser.id,
				}),
			);
		}

		return await Promise.all(limitations);
	}

	@Get()
	async findAll(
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
			filter.$and = [
				{ tenantId: { $in: childrenTenantIds.concat(activeUser.tenantId) } },
			];
		} else {
			filter = {
				tenantId: { $in: childrenTenantIds.concat(activeUser.tenantId) },
			};
		}

		getQueryDto.filters = JSON.stringify(filter);
		return this.limitationService.findAll(getQueryDto);
	}

	@Get(':id')
	async findOne(@Param('id') id: string) {
		return this.limitationService.findById(id);
	}

	@Patch(':id')
	async update(
		@Param('id') id: string,
		@Body() updateLimitationDto: UpdateLimitationDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.limitationService.updateById(id, {
			...updateLimitationDto,
			modifiedAt: new Date(),
			modifiedBy: activeUser.id,
		});
	}

	@Delete(':id')
	remove(@Param('id') id: string) {
		return this.limitationService.deleteById(id);
	}
}
