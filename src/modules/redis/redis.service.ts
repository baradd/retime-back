import { Inject, Injectable } from '@nestjs/common';

import { RedisPrefixEnum } from './redis.prefix.enum';
import { RedisRepository } from './repository/redis.repository';

const oneDayInSeconds = 60 * 60 * 24;
const oneHourInSeconds = 60 * 60;
const oneMinuteInSeconds = 60;

@Injectable()
export class RedisService {
	constructor(
		@Inject(RedisRepository) private readonly redisRepository: RedisRepository,
	) {}

	async existVerificationCode(phoneNo: string) {
		return this.redisRepository.exsits(
			RedisPrefixEnum.VERIFICATION_CODE,
			phoneNo,
		);
	}

	async setVerificationCode(phoneNo: string, code: string) {
		return this.redisRepository.setWithExpiry(
			RedisPrefixEnum.VERIFICATION_CODE,
			phoneNo,
			code,
			oneMinuteInSeconds * 2,
		);
	}

	async getVerificationCode(phoneNo: string) {
		return this.redisRepository.get(RedisPrefixEnum.VERIFICATION_CODE, phoneNo);
	}

	async insertRefreshToken(userId: string, tokenId: string): Promise<void> {
		await this.redisRepository.set(
			RedisPrefixEnum.REFRESH_TOKEN,
			userId,
			tokenId,
		);
	}

	async validateRefreshToken(userId: string, tokenId: string): Promise<boolean> {
		const storedId = await this.redisRepository.get(
			RedisPrefixEnum.REFRESH_TOKEN,
			userId,
		);
		return storedId === tokenId;
	}

	async invalidateRefreshToken(userId: string): Promise<void> {
		await this.redisRepository.delete(RedisPrefixEnum.REFRESH_TOKEN, userId);
	}
}
