import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StorageService } from '../storage/storage.service';
import { Attachment } from './schemas/attachment.schema';

@Injectable()
export class AttachmentsService {
  constructor(
    @InjectRepository(Attachment) private readonly attachmentRepository: Repository<Attachment>,
    private readonly storageService: StorageService,
  ) {}

  async persist(jobId: string, partnerId: string, files: Express.Multer.File[]) {
    const records = [];
    for (const file of files) {
      const saved = await this.storageService.saveUpload(file);
      records.push(
        await this.attachmentRepository.save(this.attachmentRepository.create({
          jobId,
          partnerId,
          originalName: file.originalname,
          storedName: saved.storedName,
          mimeType: file.mimetype,
          size: file.size,
          path: saved.path,
        })),
      );
    }
    return records;
  }

  async listForJob(jobId: string) {
    return this.attachmentRepository.find({ where: { jobId }, order: { createdAt: 'ASC' } });
  }
}
