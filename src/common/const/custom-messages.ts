export class CustomMessages {
 public static readonly SUCCESS: string = 'Operation successful.';
 public static readonly FAILURE: string = 'Operation failed.';
 public static readonly NOT_FOUND: string = 'Item not found.';
 public static readonly INVALID_INPUT: string = 'Invalid input provided.';
 public static readonly UNAUTHORIZED: string = 'Unauthorized access.';
 public static readonly FORBIDDEN: string = 'Forbidden access.';
 public static readonly SERVER_ERROR: string = 'Internal server error.';
 public static readonly VALUE_PREPARED: string = 'Data is provided';
 public static readonly INVALID_JSON = 'JSON is invalid';
 public static readonly USER_CREATED = 'User is created';
 public static readonly LOGIN_SUCCESSFULLY = 'User logged in ';

 // you can also create a method to format messages with parameters
 public static format(message: string, ...params: any[]): string {
  return message.replace(/{(\d+)}/g, (match, number) => {
   return typeof params[number] != 'undefined' ? params[number] : match;
  });
 }
}
