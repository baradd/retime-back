import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as SchemaTypes, Types } from 'mongoose';
import { User } from 'src/modules/user/schemas/user.schema';

export enum REQUEST_TYPE {
	DAILY_LEAVE = 'dailyLeave',
	HOURLY_MISSION = 'hourlyMission',
	DAILY_MISSION = 'dailyMission',
	HOURLY_LEAVE = 'hourlyLeave',
	EXTRA = 'extra',
	SELF_EXTRA = 'selfExtra',
}

export enum REQUEST_STATUS {
	CONFIRMED = 'confirmed',
	REJECTED = 'rejected',
	WAITING_CONFIRMATION = 'waitingConfirmation',
	COUNTED = 'counted',
	SYSTEM_REJECTED = 'systemRejected',
	IN_PROGRESS = 'inProgress'
}

@Schema()
export class Request extends Document {
	@Prop({
		type: SchemaTypes.Types.ObjectId,
		required: true,
		ref: 'User',
	})
	userId: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
	})
	dateFrom: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
	})
	dateTo: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	timeFrom: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	timeTo: string;

	@Prop({
		type: String,
		enum: REQUEST_TYPE,
	})
	type: string;

	@Prop({
		type: String,
		maxlength: 250,
		required: false,
		trim: true,
	})
	description?: string;

	@Prop({
		type: String,
		enum: REQUEST_STATUS,
	})
	status: string;

	@Prop({
		type: Date,
		required: true,
		default: () => new Date(),
	})
	createdAt: Date;

	@Prop({
		required: false,
		default: null,
	})
	modifiedAt?: Date;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: User.name,
		required: false,
	})
	modifiedBy?: string;

	@Prop({
		type: [{ type: Types.ObjectId, ref: User.name }],
		ref: User.name,
		required: false,
	})
	approvers: string[];

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: 'Tenant',
		required: true,
	})
	tenantId: string;
}

export type RequestDocument = Request & Document;

const RequestSchema = SchemaFactory.createForClass(Request);

export { RequestSchema };
