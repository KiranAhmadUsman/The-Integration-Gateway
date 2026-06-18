import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentPartner } from '../common/guards/current-partner.decorator';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { RegisterPartnerDto } from './dto';
import { PartnersService } from './partners.service';
import { PartnerDocument } from './schemas/partner.schema';

@Controller('/v1/partners')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Post('/register')
  register(@Body() dto: RegisterPartnerDto) {
    return this.partnersService.register(dto);
  }

  @Get('/me')
  @UseGuards(ApiKeyGuard)
  me(@CurrentPartner() partner: PartnerDocument) {
    return this.partnersService.toResponse(partner);
  }
}
