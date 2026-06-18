import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AttachmentsModule } from './attachments/attachments.module';
import { envValidation } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { DownloadsModule } from './downloads/downloads.module';
import { JobsModule } from './jobs/jobs.module';
import { PartnersModule } from './partners/partners.module';
import { StorageModule } from './storage/storage.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { WorkersModule } from './workers/workers.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: envValidation }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.getOrThrow<string>('REDIS_HOST'),
          port: Number(config.getOrThrow<string>('REDIS_PORT')),
        },
      }),
    }),
    DatabaseModule,
    StorageModule,
    PartnersModule,
    AttachmentsModule,
    JobsModule,
    WebhooksModule,
    DownloadsModule,
    WorkersModule,
  ],
})
export class AppModule {}
