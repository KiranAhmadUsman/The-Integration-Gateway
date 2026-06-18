import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { Repository } from 'typeorm';
import { JobDocument } from '../jobs/schemas/job.schema';
import { PartnerDocument } from '../partners/schemas/partner.schema';
import { DeadLetter } from './schemas/dead-letter.schema';
import { WebhookDelivery } from './schemas/webhook-delivery.schema';

@Injectable()
export class WebhooksService {
  constructor(
    @InjectRepository(WebhookDelivery) private readonly deliveryRepository: Repository<WebhookDelivery>,
    @InjectRepository(DeadLetter) private readonly deadLetterRepository: Repository<DeadLetter>,
    @InjectQueue('webhook-delivery') private readonly webhookQueue: Queue,
  ) {}

  async enqueueDelivery(job: JobDocument, partner: PartnerDocument) {
    const delivery = await this.deliveryRepository.save(this.deliveryRepository.create({
      jobId: job.id,
      partnerId: partner.id,
      url: (job.metadata.callbackUrl as string | undefined) ?? partner.callbackUrl,
      status: 'pending',
      attemptCount: 0,
      nextAttemptAt: new Date(),
    }));
    await this.webhookQueue.add(
      'deliver-webhook',
      { deliveryId: delivery.id },
      { attempts: 5, backoff: { type: 'exponential', delay: 1000 } },
    );
    return delivery;
  }

  async deadLetter(job: JobDocument, partner: PartnerDocument, reason: string, payload: Record<string, unknown>) {
    return this.deadLetterRepository.save(this.deadLetterRepository.create({ jobId: job.id, partnerId: partner.id, reason, payload }));
  }
}
