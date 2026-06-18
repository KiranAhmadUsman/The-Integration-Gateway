import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body = exception instanceof HttpException ? exception.getResponse() : null;
    const errorBody =
      typeof body === 'object' && body !== null && 'error' in body
        ? body
        : {
            error: {
              code: status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED',
              message: status === 500 ? 'Unexpected server error' : String((body as { message?: string })?.message ?? body),
              details: typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {},
            },
          };
    response.status(status).json(errorBody);
  }
}
