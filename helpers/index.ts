/* eslint-disable prettier/prettier */
import {getObjectId} from 'mongo-seeding';
import {Types} from 'mongoose';

export const mapToEntities = (names: string[]) => {
    return names.map((name) => {
        const id = getObjectId(name);

        return {
            id,
            name,
        };
    });
};

export const generateObjectId = (id: string) => {
    return new Types.ObjectId(id)
}
