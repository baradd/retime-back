import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsOptional } from 'class-validator';
import { Domain } from 'domain';
import { Document, Schema as mSchema, ObjectId, Types } from 'mongoose';
import { Role } from 'src/modules/roles/schemas/role.schema';

export enum WorkingTypes {
	ON_SITE = 'ON_SITE',
	REMOTE = 'REMOTE',
	HYBRID = 'HYBRID',
	PART_TIME = 'PART_TIME',
	CONSULTING = 'CONSULTING',
}

export enum UserTypes {
	SYSTEM = 'system',
	NORMAL = 'normal',
	PERSONNEL = 'personnel',
	MANAGER = 'manager',
	LEAD = 'lead',
	CEO = 'ceo',
	HR_MANAGER = 'hrManager',
}

export class DeviceData {
	id?: string;
	os: string;
	name: string;
	registeredAt: Date;
}

@Schema({
	toJSON: {
		virtuals: true,
		transform(doc: any, ret: any) {
			delete ret.password;
			return ret;
		},
	},
	toObject: {
		virtuals: true,
		transform(doc: any, ret: any) {
			delete ret.password;
			return ret;
		},
	},
})
export class User extends Document {
	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	firstname: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	lastname: string;

	@Prop({ type: String, required: false, trim: true, maxlength: 255 })
	email?: string;

	@Prop({ type: String, required: true, trim: true })
	username: string;

	@Prop({
		type: String,
		required: true,
		trim: true,
		minlength: 8,
	})
	password: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 11 })
	birthDate: string;

	@Prop({ type: String, false: true, trim: true, maxlength: 10 })
	nationalCode?: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 10 })
	userCode: string;

	@Prop({ type: String, required: false, trim: true, maxlength: 10 })
	internalPhoneNo?: string;

	@Prop({ type: String, required: false, trim: true })
	phoneNo: string;

	@Prop({ type: String, required: false, trim: true, maxlength: 255 })
	birthPlace?: string;

	@Prop({ type: String, required: false, trim: true, maxlength: 255 })
	address?: string;

	@Prop({ type: mSchema.Types.ObjectId, required: false, trim: true })
	workingTimeRegulationId?: string;

	@Prop({
		type: String,
		required: true,
		enum: Object.values(WorkingTypes),
		trim: true,
	})
	workingType: string;

	@Prop({
		type: String,
		required: true,
		enum: Object.values(UserTypes),
		trim: true,
		default: UserTypes.PERSONNEL,
	})
	userType: string;

	@Prop({ type: String, default: '00:00:00', required: false, trim: true })
	maxExtraTime?: string;

	@Prop({ type: String, default: '576:00:00', required: true, trim: true })
	maxDailyLeave: string;

	@Prop({ type: Number, default: 3, required: true, trim: true })
	maxManualTime: number;

	@Prop({ type: Number, default: 0 })
	manualTimeCounter: number;

	@Prop({ type: mSchema.Types.ObjectId, ref: 'Users', required: false })
	creatorId: string;

	@Prop({ type: Date, required: true, default: () => new Date() })
	createdAt: Date;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: 'Tenant',
		required: true,
		trim: true,
	})
	tenantId: string;

	@Prop({
		type: [{ type: mSchema.Types.ObjectId, ref: Role.name }],
		default: [],
	})
	roles: string[];

	@Prop({ type: Boolean, default: true, required: false })
	isActive?: boolean;

	@Prop({ type: [DeviceData], default: [], required: false })
	devices: DeviceData[];

	@Prop({ type: mSchema.Types.ObjectId, ref: 'Domain', required: false })
	domainId: mSchema.Types.ObjectId;

	@Prop({ type: Number, default: 1, required: true })
	deviceCount: number;

	@Prop({ type: Boolean, default: true, required: true })
	autoCalculateExtraHours: boolean;

	@Prop({ type: String, required: false })
	image: string;

	@Prop({ type: Boolean, required: true, default: true })
	allowEditAfterTime: boolean;

	@Prop({ type: String, required: true, default: '20:00:00' })
	addMonthlyLeave: string;
}

export type UserDocument = User & Document;

const UserSchema = SchemaFactory.createForClass(User);

export { UserSchema };
