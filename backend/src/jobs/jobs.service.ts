import { InjectQueue } from '@nestjs/bullmq';
import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Queue } from 'bullmq';
import { createHash } from 'crypto';
import { LessThan, Repository } from 'typeorm';
import { AttachmentsService } from '../attachments/attachments.service';
import { ApiError } from '../common/errors/api-error';
import { sha256, stableJson } from '../common/utils/hash';
import { DownloadsService } from '../downloads/downloads.service';
import { PartnerDocument } from '../partners/schemas/partner.schema';
import { WebhooksService } from '../webhooks/webhooks.service';
import { CreateJobMetadataDto } from './dto/create-job-metadata.dto';
import { Job, JobDocument } from './schemas/job.schema';

const acceptedMimeTypes = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);
const maxFileBytes = 25 * 1024 * 1024;
const maxTotalBytes = 100 * 1024 * 1024;

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job) private readonly jobRepository: Repository<Job>,
    @InjectQueue('job-processing') private readonly jobQueue: Queue,
    private readonly attachmentsService: AttachmentsService,
    private readonly downloadsService: DownloadsService,
    private readonly webhooksService: WebhooksService,
  ) {}

  async create(partner: PartnerDocument, idempotencyKey: string | undefined, metadata: CreateJobMetadataDto, files: Express.Multer.File[]) {
    if (!idempotencyKey) throw new ApiError(HttpStatus.BAD_REQUEST, 'MISSING_IDEMPOTENCY_KEY', 'Idempotency-Key header is required.');
    this.validateFiles(files);
    const requestHash = this.requestHash(metadata, files);
    const partnerId = partner.id;
    const existing = await this.jobRepository.findOne({ where: { partnerId, idempotencyKey } });
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new ApiError(HttpStatus.CONFLICT, 'IDEMPOTENCY_CONFLICT', 'This Idempotency-Key was already used with a different payload.');
      }
      return this.toResponse(existing, partner);
    }

    try {
      const job = this.jobRepository.create({
        partnerId,
        externalId: metadata.externalId,
        idempotencyKey,
        requestHash,
        metadata: { ...metadata } as Record<string, unknown>,
        status: 'queued',
      });
      await this.jobRepository.save(job);
      await this.attachmentsService.persist(job.id, partnerId, files);
      await this.jobQueue.add('process-job', { jobId: job.id }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } });
      return this.toResponse(job, partner);
    } catch (error: unknown) {
      if (this.isDuplicateKey(error)) {
        const job = await this.jobRepository.findOne({ where: { partnerId, idempotencyKey } });
        if (job && job.requestHash === requestHash) return this.toResponse(job, partner);
      }
      throw error;
    }
  }

  async getForPartner(partner: PartnerDocument, id: string) {
    const job = await this.jobRepository.findOne({ where: { id, partnerId: partner.id } });
    if (!job) throw new ApiError(HttpStatus.NOT_FOUND, 'JOB_NOT_FOUND', 'No job exists with that id for this partner.');
    return this.toResponse(job, partner, true);
  }

  async listForPartner(partner: PartnerDocument) {
    const jobs = await this.jobRepository.find({ where: { partnerId: partner.id }, order: { createdAt: 'DESC' }, take: 100 });
    return { jobs: jobs.map((job) => this.toResponse(job, partner)) };
  }

  async redeliver(partner: PartnerDocument, id: string) {
    const job = await this.jobRepository.findOne({ where: { id, partnerId: partner.id } });
    if (!job) throw new ApiError(HttpStatus.NOT_FOUND, 'JOB_NOT_FOUND', 'No job exists with that id for this partner.');
    if (!['completed', 'failed'].includes(job.status)) {
      throw new ApiError(HttpStatus.CONFLICT, 'JOB_NOT_FINISHED', 'Only terminal jobs can be redelivered.');
    }
    await this.webhooksService.enqueueDelivery(job, partner);
    return { accepted: true };
  }

  async findById(id: string) {
    return this.jobRepository.findOne({ where: { id } });
  }

  async markProcessing(job: JobDocument) {
    job.status = 'processing';
    await this.jobRepository.save(job);
  }

  async markCompleted(job: JobDocument, reportPath: string) {
    job.status = 'completed';
    job.reportPath = reportPath;
    job.completedAt = new Date();
    await this.jobRepository.save(job);
  }

  async markFailed(job: JobDocument, reason: string, reportPath?: string) {
    job.status = 'failed';
    job.failureReason = reason;
    if (reportPath) job.reportPath = reportPath;
    job.completedAt = new Date();
    await this.jobRepository.save(job);
  }

  async requeueStaleProcessingJobs(staleAfterMs = 30_000) {
    const staleJobs = await this.jobRepository.find({
      where: {
        status: 'processing',
        updatedAt: LessThan(new Date(Date.now() - staleAfterMs)),
      },
      take: 100,
    });
    for (const job of staleJobs) {
      job.status = 'queued';
      await this.jobRepository.save(job);
      await this.jobQueue.add('process-job', { jobId: job.id }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } });
    }
    return staleJobs.length;
  }

  private validateFiles(files: Express.Multer.File[]) {
    if (!files?.length) throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, 'VALIDATION_FAILED', 'At least one attachment is required.', [{ field: 'files', code: 'required' }]);
    let total = 0;
    const details = [];
    for (const file of files) {
      total += file.size;
      if (!acceptedMimeTypes.has(file.mimetype)) details.push({ field: file.originalname, code: 'unsupported_file_type' });
      if (file.size > maxFileBytes) details.push({ field: file.originalname, code: 'file_too_large', limitBytes: maxFileBytes });
    }
    if (total > maxTotalBytes) details.push({ field: 'files', code: 'total_too_large', limitBytes: maxTotalBytes });
    if (details.length) throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, 'VALIDATION_FAILED', 'Attachment validation failed.', details);
  }

  private requestHash(metadata: CreateJobMetadataDto, files: Express.Multer.File[]) {
    const fileHashes = files.map((file) => createHash('sha256').update(file.buffer).digest('hex')).sort();
    return sha256(`${stableJson(metadata)}.${fileHashes.join('.')}`);
  }

  private toResponse(job: JobDocument, partner: PartnerDocument, includeToken = false) {
    return {
      id: job.id,
      jobId: job.id,
      partnerId: job.partnerId,
      externalId: job.externalId,
      metadata: job.metadata,
      status: job.status,
      failureReason: job.failureReason,
      statusUrl: `/v1/jobs/${job.id}`,
      reportTokenUrl: includeToken && job.reportPath ? `/v1/jobs/${job.id}/report-token` : undefined,
      reportDownloadUrl: includeToken && job.reportPath ? this.downloadsService.createDownloadUrl(job, partner) : undefined,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      completedAt: job.completedAt,
    };
  }

  private isDuplicateKey(error: unknown) {
    return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505';
  }
}
