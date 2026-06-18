import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ApiError } from '../errors/api-error';
import { HttpStatus } from '@nestjs/common';
import { PartnersService } from '../../partners/partners.service';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly partnersService: PartnersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.header('x-api-key') ?? request.header('authorization')?.replace(/^Bearer\s+/i, '');
    if (!apiKey) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'MISSING_API_KEY', 'Provide X-API-Key or Bearer token authentication.');
    }
    const partner = await this.partnersService.findByApiKey(apiKey);
    if (!partner) throw new ApiError(HttpStatus.UNAUTHORIZED, 'INVALID_API_KEY', 'The API key is invalid.');
    request.partner = partner;
    return true;
  }
}
