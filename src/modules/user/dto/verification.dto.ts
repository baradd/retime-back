import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class VerificationCodeDto {
	@IsNotEmpty({
		message: 'phone number is not given.',
	})
	@ApiProperty({
		required: true,
	})
	phoneNo: string;

	@IsNotEmpty({
		message: 'Verification code is not given.',
	})
	@ApiProperty({
		required: true,
	})
	verificationCode: string;
}
