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
} from '@nestjs/common';
import { HolidayService } from './holiday.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { GetQueryDto } from 'src/shared/crud/dtos/get-query.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Auth } from '../iam/authentication/decorators/auth.decorator';
import { AuthType } from '../iam/authentication/enums/auth-type.enum';
import { CheckPermissionGuard } from 'src/common/guards/check-permission.guard';
import { TenantService } from '../tenant/tenant.service';
import { ActiveUser } from '../iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { HolidayDocument } from './schemas/holiday.schema';
import CustomError from 'src/common/providers/custom-error';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';

@Controller('holiday')
@ApiBearerAuth('token')
@Auth(AuthType.Bearer)
@ApiTags('Holiday')
@UseGuards(CheckPermissionGuard)
export class HolidayController {
 constructor(
  private readonly holidayService: HolidayService,
  private readonly tenantService: TenantService,
 ) {}

 @Post()
 async create(
  @Body() createHolidayDto: CreateHolidayDto,
  @ActiveUser() activeUser: ActiveUserData,
 ) {
  let childrenIds = await this.tenantService.childrenIds(activeUser.tenantId);
  if (
   createHolidayDto.tenantId != activeUser.tenantId &&
   !childrenIds?.includes(createHolidayDto.tenantId)
  ) {
   throw new CustomError(
    HttpStatus.FORBIDDEN,
    CustomHttpCodes[40320],
    null,
    null,
    40320,
   );
  }
  if (createHolidayDto.forChildren === true) {
   let tenantChildren = await this.tenantService.childrenIds(
    createHolidayDto.tenantId,
   );
   let holidays: Promise<HolidayDocument>[] = [];
   tenantChildren.push(createHolidayDto.tenantId);
   for (let childId of tenantChildren) {
    holidays.push(
     this.holidayService.create({ ...createHolidayDto, tenantId: childId }),
    );
   }
   return await Promise.all(holidays);
  }
  return await this.holidayService.create(createHolidayDto);
 }

 @Get()
 async findAll(
  @Query() getQueryDto: GetQueryDto,
  @ActiveUser() activeUser: ActiveUserData,
 ) {
  const childrenTenantIds = await this.tenantService.childrenIds(
   activeUser.tenantId,
  );
  childrenTenantIds.push(activeUser.tenantId);
  let filter: any;
  filter = getQueryDto?.filters;
  if (filter) {
   filter = JSON.parse(filter);
   filter.tenantId = activeUser.tenantId;
  } else {
   filter = { tenantId: { $in: childrenTenantIds } };
  }

  getQueryDto.filters = JSON.stringify(filter);
  return this.holidayService.findAll(getQueryDto);
 }

 // @Get(':id')
 // findOne(@Param('id') id: string) {
 //   return this.holidayService.findById(id);
 // }

 @Patch(':id')
 async update(
  @Param('id') id: string,
  @Body() updateHolidayDto: UpdateHolidayDto,
  @ActiveUser() activeUser: ActiveUserData,
 ) {
  let holiday = await this.holidayService.findById(id);
  let childrenIds = await this.tenantService.childrenIds(activeUser.tenantId);

  if (
   holiday.tenantId.toString() !== activeUser.tenantId &&
   !childrenIds.includes(holiday.tenantId.toString())
  ) {
   throw new ForbiddenException(403, CustomHttpCodes[403]);
  }
  return this.holidayService.updateById(id, updateHolidayDto);
 }

 @Delete(':id')
 remove(@Param('id') id: string) {
  // attendances with deleted holiday date and tenantId should recalculate
  return this.holidayService.deleteById(id);
 }
}
