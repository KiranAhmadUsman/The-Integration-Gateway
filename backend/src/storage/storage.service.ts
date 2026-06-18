import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createHash, randomBytes } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly root: string;
  readonly uploadsDir: string;
  readonly reportsDir: string;
  private readonly encryptionKey: Buffer;

  constructor(config: ConfigService) {
    this.root = resolve(config.getOrThrow<string>('STORAGE_ROOT'));
    this.uploadsDir = join(this.root, 'uploads');
    this.reportsDir = join(this.root, 'reports');
    this.encryptionKey = createHash('sha256').update(config.getOrThrow<string>('STORAGE_ENCRYPTION_SECRET')).digest();
  }

  async onModuleInit() {
    await mkdir(this.uploadsDir, { recursive: true });
    await mkdir(this.reportsDir, { recursive: true });
  }

  async saveUpload(file: Express.Multer.File) {
    const storedName = `${randomBytes(16).toString('hex')}${extname(file.originalname).toLowerCase()}.enc`;
    const path = join(this.uploadsDir, storedName);
    await writeFile(path, this.encrypt(file.buffer));
    return { storedName, path };
  }

  async saveReport(jobId: string, data: Buffer) {
    const storedName = `${jobId}-${randomBytes(8).toString('hex')}.pdf`;
    const path = join(this.reportsDir, storedName);
    await writeFile(path, data);
    return path;
  }

  private encrypt(data: Buffer) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
  }
}
