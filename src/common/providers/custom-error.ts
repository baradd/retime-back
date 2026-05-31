import { HttpStatus } from '@nestjs/common';

export default class CustomError extends Error {
 statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
 message = 'Internal Server Error';
 errors?: string[];
 path?: string;
 time = new Date();
 customCode: number;
 constructor(
  statusCode: number,
  message: string,
  errors?: string[],
  path?: string,
  customCode?: number,
 ) {
  super();
  this.statusCode = statusCode;
  this.message = message;
  this.errors = errors;
  this.path = path;
  this.customCode = customCode;
 }
}
