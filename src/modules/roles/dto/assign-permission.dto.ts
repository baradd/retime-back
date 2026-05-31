import { IsArray, IsNotEmpty, IsString } from 'class-validator';

export class AssignPermissionDto {
 @IsString()
 @IsNotEmpty()
 roleId: string;

 @IsArray()
 @IsNotEmpty()
 permissionIds: string[];
}
