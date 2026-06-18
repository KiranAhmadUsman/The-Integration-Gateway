import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { newApiKey, sha256 } from '../common/utils/hash';
import { RegisterPartnerDto } from './dto';
import { Partner, PartnerDocument } from './schemas/partner.schema';

@Injectable()
export class PartnersService {
  constructor(@InjectRepository(Partner) private readonly partnerRepository: Repository<Partner>) {}

  async register(dto: RegisterPartnerDto) {
    const apiKey = newApiKey();
    const partner = await this.partnerRepository.save(
      this.partnerRepository.create({
      name: dto.name,
      callbackUrl: dto.callbackUrl,
      apiKeyHash: sha256(apiKey),
      webhookSecret: `whsec_${randomBytes(32).toString('base64url')}`,
      }),
    );
    return { partner: this.toResponse(partner), apiKey };
  }

  async findByApiKey(apiKey: string): Promise<PartnerDocument | null> {
    return this.partnerRepository
      .createQueryBuilder('partner')
      .addSelect('partner.apiKeyHash')
      .where('partner.apiKeyHash = :apiKeyHash', { apiKeyHash: sha256(apiKey) })
      .getOne();
  }

  async findById(id: string): Promise<PartnerDocument | null> {
    return this.partnerRepository.findOne({ where: { id } });
  }

  toResponse(partner: PartnerDocument) {
    return {
      id: partner.id,
      name: partner.name,
      callbackUrl: partner.callbackUrl,
      webhookSecret: partner.webhookSecret,
      createdAt: partner.createdAt,
      updatedAt: partner.updatedAt,
    };
  }
}
