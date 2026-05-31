/* eslint-disable prettier/prettier */
/* eslint-disable prefer-const */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { ActiveUser } from 'src/modules/iam/authentication/decorators/active-user.decorator';
import { ActiveUserData } from 'src/modules/iam/authentication/interfaces/active-user-data.interface';
import { REQUEST_USER_KEY } from 'src/modules/iam/iam.constants';
import { UserService } from 'src/modules/user/user.service';

@Injectable()
export class CheckPermissionGuard implements CanActivate {
 constructor(private readonly userService: UserService) {}
 async canActivate(context: ExecutionContext): Promise<any> {
  const request = context.switchToHttp().getRequest();
  let user = request[REQUEST_USER_KEY];

  let permissions = await this.userService.getUserPermissions(user);
  if (
   permissions.some(
    (permission) =>
     permission.method === request.method &&
     permission.url === request.route.path,
   )
  ) {
   return true; // Continue execution
  } else {
   return false;
  }
 }
}
