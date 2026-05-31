import { BaseRepositoryImpl } from '../repositories/base.repository.impl';
import { BaseSchema } from '../repositories/base.schema';
import {
 FilterQuery,
 ProjectionType,
 Types,
 UpdateWriteOpResult,
} from 'mongoose';
import { GetQueryDto } from '../dtos/get-query.dto';
import { CustomMessages } from 'src/common/const/custom-messages';
import CustomError from 'src/common/providers/custom-error';
import { HttpStatus } from '@nestjs/common';

export abstract class BaseService<T extends BaseSchema> {
 constructor(private readonly repository: BaseRepositoryImpl<T>) {}

 async findWithOutPagination(
  where?: FilterQuery<T>,
  populate?: string,
  projection?: string,
 ): Promise<T[]> {
  return this.repository.findWithOutPagination(where, populate, projection);
 }

 async findAll(query: GetQueryDto) {
  let condition: any = { $and: [] };
  let sort = null;
  let filters = null;
  try {
   if (query.filters) {
    filters = JSON.parse(query.filters);
    condition.$and.push(filters);
   }

   if (query.search) {
    const search = JSON.parse(query.search);
    // condition.$and = [];
    const orCond = { $or: [] };
    for (const key in search) {
     if (search.hasOwnProperty(key)) {
      const obj = {};
      obj[key] = { $regex: new RegExp(search[key], 'i') };
      orCond.$or.push(obj);
     }
    }
    condition.$and.push(orCond);
   }

   if (query.sort) {
    sort = JSON.parse(query.sort);
   }
  } catch (err) {
   throw new CustomError(
    HttpStatus.BAD_REQUEST,
    ` [filters/customFilters/search] ${CustomMessages.INVALID_JSON}`,
   );
  }

  if (condition.$and.length == 0) {
   condition = {};
  }

  const count = await this.repository.count(condition);
  const data = await this.repository.find(
   condition,
   query?.projection,
   query.page,
   query.size,
   sort,
   query.populate,
  );
  return { data, count };
 }

 async findAllWithAggregate(query: GetQueryDto) {
  let pipeline = [];
  pipeline.push({
   $project: {
    _id: 0,
    id: '$_id',
    ...query.projection,
   },
  });
  let sort = null;
  let filters = null;
  try {
   if (query.filters) {
    filters = JSON.parse(query.filters);
    filters = Object.entries(filters).map(([key, value]) => {
     // if (key === '_id') {
     //   value = Array.isArray(value)
     //     ? value.map((v) => new Types.ObjectId(v))
     //     : new Types.ObjectId(value as string);
     // }
     return { [key]: value };
    });

    if (filters) pipeline.push({ $match: { $and: filters } });
   }

   if (query.sort) {
    sort = JSON.parse(query.sort);
    pipeline.push({
     $sort: sort,
    });
   }
  } catch (err) {
   throw new CustomError(
    HttpStatus.BAD_REQUEST,
    ` [filters/customFilters/search] ${CustomMessages.INVALID_JSON}`,
   );
  }

  pipeline = pipeline.concat([
   {
    $facet: {
     metadata: [{ $count: 'count' }],
     data: [{ $skip: query.size * query.page }, { $limit: query.size }],
    },
   },
   {
    $project: {
     count: { $arrayElemAt: ['$metadata.count', 0] },
     data: 1,
    },
   },
  ]);
  const [result] = await this.aggregate(pipeline);

  result.count = result?.count ? result.count : 0;
  return result;
 }

 async findWithAggregate(query: GetQueryDto) {
  const pipeline = [];
  pipeline.push({
   $project: {
    _id: 0,
    id: '$_id',
    ...query.projection,
   },
  });
  let sort = null;
  let filters = null;
  try {
   if (query.filters) {
    filters = JSON.parse(query.filters);
    filters = Object.entries(filters).map(([key, value]) => ({
     [key]: value,
    }));
    if (filters) pipeline.push({ $match: { $and: filters } });
   }

   if (query.sort) {
    sort = JSON.parse(query.sort);
    pipeline.push({
     $sort: sort,
    });
   }
  } catch (err) {
   throw new CustomError(
    HttpStatus.BAD_REQUEST,
    ` [filters/customFilters/search] ${CustomMessages.INVALID_JSON}`,
   );
  }

  const result = await this.aggregate(pipeline);

  return result;
 }

 isCouldbeObjectId(str) {
  if (typeof str === 'string') {
   return /^[a-f\d]{24}$/i.test(str);
  } else if (Array.isArray(str)) {
   return str.every((arrStr) => /^[a-f\d]{24}$/i.test(arrStr));
  }
  return false;
 }

