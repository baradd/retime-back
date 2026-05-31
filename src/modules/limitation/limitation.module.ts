import { Module, forwardRef } from '@nestjs/common';
import { LimitationService } from './limitation.service';
import { LimitationController } from './limitation.controller';
import { LimitationRepository } from './repositories/limitation.repository';
import { MongooseModule } from '@nestjs/mongoose';
import { Limitation, LimitationSchema } from './schemas/limitation.schema';
import { UserModule } from '../user/user.module';
import { TenantModule } from '../tenant/tenant.module';

@Module({
 imports: [
  forwardRef(() => TenantModule),
  forwardRef(() => UserModule),
  MongooseModule.forFeature([
   { name: Limitation.name, schema: LimitationSchema },
  ]),
 ],
 controllers: [LimitationController],
 providers: [LimitationService, LimitationRepository],
 exports: [LimitationRepository, LimitationService],
})
export class LimitationModule {}
