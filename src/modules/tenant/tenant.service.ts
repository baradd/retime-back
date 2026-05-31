import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { BaseService } from 'src/shared/crud/services/base.service';
import { Tenant, TenantDocument } from './schemas/tenant.schema';
import { TenantRepository } from './repositories/tenant.repository';
import { ActiveUserData } from '../iam/authentication/interfaces/active-user-data.interface';
import { Types } from 'mongoose';
import { TenantTypes } from 'src/common/const/enums';
import { CustomHttpCodes } from 'src/common/const/custom-http-codes';
import CustomError from 'src/common/providers/custom-error';

@Injectable()
export class TenantService extends BaseService<TenantDocument> {
 constructor(private readonly tenantRepository: TenantRepository) {
  super(tenantRepository);
 }

 async children(tenantId: string) {
  const childrenTenants = await this.tenantRepository.aggregate([
   {
    $match: {
     _id: new Types.ObjectId(tenantId),
    },
   },
   {
    $facet: {
     level1: [
      {
       $graphLookup: {
        from: 'tenants',

        startWith: '$_id',

        connectFromField: '_id',

        connectToField: 'parentId',

        as: 'children',
       },
      },
     ],
    },
   },
   {
    $addFields: {
     level1: { $first: '$level1' },
    },
   },
  ]);

  return childrenTenants[0].level1;
 }

 async childrenIds(tenantId: string) {
  const childrenTenants = await this.children(tenantId);

  const childrenIds = childrenTenants.children.map((child: TenantDocument) =>
   child._id.toString(),
  );

  return childrenIds;
 }

 async getAncestors(tenantId: string) {
  let ancestors = await this.tenantRepository.aggregate([
   {
    $match: {
     _id: new Types.ObjectId(tenantId), // Ensure this matches the document you're starting from
    },
   },
   {
    $graphLookup: {
     from: 'tenants', // The collection name should match your tenants collection
     startWith: '$parentId', // Start the lookup with the parentId of the current document
     connectFromField: 'parentId', // Connect using the parentId field from the current document in the chain
     connectToField: '_id', // Connect to the _id field in the parent document
     as: 'ancestors', // The array field where the matched ancestors will be stored
    },
   },
   {
    $project: {
     title: 1, // Adjust these fields based on what information you want to include in the output
     ancestors: 1, // This includes the ancestors array in the output
    },
   },
  ]);
  return ancestors[0];
 }

 async getAncestorIds(tenantId: string) {
  let ancestors = await this.getAncestors(tenantId);

  if (!ancestors) {
   throw new CustomError(
    HttpStatus.NOT_FOUND,
    CustomHttpCodes[4044],
    null,
    null,
    4044,
   );
  }
  let ancestorIds = ancestors.ancestors.map((ancestor: TenantDocument) =>
   ancestor._id.toString(),
  );
  return ancestorIds;
 }

 async getParent(tenantId: string) {
  let parent = await this.tenantRepository.aggregate([
   {
    $match: {
     _id: new Types.ObjectId(tenantId), // Ensure this matches the document you're starting from
    },
   },
   {
    $lookup: {
     from: 'tenants', // The collection name should match your tenants collection
     localField: 'parentId', // The field from the input documents
     foreignField: '_id', // The field from the documents of the "from" collection
     as: 'parent', // The array field where the matched parent will be stored
    },
   },
   {
    $unwind: '$parent', // Optional: Convert the 'parent' field from an array to an object
   },
   {
    $project: {
     title: 1, // Adjust these fields based on what information you want to include in the output
     parent: 1, // This includes the parent document in the output
    },
   },
  ]);
  return parent;
 }

 async findHeadQuarterOrBranch(tenantId: string) {
		let tenant: TenantDocument = await this.tenantRepository.findById(tenantId);
		if (
			tenant.type === TenantTypes.BRANCH ||
			tenant.type === TenantTypes.COPARTNER ||
			tenant.type === TenantTypes.HEADQUARTER
		) {
			return tenant;
		} else {
			return this.findHeadQuarterOrBranch(tenant.parentId);
		}
	}
}
