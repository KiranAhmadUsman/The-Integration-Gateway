import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { PartnerDocument } from '../../partners/schemas/partner.schema';

export const CurrentPartner = createParamDecorator((_data: unknown, context: ExecutionContext): PartnerDocument => {
  return context.switchToHttp().getRequest().partner;
});
