import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import jwtConfig from './config/jwt.config';
import { BcryptService } from './hashing/bcrypt.service';
import { HashingService } from './hashing/hashing.service';
import { JwtModule } from '@nestjs/jwt';
import { AuthenticationController } from './authentication/authentication.controller';
import { AuthenticationService } from './authentication/authentication.service';
import { AccessTokenGuard } from './authentication/guards/access-token.guard';
import { RefreshTokenIdsStorage } from './authentication/refresh-token-ids.storage';
import { UserModule } from '../user/user.module';
import { AuthenticationGuard } from './authentication/guards/authentication.guard';
import { DomainModule } from '../domain/domain.module';

@Module({
	imports: [
		DomainModule,
		forwardRef(() => UserModule),
		JwtModule.registerAsync(jwtConfig.asProvider()),
		ConfigModule.forFeature(jwtConfig),
	],
	providers: [
		{ provide: HashingService, useClass: BcryptService },
		{ provide: APP_GUARD, useClass: AuthenticationGuard },
		AccessTokenGuard,
		AuthenticationService,
		RefreshTokenIdsStorage,
	],
	controllers: [AuthenticationController],
	exports: [HashingService, AuthenticationService],
})
export class IamModule {}
