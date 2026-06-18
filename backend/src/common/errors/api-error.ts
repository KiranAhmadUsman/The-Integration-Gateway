import { HttpException, HttpStatus } from '@nestjs/common';

export class ApiError extends HttpException {
  constructor(status: HttpStatus, code: string, message: string, details: unknown = undefined) {
    super({ error: { code, message, details } }, status);
  }
}
