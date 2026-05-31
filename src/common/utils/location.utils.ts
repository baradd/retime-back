import * as geolib from 'geolib';
import { Coordinate } from 'src/modules/limitation/dto/create-limitation.dto';

export function isPointInPolygon(point: Coordinate, polygon: Coordinate[]) {
	const isInside = geolib.isPointInPolygon(point, polygon);
	return isInside;
}
