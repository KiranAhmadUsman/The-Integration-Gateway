import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Job } from '../../jobs/schemas/job.schema';
import { Partner } from '../../partners/schemas/partner.schema';

@Entity({ name: 'dead_letters' })
@Index('idx_dead_letters_job', ['jobId'])
@Index('idx_dead_letters_created_at', ['createdAt'])
export class DeadLetter {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  jobId: string;

  @ManyToOne(() => Job, (job) => job.deadLetters, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'jobId' })
  job: Job;

  @Column({ type: 'uuid' })
  partnerId: string;

  @ManyToOne(() => Partner, (partner) => partner.deadLetters, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'partnerId' })
  partner: Partner;

  @Column()
  reason: string;

  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @CreateDateColumn()
  createdAt: Date;
}

export type DeadLetterDocument = DeadLetter;
