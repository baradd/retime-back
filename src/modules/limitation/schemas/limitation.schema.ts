/* eslint-disable prettier/prettier */
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as SchemaTypes } from 'mongoose';
import { AttendanceSubmitTypes } from 'src/common/const/enums';
import { Tenant } from 'src/modules/tenant/schemas/tenant.schema';
import { User } from 'src/modules/user/schemas/user.schema';

class Coordinate {
	@Prop({ type: SchemaTypes.Types.Decimal128 })
	latitude: number;

	@Prop({ type: SchemaTypes.Types.Decimal128 })
	longitude: number;

	@Prop({ type: String, required: false })
	id?: string;
}

@Schema()
export class Limitation extends Document {
	@Prop({
		type: String,
		required: false,
	})
	title?: string;

	@Prop({
		type: String,
		required: false,
	})
	description?: string;

	@Prop({
		type: [String],
		required: false,
	})
	ips?: string[];

	@Prop({
		type: [String],
		enum: AttendanceSubmitTypes,
		required: true,
		default: ['portal'],
	})
	attendanceSubmitTypes: string[];

	@Prop({ type: [Coordinate], default: [], required: false })
	coordinates?: Coordinate[];

	@Prop({
		type: Number,
		default: 50,
		required: true,
	})
	maxUsers: number;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: Tenant.name,
		required: true,
	})
	tenantId: string;

	@Prop({ type: Date, required: true, default: () => new Date() })
	createdAt: Date;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: User.name,
		required: true,
		trim: true,
	})
	createdBy: string;

	@Prop({ type: Date, required: false, default: null })
	modifiedAt?: Date;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: User.name,
		required: false,
		trim: true,
	})
	modifiedBy?: string;
}

export type LimitationDocument = Limitation & Document;

export const LimitationSchema = SchemaFactory.createForClass(Limitation);
