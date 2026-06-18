import { BullModule } from '@nestjs/bullmq';
import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttachmentsModule } from '../attachments/attachments.module';
import { DownloadsModule } from '../downloads/downloads.module';
import { PartnersModule } from '../partners/partners.module';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { Job } from './schemas/job.schema';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'job-processing' }),
    TypeOrmModule.forFeature([Job]),
    PartnersModule,
    AttachmentsModule,
    DownloadsModule,
    forwardRef(() => WebhooksModule),
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService, TypeOrmModule],
})
export class JobsModule {}
