import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import 'dotenv/config';
import { Attachment } from '../attachments/schemas/attachment.schema';
import { Job } from '../jobs/schemas/job.schema';
import { Partner } from '../partners/schemas/partner.schema';
import { DeadLetter } from '../webhooks/schemas/dead-letter.schema';
import { WebhookDelivery } from '../webhooks/schemas/webhook-delivery.schema';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.POSTGRES_HOST,
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      username: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
      entities: [Partner, Job, Attachment, WebhookDelivery, DeadLetter],
      synchronize: process.env.NODE_ENV !== 'production',
      logging: process.env.NODE_ENV === 'development',
      ssl: process.env.POSTGRES_SSL === 'true' ? { rejectUnauthorized: false } : false,
      extra: {
        max: 20,
        connectionTimeoutMillis: 10_000,
      },
    }),
  ],
})
export class DatabaseModule {}
