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
	NotFoundException,
	UseGuards,
	HttpStatus,
} from '@nestjs/common';
import { RequestService } from './request.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { UpdateStatusDto } from './dto/update-status.dto';
import { REQUEST_STATUS, REQUEST_TYPE } from './schemas/request.schema';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import CustomError from 'src/common/providers/custom-error';
import { calculateDateDifference } from 'src/common/utils/date-utils';

@Controller('request')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Requests')
@UseGuards(CheckPermissionGuard)
export class RequestController {
	constructor(private readonly requestService: RequestService) {}

	@Post()
	create(
		@Body() createRequestDto: CreateRequestDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return this.requestService.create(createRequestDto, activeUser);
	}

	@Get()
	async find(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let filter: any;
		filter = getQueryDto?.filters;

		if (filter) {
			filter = JSON.parse(filter);
			filter.approvers = { $elemMatch: { $eq: activeUser.id } };
		} else {
			filter = {
				approvers: { $elemMatch: { $eq: activeUser.id } },
			};
		}
		filter.status = { $ne: REQUEST_STATUS.IN_PROGRESS };
		getQueryDto.filters = JSON.stringify(filter);
		return await this.requestService.findAll(getQueryDto);
	}

	@Get('/my-requests')
	async getMyRequests(
		@Query() getQueryDto: GetQueryDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		let filter: any;
		filter = getQueryDto?.filters;
		if (filter) {
			filter = JSON.parse(filter);
			filter.userId = activeUser.id;
		} else {
			filter = { userId: activeUser.id };
		}
		getQueryDto.filters = JSON.stringify(filter);
		return await this.requestService.findAll(getQueryDto);
	}

	@Get(':id')
	async findOne(@Param('id') requestId: string) {
		return await this.requestService.findById(requestId);
	}

	@Patch('/status')
	async updateStatus(
		@Body() updateStatusDto: UpdateStatusDto,
		@ActiveUser() activeUser: ActiveUserData,
	) {
		return await this.requestService.updateStatus(updateStatusDto, activeUser);
	}

	@Patch(':id')
	async update(
		@Param('id') id: string,
		@Body() updateRequestDto: UpdateRequestDto,
		@ActiveUser() activeUser: ActiveUserData
	) {
		return this.requestService.updateRequestDescription(id,updateRequestDto , activeUser)
	}
}
