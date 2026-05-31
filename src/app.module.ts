/* eslint-disable prettier/prettier */
import {
	MiddlewareConsumer,
	Module,
	NestModule,
	RequestMethod,
} from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppConfigModule } from './config/app/config.module';
import { MongoConfigModule } from './config/database/mongo/config.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { MongoConfigService } from './config/database/mongo/config.service';
import { MongooseModule } from '@nestjs/mongoose';
import { IamModule } from './modules/iam/iam.module';
import { UserModule } from './modules/user/user.module';
import { RedisConfigModule } from './config/database/redis/config.module';
import { WorkingTimeRegulationModule } from './modules/working-time-regulation/working-time-regulation.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { HolidayModule } from './modules/holiday/holiday.module';
import { LimitationModule } from './modules/limitation/limitation.module';
import { RequestModule } from './modules/request/request.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionModule } from './modules/permission/permission.module';
import { SeederModule } from './shared/seeders/seeder.module';
import { RedisModule } from './modules/redis/redis.module';
import { DomainModule } from './modules/domain/domain.module';
import { FileModule } from './modules/file/file.module';

@Module({
	imports: [
		AppConfigModule,
		MongoConfigModule,
		IamModule,
		UserModule,
		RedisConfigModule,
		WorkingTimeRegulationModule,
		AttendanceModule,
		HolidayModule,
		LimitationModule,
		RequestModule,
		RolesModule,
		PermissionModule,
		SeederModule,
		DomainModule,
		FileModule,
		MongooseModule.forRootAsync({
			imports: [MongoConfigModule],
			useFactory: async (mongoConfigService: MongoConfigService) => {
				const userPassConfig =
					process.env.APP_ENV != 'development'
						? {
								user: mongoConfigService.user,
								pass: mongoConfigService.pass,
						  }
						: { user: mongoConfigService.user, pass: mongoConfigService.pass };
				return {
					uri: mongoConfigService.uri,
					dbName: mongoConfigService.dbName,
					...userPassConfig,
				};
			},
			inject: [MongoConfigService],
		}),
		TenantModule,
		RedisModule,
	],
	controllers: [AppController],
	providers: [AppService],
})
export class AppModule {}
