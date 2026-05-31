import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Domain } from 'domain';
import { Document, Types, Schema as mSchema } from 'mongoose';
import { TenantTypes } from 'src/common/const/enums';
import { User } from 'src/modules/user/schemas/user.schema';

@Schema()
export class Tenant {
	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	title: string;

	@Prop({ type: String, required: false, trim: true, maxlength: 255 })
	enName: string;

	@Prop({
		type: mSchema.Types.ObjectId,
		trim: true,
		ref: Tenant.name,
	})
	parentId?: string;

	@Prop({ enum: TenantTypes, required: false })
	type?: string;

	@Prop({ type: String, required: true, default: 0 })
	path: string;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: Domain.name,
	})
	domainId: mSchema.Types.ObjectId;

	@Prop({ type: mSchema.Types.ObjectId, ref: 'User', required: false })
	creatorId: string;

	@Prop({type:String , required:false})
	image: string;;

	@Prop({ type: Date, required: true, default: () => new Date() })
	createdAt: Date;
}

export type TenantDocument = Tenant & Document;

const TenantSchema = SchemaFactory.createForClass(Tenant);

export { TenantSchema };
