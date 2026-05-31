import {
	ProjectionType,
	FilterQuery,
	SortValues,
	Model,
	UpdateWriteOpResult,
} from 'mongoose';
import { IBaseRepository } from './base.repository.interface';

export abstract class BaseRepositoryImpl<T> implements IBaseRepository<T> {
	model: Model<T>;

	constructor(model: Model<T>) {
		this.model = model;
	}

	async findWithOutPagination(
		where?: FilterQuery<T>,
		populate?: string,
		projection?: string,
	): Promise<T[]> {
		return this.model.find(where, projection).populate(populate).exec();
	}

	async find(
		where?: FilterQuery<T>,
		projection?: ProjectionType<T>,
		page?: number,
		limit?: number,
		sort?: string | { [key: string]: SortValues },
		populate?: any,
	): Promise<T[]> {
		let mongoQuery = this.model.find(where, projection).populate(populate);
		if (sort) {
			mongoQuery = mongoQuery.sort(sort);
		}
		if (page !== undefined && limit !== undefined) {
			mongoQuery = mongoQuery.skip(page * limit).limit(limit);
		}
		return mongoQuery.exec();
	}

	async findOne(
		where: FilterQuery<T>,
		projection?: ProjectionType<T>,
		populate?: any,
	) {
		if (populate) {
			return this.model.findOne(where, projection).populate(populate).exec();
		} else {
			return this.model.findOne(where, projection).exec();
		}
	}

	async findById(id: string, populate?: any): Promise<any> {
		if (populate) {
			return this.model.findById(id).populate(populate).exec();
		} else {
			return this.model.findById(id).exec();
		}
	}

	async create(data: any): Promise<any> {
		return this.model.create(data);
	}

	async updateById(
		id: any,
		data: Partial<unknown>,
	): Promise<UpdateWriteOpResult> {
		return this.model.updateOne({ _id: id }, data).exec();
	}

	async updateOne(
		where: FilterQuery<T>,
		data: Partial<unknown>,
	): Promise<UpdateWriteOpResult> {
		return this.model.updateOne(where, data).exec();
	}

	async updateMany(
		where: FilterQuery<T>,
		data: Partial<unknown>,
	): Promise<unknown> {
		return this.model.updateMany(where, data).exec();
	}

	async findByIdAndUpdate(id: any, data: Partial<unknown>): Promise<any> {
		return this.model.findByIdAndUpdate(id, data, { new: true }).exec();
	}

	async findOneAndUpdate(
		where: FilterQuery<T>,
		data: Partial<unknown>,
		upsert = false,
	): Promise<any> {
		return this.model.findOneAndUpdate(where, data, { new: true, upsert }).exec();
	}

	async deleteById(id: string): Promise<boolean> {
		const result = await this.model.deleteOne({ _id: id }).exec();

		return result.deletedCount > 0;
	}

	async deleteOne(where: FilterQuery<T>): Promise<boolean> {
		const result = await this.model.deleteOne(where).exec();

		return result.deletedCount > 0;
	}

	async count(where: FilterQuery<T>): Promise<any> {
		return this.model.countDocuments(where).exec();
	}

	async aggregate(pipeline: any[]): Promise<any> {
		return this.model.aggregate(pipeline).allowDiskUse(true).exec();
	}
}
