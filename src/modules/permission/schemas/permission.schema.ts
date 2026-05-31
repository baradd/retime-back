import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { IsOptional } from 'class-validator';
import { Document, Schema as SchemaTypes } from 'mongoose';

export enum PermissionTypes {
 APPLICATION = 'application',
 CATEGORY = 'category',
 MENU_ITEM = 'menuItem',
 ENDPOINT = 'endpoint',
}
@Schema()
export class Permission extends Document {
	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	title: string;

	@Prop({ type: String, required: true, trim: true, maxlength: 255 })
	url: string;

	@Prop({ type: String, required: true, enum: PermissionTypes })
	type: string;

	@Prop({
		type: SchemaTypes.Types.ObjectId,
		required: false,
		ref: Permission.name,
	})
	parentId: string;

	@Prop({ type: String, required: false, trim: true })
	method: string;
}

export type PermissionDocument = Permission & Document;

const PermissionSchema = SchemaFactory.createForClass(Permission);

export { PermissionSchema };
