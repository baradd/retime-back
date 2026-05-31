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
} from '@nestjs/common';
import { PermissionService } from './permission.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { TenantService } from '../tenant/tenant.service';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';

@Controller('permission')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Permission')
@UseGuards(CheckPermissionGuard)
export class PermissionController {
 constructor(
  private readonly permissionService: PermissionService,
  @Inject(forwardRef(() => TenantService))
  private readonly tenantService: TenantService,
 ) {}

 @Get()
 async findAll(
  @Query() getQueryDto: GetQueryDto,
  @ActiveUser() activeUser: ActiveUserData,
 ) {
  return await this.permissionService.findAll(getQueryDto);
 }

 @Get(':id')
 async findOne(@Param('id') id: string) {
  return await this.permissionService.findById(id);
 }
}
