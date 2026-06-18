import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Job } from '../../jobs/schemas/job.schema';
import { Partner } from '../../partners/schemas/partner.schema';

@Entity({ name: 'attachments' })
@Index('idx_attachments_job', ['jobId'])
@Index('idx_attachments_partner', ['partnerId'])
export class Attachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  jobId: string;

  @ManyToOne(() => Job, (job) => job.attachments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'jobId' })
  job: Job;

  @Column({ type: 'uuid' })
  partnerId: string;

  @ManyToOne(() => Partner, (partner) => partner.attachments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partnerId' })
  partner: Partner;

  @Column()
  originalName: string;

  @Column()
  storedName: string;

  @Column()
  mimeType: string;

  @Column()
  size: number;

  @Column()
  path: string;

  @CreateDateColumn()
  createdAt: Date;
}

export type AttachmentDocument = Attachment;
