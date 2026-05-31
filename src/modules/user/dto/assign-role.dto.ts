import { IsArray, IsNotEmpty, IsString } from 'class-validator';

export class AssignRoleDto {
 @IsString()
 @IsNotEmpty()
 userId: string;

 @IsArray()
 @IsNotEmpty()
 rolesIds: string[];
}
