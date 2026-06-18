import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import axios from 'axios';
import { Job as BullJob } from 'bullmq';
import { Repository } from 'typeorm';
import { signWebhookBody } from '../common/utils/webhook-signature';
import { DownloadsService } from '../downloads/downloads.service';
import { Job } from '../jobs/schemas/job.schema';
import { Partner } from '../partners/schemas/partner.schema';
import { DeadLetter } from '../webhooks/schemas/dead-letter.schema';
import { WebhookDelivery } from '../webhooks/schemas/webhook-delivery.schema';

@Processor('webhook-delivery')
@Injectable()
export class WebhookDeliveryWorker extends WorkerHost {
  private readonly signingSecret: string;

  constructor(
    config: ConfigService,
    private readonly downloadsService: DownloadsService,
    @InjectRepository(WebhookDelivery) private readonly deliveryRepository: Repository<WebhookDelivery>,
    @InjectRepository(Job) private readonly jobRepository: Repository<Job>,
    @InjectRepository(Partner) private readonly partnerRepository: Repository<Partner>,
    @InjectRepository(DeadLetter) private readonly deadLetterRepository: Repository<DeadLetter>,
  ) {
    super();
    this.signingSecret = config.getOrThrow<string>('WEBHOOK_SIGNING_SECRET');
  }

  async process(queueJob: BullJob<{ deliveryId: string }>) {
    const delivery = await this.deliveryRepository.findOne({ where: { id: queueJob.data.deliveryId } });
    if (!delivery || delivery.status === 'delivered') return;
    const job = await this.jobRepository.findOne({ where: { id: delivery.jobId } });
    const partner = await this.partnerRepository.findOne({ where: { id: delivery.partnerId } });
    if (!job || !partner) return;

    delivery.attemptCount += 1;
    delivery.nextAttemptAt = new Date(Date.now() + 1000 * Math.pow(2, delivery.attemptCount));
    await this.deliveryRepository.save(delivery);

    const payload = {
      id: delivery.id,
      event: 'job.finished',
      job: {
        id: job.id,
        externalId: job.externalId,
        status: job.status,
        failureReason: job.failureReason,
        reportDownloadUrl: job.reportPath ? this.downloadsService.createDownloadUrl(job, partner) : null,
      },
      deliveryAttempt: delivery.attemptCount,
    };
    const body = JSON.stringify(payload);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signWebhookBody(this.signingSecret, timestamp, body);

    try {
      await axios.post(delivery.url, payload, {
        timeout: 5000,
        headers: {
          'content-type': 'application/json',
          'x-gateway-timestamp': String(timestamp),
          'x-gateway-signature': signature,
          'x-gateway-delivery-id': delivery.id,
        },
      });
      delivery.status = 'delivered';
      delivery.lastError = undefined;
      await this.deliveryRepository.save(delivery);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Webhook delivery failed';
      delivery.lastError = message;
      if ((queueJob.attemptsMade ?? 0) >= 4) {
        delivery.status = 'failed';
        await this.deadLetterRepository.save(this.deadLetterRepository.create({ jobId: job.id, partnerId: partner.id, reason: message, payload }));
        await this.deliveryRepository.save(delivery);
        return;
      }
      await this.deliveryRepository.save(delivery);
      throw error;
    }
  }
}
