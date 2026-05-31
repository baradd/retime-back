import { forwardRef, Module } from '@nestjs/common';
import { FileController } from './file.controller';
import { FileService } from './file.service';
import { UserModule } from '../user/user.module';

@Module({
	imports: [
		forwardRef(() => UserModule),
		// MongooseModule.forFeature([{ name: Tenant.name, schema: TenantSchema }]),
	],
	controllers: [FileController],
	providers: [FileService],
	exports: [FileService, /*TenantRepository*/],
})
export class FileModule {}