 convertToObjectId$or(query) {
  /* eslint-disable no-param-reassign */
  if (typeof query !== 'object' || Array.isArray(query)) {
   return query;
  }

  return Object.keys(query).reduce((curr: any, subKey) => {
   if (this.isCouldbeObjectId(query[subKey])) {
    query[subKey] = Array.isArray(query[subKey])
     ? query[subKey].map((v) => new Types.ObjectId(v))
     : new Types.ObjectId(query[subKey]);
   } else if (
    typeof query[subKey] === 'object' &&
    query[subKey].$in &&
    this.isCouldbeObjectId(query[subKey].$in)
   ) {
    // Is an array of strings similar to ObjectId
    // or an string similar to ObjectId
    let multiMatch;
    const $or = [];

    multiMatch = {};
    multiMatch[subKey] = query[subKey];
    $or.push(multiMatch);

    multiMatch = {};
    multiMatch[subKey] = {
     $in: query[subKey].$in.map((v) => new Types.ObjectId(v)),
    };
    $or.push(multiMatch);

    if (curr.$and) {
     curr.$and.push({ $or });
    } else if (curr.$or) {
     curr.$and = [{ $or: curr.$or }, { $or }];
     delete curr.$or;
    } else {
     curr.$or = $or;
    }
   } else if (
    typeof query[subKey] === 'object' &&
    !Array.isArray(query[subKey])
   ) {
    curr[subKey] = this.convertToObjectId$or(query[subKey]);
   } else if (
    typeof query[subKey] === 'object' &&
    Array.isArray(query[subKey])
   ) {
    const a = query[subKey].map((q) => this.convertToObjectId$or(q));

    curr[subKey] = a;
   } else {
    curr[subKey] = query[subKey];
   }
   return curr;
  }, {});
  /* eslint-enable no-param-reassign */
 }

 async find(query: GetQueryDto): Promise<any> {
  let condition: any = { $and: [] };
  let sort = null;
  let filters = null;
  try {
   if (query.filters) {
    filters = JSON.parse(query.filters);
    condition.$and.push(filters);
   }

   if (query.search) {
    const search = JSON.parse(query.search);
    // condition.$and = [];
    const orCond = { $or: [] };
    for (const key in search) {
     if (search.hasOwnProperty(key)) {
      const obj = {};
      obj[key] = { $regex: new RegExp(search[key], 'i') };
      orCond.$or.push(obj);
     }
    }
    condition.$and.push(orCond);
   }

   if (query.sort) {
    sort = JSON.parse(query.sort);
   }
  } catch (err) {
   throw new CustomError(
    HttpStatus.BAD_REQUEST,
    ` [filters/customFilters/search] ${CustomMessages.INVALID_JSON}`,
   );
  }

  if (condition.$and.length == 0) {
   condition = {};
  }
  return this.repository.find(
   condition,
   query?.projection,
   null,
   null,
   sort,
   query.populate,
  );
 }

 async findOne(
  where: FilterQuery<T>,
  projection?: ProjectionType<T>,
  populate?: any,
 ): Promise<any> {
  return this.repository.findOne(where, projection, populate);
 }

 async findById(id: any, populate?: any): Promise<T> {
  return this.repository.findById(id, populate);
 }

 async create(data: any): Promise<any> {
  return this.repository.create(data);
 }

 async updateById(
  id: any,
  data: Partial<unknown>,
 ): Promise<UpdateWriteOpResult> {
  return this.repository.updateById(id, data);
 }

 async updateOne(
  where: FilterQuery<T>,
  data: Partial<unknown>,
 ): Promise<UpdateWriteOpResult> {
  return this.repository.updateOne(where, data);
 }

 async updateMany(where: FilterQuery<T>, data: Partial<unknown>): Promise<any> {
  return this.repository.updateMany(where, data);
 }

 async findByIdAndUpdate(id: any, data: Partial<unknown>): Promise<any> {
  return this.repository.findByIdAndUpdate(id, data);
 }

 async findOneAndUpdate(
  where: FilterQuery<T>,
  data: Partial<unknown>,
  upsert = false,
 ): Promise<any> {
  return this.repository.findOneAndUpdate(where, data, upsert);
 }

 async deleteById(id: string): Promise<boolean> {
  return this.repository.deleteById(id);
 }

 async deleteOne(where: FilterQuery<T>): Promise<boolean> {
  return this.repository.deleteOne(where);
 }

 async count(where: FilterQuery<T>): Promise<any> {
  return this.repository.count(where);
 }

 async aggregate(pipeline: any[]): Promise<any> {
  return this.repository.aggregate(pipeline);
 }
}
