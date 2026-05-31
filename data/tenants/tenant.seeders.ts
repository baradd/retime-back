/* eslint-disable prettier/prettier */
import {getObjectId, getObjectIds} from 'mongo-seeding';
import {TenantDocument, TenantSchema} from '../../src/modules/tenant/schemas/tenant.schema';
import {ObjectId} from 'mongodb'; // or 'bson'


const tenants: any[] = [
    {
        id: new ObjectId("65bb881a8f3aca2e2d68d5a0"),
        title: "System",
        type: "system",
        parentId: null,
        createdAt: new Date(),
        path: "1",
        creatorId: null
    }
];

export = tenants;
