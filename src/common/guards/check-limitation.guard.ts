/* eslint-disable prettier/prettier */
/* eslint-disable prefer-const */
import {
	Injectable,
	CanActivate,
	ExecutionContext,
	NotFoundException,
	HttpStatus,
	BadRequestException,
} from '@nestjs/common';
import { REQUEST_USER_KEY } from 'src/modules/iam/iam.constants';
import { LimitationService } from 'src/modules/limitation/limitation.service';
import { LimitationDocument } from 'src/modules/limitation/schemas/limitation.schema';
import { UserDocument } from 'src/modules/user/schemas/user.schema';
import { UserService } from 'src/modules/user/user.service';
import { isIPIn192_168_Range } from '../utils/limitations.utils';
import { AttendanceSubmitTypes } from '../const/enums';
import { Coordinate } from 'src/modules/limitation/dto/create-limitation.dto';
import { isPointInPolygon } from '../utils/location.utils';
import CustomError from '../providers/custom-error';
import { CustomHttpCodes } from '../const/custom-http-codes';
import { extractDistinctValues } from '../utils/data.utils';

@Injectable()
export class CheckLimitationGuard implements CanActivate {
	constructor(
		private readonly limitationService: LimitationService,
		private readonly userService: UserService,
	) {}
	async canActivate(context: ExecutionContext): Promise<any> {
		const request = context.switchToHttp().getRequest();
		const activeUser = request[REQUEST_USER_KEY];
		const user: UserDocument = await this.userService.findById(activeUser.id);
		let limitation: LimitationDocument = await this.limitationService.findOne({
			tenantId: user.tenantId,
		});
		if (!limitation) {
			return true;
		}

		const clientIp = request.headers['x-real-ip'];
		const deviceId = request.headers['advertisement-id'];
		const userDeviceIds = await user.devices.map((device) => device.id);

		//checking device limitation
		if (
			limitation.attendanceSubmitTypes.includes(
				AttendanceSubmitTypes.USER_PER_DEVICE,
			)
		) {
			console.log('userDevices', userDeviceIds);
			console.log('deviceId', deviceId);

			if (!userDeviceIds.includes(deviceId)) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40333],
					null,
					null,
					40333,
				);
			}
		}
		console.log('activeUser', activeUser, clientIp);
		//Checking IP limitations
		if (limitation?.ips?.length > 0) {
			if (
				!limitation.ips.includes(clientIp) &&
				!isIPIn192_168_Range(clientIp.toString())
			) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40332],
					null,
					null,
					40332,
				);
			}
		}

		//Checking geolocation limitation
		console.log('Coordinate', request.query);

		if (
			limitation.coordinates.length > 0 &&
			limitation.attendanceSubmitTypes.includes(AttendanceSubmitTypes.GEO_LOCATION)
		) {
			const { latitude, longitude } = request.query;

			if (!latitude || !longitude) {
				throw new BadRequestException('Invalid input for location');
			}

			const point: Coordinate = { latitude, longitude };
			let isInside = false;
			const distinctIds = extractDistinctValues(limitation.coordinates, 'id');
			for (const value of distinctIds) {
				let polygon = limitation.coordinates.filter(
					(coordinate) => coordinate.id === value,
				);

				if (isPointInPolygon(point, polygon)) {
					isInside = true;
					break;
				}
			}

			// limitation.coordinates.forEach((coordinate) => delete coordinate.id);
			// isInside = isPointInPolygon(point, limitation.coordinates);
			if (!isInside) {
				throw new CustomError(
					HttpStatus.FORBIDDEN,
					CustomHttpCodes[40334],
					null,
					null,
					40334,
				);
			}
		}

		return true;
	}
}
