import {
	Controller,
	Body,
	UseGuards,
	Res,
	HttpException,
	HttpStatus,
	Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { Response } from 'express';
import * as fs from 'fs';

@Controller('file')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('file')
@UseGuards(CheckPermissionGuard)
export class FileController {
	// constructor(private readonly tenantService: TenantService) {}

	@ApiBody({
		schema: {
			type: 'object',
			properties: {
				filePath: {
					type: 'string',
				},
			},
			required: ['filePath'],
		},
	})
	@Post()
	async getFile(@Body() body: { filePath: string }, @Res() res: Response) {
		const { filePath } = body;
		if (!fs.existsSync(filePath)) {
			throw new HttpException('File not found', HttpStatus.NOT_FOUND);
		}
		return res.download(filePath);
	}
}
