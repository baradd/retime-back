import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';
import { Document, Schema as mSchema } from 'mongoose';
import { ATTEND_TYPE } from 'src/common/const/enums';
import { Tenant } from 'src/modules/tenant/schemas/tenant.schema';
import { User } from 'src/modules/user/schemas/user.schema';
import { WorkingTimeRegulation } from 'src/modules/working-time-regulation/schemas/working-time-regulation.schema';

export enum ATTENDANCE_STATUS {
	COMPLETED = 'completed',
	ABANDONED = 'abandoned',
	REJECTED = 'rejected',
	MISSION = 'mission',
	ABSENCE = 'absence',
	WORKING = 'working',
	OFF = 'off',
}

@Schema({
	versionKey: false,
	toJSON: {
		virtuals: true,
		transform(doc: any, ret: any) {
			delete ret.id;
			return ret;
		},
	},
	toObject: { virtuals: true },
})
export class Attendance extends Document {
	@Prop({ type: String, required: true, trim: true })
	date: string;

	@Prop({ type: mSchema.Types.ObjectId, ref: 'User', required: true })
	userId: string;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: 'workingTimeRegulation',
		required: false,
	})
	workingTimeRegulationId?: string | null;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
		required: true,
		default: '00:00:00',
	})
	extra: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
		required: true,
		default: '00:00:00',
	})
	miss: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
		required: true,
		default: '00:00:00',
	})
	studying: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
		required: true,
		default: '00:00:00',
	})
	duration: string;

	@Prop({
		type: String,
		validate: {
			validator: function (value: string) {
				// Use the regex to validate the time format
				return /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value);
			},
			message: (props) => `${props.value} is not a valid time format (hh:mm:ss)`,
		},
		required: true,
		default: '00:00:00',
	})
	mission: string;

	@Prop({ type: Boolean, Required: true, default: false })
	isHoliday: boolean;

	@Prop({ type: Array, required: true, default: [] })
	entriesExits: string[];

	@Prop({
		type: String,
		enum: ATTENDANCE_STATUS,
		required: true,
		default: ATTENDANCE_STATUS.ABSENCE,
	})
	status: string;

	@Prop({
		type: String,
		enum: ATTEND_TYPE,
		required: false,
	})
	attendType?: string;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: Tenant.name,
		required: true,
	})
	tenantId: string;
}

export type AttendanceDocument = Attendance & Document;

export type GeneralReportType = {
	userId: string;
	firstname: string;
	lastname: string;
	totalExtra: string;
	totalMiss: string;
	totalStudying: string;
	totalDuration: string;
	totalMissions: string;
};

const AttendanceSchema = SchemaFactory.createForClass(Attendance);
export { AttendanceSchema };

AttendanceSchema.virtual('workingTimeRegulation', {
	ref: 'WorkingTimeRegulation',
	localField: 'workingTimeRegulationId',
	foreignField: '_id',
	justOne: true,
});

AttendanceSchema.virtual('user', {
	ref: 'User',
	localField: 'userId',
	foreignField: '_id',
	justOne: true,
});
