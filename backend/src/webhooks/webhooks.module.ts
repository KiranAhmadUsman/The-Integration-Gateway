import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeadLetter } from './schemas/dead-letter.schema';
import { WebhookDelivery } from './schemas/webhook-delivery.schema';
import { WebhooksService } from './webhooks.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'webhook-delivery' }),
    TypeOrmModule.forFeature([WebhookDelivery, DeadLetter]),
  ],
  providers: [WebhooksService],
  exports: [WebhooksService, TypeOrmModule],
})
export class WebhooksModule {}
