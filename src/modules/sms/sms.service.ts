import { Injectable } from '@nestjs/common';
import { CreateSmDto } from './dto/create-sm.dto';
import { UpdateSmDto } from './dto/update-sm.dto';
import { RedisConfigService } from 'src/config/database/redis/config.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class SmsService {
	constructor(private readonly redisService: RedisService) {}

	async sendVerificationCode(phoneNo: string) {
		let existsVerificationCode =
			await this.redisService.existVerificationCode(phoneNo);
		if (existsVerificationCode) return true;

		// Generate a random 5-digit number.
		const verificationCode = Math.floor(1000 + Math.random() * 90000).toString();

		await this.redisService.setVerificationCode(phoneNo, verificationCode);

		return true;
	}
}
