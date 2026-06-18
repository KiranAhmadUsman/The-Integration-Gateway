import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Attachment } from '../../attachments/schemas/attachment.schema';
import { Job } from '../../jobs/schemas/job.schema';
import { DeadLetter } from '../../webhooks/schemas/dead-letter.schema';
import { WebhookDelivery } from '../../webhooks/schemas/webhook-delivery.schema';

@Entity({ name: 'partners' })
@Index('idx_partners_api_key_hash', ['apiKeyHash'], { unique: true })
export class Partner {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  callbackUrl: string;

  @Column({ select: false })
  apiKeyHash: string;

  @Column()
  webhookSecret: string;

  @OneToMany(() => Job, (job) => job.partner)
  jobs: Job[];

  @OneToMany(() => Attachment, (attachment) => attachment.partner)
  attachments: Attachment[];

  @OneToMany(() => WebhookDelivery, (delivery) => delivery.partner)
  webhookDeliveries: WebhookDelivery[];

  @OneToMany(() => DeadLetter, (deadLetter) => deadLetter.partner)
  deadLetters: DeadLetter[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

export type PartnerDocument = Partner;
