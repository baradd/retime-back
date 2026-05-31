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
	ForbiddenException,
	HttpStatus,
	Request,
	Headers,
} from '@nestjs/common';
import { WorkingTimeRegulationService } from './working-time-regulation.service';
import { CreateWorkingTimeRegulationDto } from './dto/create-working-time-regulation.dto';
import { UpdateWorkingTimeRegulationDto } from './dto/update-working-time-regulation.dto';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { TenantService } from '../tenant/tenant.service';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { WorkingTimeRegulationDocument } from './schemas/working-time-regulation.schema';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import { DomainService } from '../domain/domain.service';
import { DomainDocument } from '../domain/schemas/domain.schema';
import { TenantDocument } from '../tenant/schemas/tenant.schema';

@Controller('working-time-regulation')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Working-time-regulation')
@UseGuards(CheckPermissionGuard)
export class WorkingTimeRegulationController {
	constructor(
		private readonly workingTimeRegulationService: WorkingTimeRegulationService,
		private readonly tenantService: TenantService,
		private readonly domainService: DomainService,
	) {}
	@Post()
	async create(
		@Body() createWorkingTimeRegulationDto: CreateWorkingTimeRegulationDto,
		@ActiveUser() activeUser: ActiveUserData,
		@Request() req: Request,
	) {
		let origin = (req.headers as any).origin;

		const domain: DomainDocument = await this.domainService.findOne({
			url: origin,
		});

		let activeUserChildrenIds = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		if (
			createWorkingTimeRegulationDto.tenantId !== activeUser.tenantId &&
			!activeUserChildrenIds.includes(createWorkingTimeRegulationDto.tenantId)
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40329],
				null,
				null,
				40329,
			);
		}
		let forbiddenLeaveHour = [];
		if (createWorkingTimeRegulationDto.forbiddenLeaveHours?.length) {
			for (const hour of createWorkingTimeRegulationDto.forbiddenLeaveHours) {
				if (
					hour.forbiddenLeaveHourFrom < createWorkingTimeRegulationDto.entryTime ||
					hour.forbiddenLeaveHourTo > createWorkingTimeRegulationDto.exitTime ||
					hour.forbiddenLeaveHourFrom > hour.forbiddenLeaveHourTo
				) {
					throw new CustomError(
						HttpStatus.FORBIDDEN,
						CustomHttpCodes[4004],
						null,
						null,
						4004,
					);
				} else {
					forbiddenLeaveHour.push(
						hour.forbiddenLeaveHourFrom,
						hour.forbiddenLeaveHourTo,
					);
				}
			}
		}
		if (createWorkingTimeRegulationDto.forChildren) {
			let workingTimeRegulations: Promise<WorkingTimeRegulationDocument>[] = [];
			let tenantChildrenIds = await this.tenantService.childrenIds(
				createWorkingTimeRegulationDto.tenantId,
			);
			for (let childId of tenantChildrenIds) {
				workingTimeRegulations.push(
					this.workingTimeRegulationService.create({
						...createWorkingTimeRegulationDto,
						tenantId: childId,
					}),
				);
			}
			await Promise.all(workingTimeRegulations);
		}
		createWorkingTimeRegulationDto.domainId = domain._id as string;
		createWorkingTimeRegulationDto.forbiddenLeaveHours = forbiddenLeaveHour;

		return await this.workingTimeRegulationService.create({
			...createWorkingTimeRegulationDto,
		});
	}

	@Get()
	async get(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		const userTenant: TenantDocument = await this.tenantService.findById(
			activeUser.tenantId,
		);

		const childrenTenantIds = await this.tenantService.childrenIds(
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

		return await this.workingTimeRegulationService.findAll(getQueryDto);
	}

	@Patch(':id')
	async update(
		@Param('id') workingTimeRegulationId: string,
		@Body() updateWorkingTimeRegulationDto: UpdateWorkingTimeRegulationDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let childrenIds: string[] = await this.tenantService.childrenIds(
			activeUser.tenantId,
		);
		let targetWorkingTimeRegulation =
			await this.workingTimeRegulationService.findById(workingTimeRegulationId);
		if (
			targetWorkingTimeRegulation.tenantId.toString() !== activeUser.tenantId &&
			!childrenIds.includes(targetWorkingTimeRegulation.tenantId.toString())
		) {
			throw new CustomError(
				HttpStatus.FORBIDDEN,
				CustomHttpCodes[40330],
				null,
				null,
				40330,
			);
		}
		return await this.workingTimeRegulationService.updateById(
			workingTimeRegulationId,
			updateWorkingTimeRegulationDto,
		);
	}
}
