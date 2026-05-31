import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class Domain extends Document {
	@Prop({ required: true, type: String, length: 100 })
	title: string;

	@Prop({ required: true, type: String, length: 100 })
	url: string;

	@Prop({ type: String, length: 255, required: false })
	description?: string;

	@Prop({ type: Date, default: () => new Date(), required: false })
	createdAt: Date;

	@Prop({ type: String, required: false, trim: true, unique: true })
	domainKey: string;
}

export type DomainDocument = Domain & Document;

const DomainSchema = SchemaFactory.createForClass(Domain);

export { DomainSchema };
