import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { setupSwagger } from './config/swagger/index';
import { ResponseInterceptors } from './common/interceptors/response.interceptors';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { MongoExceptionFilter } from './common/filters/mongo-exception.filter';
import { OtherExceptionFilter } from './common/filters/other-exception.filter';
import { UnauthorizedExceptionFilter } from './common/filters/unauthorized-exception.filter';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	// Define your CORS options
	const corsOptions: CorsOptions =
		process.env.APP_ENV === 'production'
			? {
					origin: (origin, callback) => {
						// Allow requests with no origin (like mobile apps or curl requests)
						if (!origin) return callback(null, true);

						// Deny requests from localhost
						if (origin.includes('localhost')) {
							return callback(new Error('Not allowed by CORS'), false);
						}

						// Allow other origins
						return callback(null, true);
					},
			  }
			: {};

	app.enableCors(corsOptions);
	app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
	app.useGlobalInterceptors(new ResponseInterceptors());

	app.useGlobalFilters(new OtherExceptionFilter());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalFilters(new MongoExceptionFilter());
	app.useGlobalFilters(new UnauthorizedExceptionFilter());

	setupSwagger(app);
	await app.listen(process.env.APP_PORT);
}
bootstrap();
