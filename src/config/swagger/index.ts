import { INestApplication } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import {
 SWAGGER_API_CURRENT_VERSION,
 SWAGGER_API_DESCRIPTION,
 SWAGGER_API_NAME,
 SWAGGER_API_ROOT,
} from './constants';

export const setupSwagger = (app: INestApplication) => {
 const config = new DocumentBuilder()
  .setTitle(SWAGGER_API_NAME)
  .setDescription(SWAGGER_API_DESCRIPTION)
  .setVersion(SWAGGER_API_CURRENT_VERSION)
  .addBearerAuth(
   {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    in: 'header',
   },
   'token',
  )
  .build();
 const document = SwaggerModule.createDocument(app, config);
 SwaggerModule.setup(SWAGGER_API_ROOT, app, document);
};
