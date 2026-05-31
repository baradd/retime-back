import {
	Injectable,
	BadRequestException,
	ExecutionContext,
	CallHandler,
	NestInterceptor,
} from '@nestjs/common';
import * as multer from 'multer';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { transformException } from '@nestjs/platform-express/multer/multer/multer.utils';
// import * as sharp from 'sharp';
import * as fs from 'fs';

export function UploadImageInterceptor(loc: string) {
	@Injectable()
	class UploadImageInterceptorClass implements NestInterceptor {
		async intercept(
			context: ExecutionContext,
			next: CallHandler,
		): Promise<Observable<any>> {
			const ctx = context.switchToHttp();
			const dst = `./assets/${loc}`;
			try {
				await new Promise<void>((resolve, reject) =>
					multer({
						storage: diskStorage({
							destination: dst,
							filename: (req, file, callback) => {
								const name = Buffer.from(file.originalname, 'latin1')
									.toString('utf8')
									.split('.')[0];
								const fileExtName = extname(file.originalname);
								const randomName = Array(4)
									.fill(null)
									.map(() => Math.round(Math.random() * 16).toString(16))
									.join('');
								callback(null, `${name}-${randomName}${fileExtName}`);
							},
						}),
						fileFilter: (req: Request, file, cb) => {
							if (!file.mimetype.match(/^image\/(jpg|jpeg|png)$/)) {
								return cb(
									new BadRequestException('Only image files are allowed!'),
									false,
								);
							}
							cb(null, true);
						},
						limits: { fileSize: 1024 * 1024 * 50 },
					}).single('file')(ctx.getRequest(), ctx.getResponse(), (err: any) => {
						if (err) {
							const error = transformException(err);
							return reject(error);
						}

						resolve();
					}),
				);
				const file = ctx.getRequest().file;

				// if (loc === 'thumbnail' && file) {
				// 	const filePath = join(dst, file.filename);

				// 	try {
				// 		await sharp(filePath)
				// 			.resize(150, 150)
				// 			.toFile(join(dst, `thumbnail-${file.filename}`));

				// 		fs.unlinkSync(filePath);
				// 	} catch (thumbnailError) {
				// 		throw new BadRequestException('Failed to process the thumbnail');
				// 	}
				// }

				return next.handle();
			} catch (e) {
				if (ctx.getRequest().cleanupUploadedFile) {
					await ctx.getRequest().cleanupUploadedFile();
				}
				throw e;
			}
		}
	}

	return UploadImageInterceptorClass;
}
