import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { DownloadsModule } from '../downloads/downloads.module';
import { JobsModule } from '../jobs/jobs.module';
import { PartnersModule } from '../partners/partners.module';
import { StorageModule } from '../storage/storage.module';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { JobProcessingWorker } from './job-processing.worker';
import { WebhookDeliveryWorker } from './webhook-delivery.worker';

@Module({
  imports: [JobsModule, PartnersModule, AttachmentsModule, StorageModule, WebhooksModule, DownloadsModule],
  providers: [JobProcessingWorker, WebhookDeliveryWorker],
})
export class WorkersModule {}
