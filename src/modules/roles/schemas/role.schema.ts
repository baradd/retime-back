import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Domain } from 'domain';
import { Document, Schema as mSchema } from 'mongoose';
import { Permission } from 'src/modules/permission/schemas/permission.schema';
import { Tenant } from 'src/modules/tenant/schemas/tenant.schema';
import { User } from 'src/modules/user/schemas/user.schema';

@Schema()
export class Role extends Document {
	@Prop({ type: mSchema.Types.ObjectId, required: false, ref: Role.name })
	parentId: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	title: string;

	@Prop({ type: String, trim: true, maxlength: 255, required: false })
	description: string;

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: Tenant.name,
		required: true,
		trim: true,
	})
	tenantId: string;

	@Prop({
		type: [{ type: mSchema.Types.ObjectId, ref: Permission.name }],
		default: [],
	})
	permissions: string[];

	@Prop({
		type: mSchema.Types.ObjectId,
		ref: Domain.name,
	})
	domainId: string;

	@Prop({ type: mSchema.Types.ObjectId })
	creatorId: string;
}

export type RoleDocument = Role & Document;

const RoleSchema = SchemaFactory.createForClass(Role);

export { RoleSchema };
