import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UploadedFiles, Headers, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { memoryStorage } from 'multer';
import { ApiError } from '../common/errors/api-error';
import { CurrentPartner } from '../common/guards/current-partner.decorator';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { PartnerDocument } from '../partners/schemas/partner.schema';
import { CreateJobMetadataDto } from './dto/create-job-metadata.dto';
import { JobsService } from './jobs.service';

@Controller('/v1/jobs')
@UseGuards(ApiKeyGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FilesInterceptor('files', 10, { storage: memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 10 } }))
  create(
    @CurrentPartner() partner: PartnerDocument,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body('metadata') metadata: CreateJobMetadataDto | string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    let parsed: unknown;
    try {
      parsed = typeof metadata === 'string' ? JSON.parse(metadata) : metadata;
    } catch {
      throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, 'METADATA_INVALID_JSON', 'metadata must be valid JSON.');
    }
    const dto = plainToInstance(CreateJobMetadataDto, parsed);
    const errors = validateSync(dto, { whitelist: true });
    if (errors.length) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'VALIDATION_FAILED',
        'Metadata validation failed.',
        errors.map((error) => ({ field: error.property, constraints: error.constraints })),
      );
    }
    return this.jobsService.create(partner, idempotencyKey, dto, files);
  }

  @Get()
  list(@CurrentPartner() partner: PartnerDocument) {
    return this.jobsService.listForPartner(partner);
  }

  @Get('/:id')
  get(@CurrentPartner() partner: PartnerDocument, @Param('id') id: string) {
    return this.jobsService.getForPartner(partner, id);
  }

  @Get('/:id/report-token')
  async reportToken(@CurrentPartner() partner: PartnerDocument, @Param('id') id: string) {
    const job = await this.jobsService.getForPartner(partner, id);
    return { tokenUrl: job.reportDownloadUrl };
  }

  @Post('/:id/redeliver-webhook')
  @HttpCode(HttpStatus.ACCEPTED)
  redeliver(@CurrentPartner() partner: PartnerDocument, @Param('id') id: string) {
    return this.jobsService.redeliver(partner, id);
  }
}
