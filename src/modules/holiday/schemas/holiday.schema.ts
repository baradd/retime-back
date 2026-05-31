import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Schema as SchemaTypes } from 'mongoose';
import { Tenant } from 'src/modules/tenant/schemas/tenant.schema';

export enum Countries {
 IRAN = 'Iran',
 UAE = 'UAE',
}

@Schema()
export class Holiday extends Document {
	@Prop({ type: String, trim: true, required: true })
	date: string;

	@Prop({ type: String, maxlength: 255, trim: true, required: false })
	description?: string;

	@Prop({ type: String, enum: Countries })
	country: string;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		ref: Tenant.name,
		required: true,
		trim: true,
	})
	tenantId: string;
}

export type HolidayDocument = Document & Holiday;

const HolidaySchema = SchemaFactory.createForClass(Holiday);

export { HolidaySchema };
