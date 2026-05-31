import { Module, forwardRef } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { IamModule } from '../iam/iam.module';
import { UserRepositoryImpl } from './repository/users.repository';
import { User, UserSchema } from './schemas/user.schema';
import { TenantModule } from '../tenant/tenant.module';
import { RolesModule } from '../roles/roles.module';
import { PermissionModule } from '../permission/permission.module';
import { LimitationModule } from '../limitation/limitation.module';
import { SmsModule } from '../sms/sms.module';
import { RedisModule } from '../redis/redis.module';
import { DomainModule } from '../domain/domain.module';
import { CronJobService } from 'src/common/providers/corntab.service';

@Module({
	imports: [
		forwardRef(() => IamModule),
		forwardRef(() => TenantModule),
		forwardRef(() => RolesModule),
		forwardRef(() => PermissionModule),
		forwardRef(() => LimitationModule),
		SmsModule,
		RedisModule,
		DomainModule,
		MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
	],
	controllers: [UserController],
	providers: [UserService, UserRepositoryImpl, CronJobService],
	exports: [UserService, UserRepositoryImpl],
})
export class UserModule {}
