import { Controller, Get, Header, Param, Res } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Response } from 'express';
import { Repository } from 'typeorm';
import { Job } from '../jobs/schemas/job.schema';
import { DownloadsService } from './downloads.service';

@Controller('/v1')
export class DownloadsController {
  constructor(
    private readonly downloadsService: DownloadsService,
    @InjectRepository(Job) private readonly jobRepository: Repository<Job>,
  ) {}

  @Get('/downloads/:token')
  @Header('Cache-Control', 'private, max-age=0, no-store')
  async download(@Param('token') token: string, @Res() res: Response) {
    const claims = this.downloadsService.verify(token);
    const job = await this.jobRepository.findOne({ where: { id: claims.jobId } });
    if (!job || job.partnerId.toString() !== claims.partnerId || !job.reportPath) {
      res.status(404).json({ error: { code: 'REPORT_NOT_FOUND', message: 'Report is not available.' } });
      return;
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${job.id}-report.pdf"`);
    this.downloadsService.openReport(job.reportPath).pipe(res);
  }
}
