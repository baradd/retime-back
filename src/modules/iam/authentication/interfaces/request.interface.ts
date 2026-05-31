import { ActiveUserData } from './active-user-data.interface';

export interface AuthorizableRequest<
 User extends ActiveUserData = ActiveUserData,
> {
 user?: User;
 currentUser?: User;
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 [key: string]: any;
}

export interface ContextWithAuthorizableRequest<
 User extends ActiveUserData = ActiveUserData,
> {
 req: AuthorizableRequest<User>;
}
