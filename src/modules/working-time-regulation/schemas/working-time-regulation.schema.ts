import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsOptional } from 'class-validator';
import { Domain } from 'domain';
import { Document, Types, Schema as mSchema } from 'mongoose';

@Schema()
export class WorkingTimeRegulation {
	@Prop({
		type: String,
		required: true,
		trim: true,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	entryTime: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	exitTime: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	flexible: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	title: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
	})
	legalExtra: string;

	@Prop({ type: Boolean, required: true, default: true, trim: true })
	isActive: boolean;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: Domain.name,
	})
	domainId: mSchema.Types.ObjectId;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: 'Tenant',
		required: true,
		trim: true,
	})
	tenantId: mSchema.Types.ObjectId;

	@Prop({ type: Array, required: false, default: [] })
	forbiddenLeaveHours: string[];
}

export type WorkingTimeRegulationDocument = WorkingTimeRegulation & Document;

const WorkingTimeRegulationSchema = SchemaFactory.createForClass(
	WorkingTimeRegulation,
);

export { WorkingTimeRegulationSchema };
