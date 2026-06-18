import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Job } from '../../jobs/schemas/job.schema';
import { Partner } from '../../partners/schemas/partner.schema';

export type WebhookDeliveryStatus = 'pending' | 'delivered' | 'failed';

@Entity({ name: 'webhook_deliveries' })
@Index('idx_webhook_deliveries_job', ['jobId'])
@Index('idx_webhook_deliveries_status', ['status'])
@Index('idx_webhook_deliveries_next_attempt', ['nextAttemptAt'])
export class WebhookDelivery {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  jobId: string;

  @ManyToOne(() => Job, (job) => job.webhookDeliveries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'jobId' })
  job: Job;

  @Column({ type: 'uuid' })
  partnerId: string;

  @ManyToOne(() => Partner, (partner) => partner.webhookDeliveries, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partnerId' })
  partner: Partner;

  @Column()
  url: string;

  @Column({ type: 'varchar', default: 'pending' })
  status: WebhookDeliveryStatus;

  @Column({ default: 0 })
  attemptCount: number;

  @Column({ nullable: true })
  lastError?: string;

  @Column({ nullable: true })
  nextAttemptAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

export type WebhookDeliveryDocument = WebhookDelivery;
