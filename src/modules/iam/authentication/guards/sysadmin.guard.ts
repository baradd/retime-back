import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';
import { REQUEST_USER_KEY } from '../../iam.constants';

@Injectable()
export class AuthGuard implements CanActivate {
 canActivate(
  context: ExecutionContext,
 ): boolean | Promise<boolean> | Observable<boolean> {
  const request = context.switchToHttp().getRequest();
  let payload = request[REQUEST_USER_KEY];

  return true;
 }
}
