import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Job as BullJob } from 'bullmq';
import PDFDocument = require('pdfkit');
import { PassThrough } from 'stream';
import { JobsService } from '../jobs/jobs.service';
import { PartnersService } from '../partners/partners.service';
import { StorageService } from '../storage/storage.service';
import { WebhooksService } from '../webhooks/webhooks.service';

@Processor('job-processing')
@Injectable()
export class JobProcessingWorker extends WorkerHost {
  private readonly logger = new Logger(JobProcessingWorker.name);

  constructor(
    private readonly jobsService: JobsService,
    private readonly partnersService: PartnersService,
    private readonly storageService: StorageService,
    private readonly webhooksService: WebhooksService,
  ) {
    super();
  }

  async onModuleInit() {
    const recovered = await this.jobsService.requeueStaleProcessingJobs();
    if (recovered > 0) this.logger.warn(`Requeued ${recovered} stale processing job(s)`);
  }

  async process(job: BullJob<{ jobId: string }>) {
    const record = await this.jobsService.findById(job.data.jobId);
    if (!record) return;
    const partner = await this.partnersService.findById(record.partnerId);
    if (!partner) return;
    this.logger.log(`Processing job ${record.id}`);
    try {
      await this.jobsService.markProcessing(record);
      await sleep(2_000 + Math.floor(Math.random() * 8_000));

      if (record.metadata.forceFailure === true || Math.random() < 0.15) {
        const reason = 'Simulated processing failure';
        const pdf = await this.buildPdf(record, 'failed', reason);
        const reportPath = await this.storageService.saveReport(record.id, pdf);
        await this.jobsService.markFailed(record, reason, reportPath);
        await this.webhooksService.enqueueDelivery(record, partner);
        this.logger.warn(`Job ${record.id} failed by simulation`);
        return;
      }

      const pdf = await this.buildPdf(record, 'completed', 'Submission processed successfully.');
      const reportPath = await this.storageService.saveReport(record.id, pdf);
      await this.jobsService.markCompleted(record, reportPath);
      await this.webhooksService.enqueueDelivery(record, partner);
      this.logger.log(`Completed job ${record.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown processing error';
      this.logger.error(`Job ${record.id} failed: ${message}`, error instanceof Error ? error.stack : undefined);
      let reportPath: string | undefined;
      try {
        const pdf = await this.buildPdf(record, 'failed', message);
        reportPath = await this.storageService.saveReport(record.id, pdf);
      } catch (reportError) {
        this.logger.error(
          `Could not generate failure report for job ${record.id}: ${reportError instanceof Error ? reportError.message : 'Unknown report error'}`,
        );
      }
      await this.jobsService.markFailed(record, message, reportPath);
      await this.webhooksService.enqueueDelivery(record, partner);
      throw error;
    }
  }

  private async buildPdf(record: Awaited<ReturnType<JobsService['findById']>>, status: 'completed' | 'failed', summary: string) {
    if (!record) throw new Error('Missing job');
    const doc = new PDFDocument({ margin: 48 });
    const stream = new PassThrough();
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    const done = new Promise<Buffer>((resolve, reject) => {
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', reject);
    });
    doc.pipe(stream);
    doc.fontSize(20).text('Integration Gateway Report');
    doc.moveDown();
    doc.fontSize(12).text(`Job ID: ${record.id}`);
    doc.text(`External ID: ${record.externalId}`);
    doc.text(`Status: ${status}`);
    doc.text(`Completed At: ${new Date().toISOString()}`);
    doc.text(`Summary: ${summary}`);
    doc.moveDown();
    doc.text('Metadata');
    doc.font('Courier').fontSize(9).text(JSON.stringify(record.metadata, null, 2), { width: 500 });
    doc.end();
    return done;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
