import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Attachment } from '../../attachments/schemas/attachment.schema';
import { Partner } from '../../partners/schemas/partner.schema';
import { DeadLetter } from '../../webhooks/schemas/dead-letter.schema';
import { WebhookDelivery } from '../../webhooks/schemas/webhook-delivery.schema';

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed';

@Entity({ name: 'jobs' })
@Index('idx_jobs_partner_idempotency', ['partnerId', 'idempotencyKey'], { unique: true })
@Index('idx_jobs_partner_external', ['partnerId', 'externalId'])
@Index('idx_jobs_status', ['status'])
@Index('idx_jobs_created_at', ['createdAt'])
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  partnerId: string;

  @ManyToOne(() => Partner, (partner) => partner.jobs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partnerId' })
  partner: Partner;

  @Column()
  externalId: string;

  @Column()
  idempotencyKey: string;

  @Column()
  requestHash: string;

  @Column({ type: 'jsonb' })
  metadata: Record<string, unknown>;

  @Column({ type: 'varchar', default: 'queued' })
  status: JobStatus;

  @Column({ nullable: true })
  failureReason?: string;

  @Column({ nullable: true })
  reportPath?: string;

  @OneToMany(() => Attachment, (attachment) => attachment.job)
  attachments: Attachment[];

  @OneToMany(() => WebhookDelivery, (delivery) => delivery.job)
  webhookDeliveries: WebhookDelivery[];

  @OneToMany(() => DeadLetter, (deadLetter) => deadLetter.job)
  deadLetters: DeadLetter[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  completedAt?: Date;
}

export type JobDocument = Job;
