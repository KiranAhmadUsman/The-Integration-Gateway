import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { createReadStream, existsSync } from 'fs';
import { ApiError } from '../common/errors/api-error';

type DownloadClaims = {
  jobId: string;
  partnerId: string;
  exp: number;
};

@Injectable()
export class DownloadsService {
  private readonly secret: string;
  private readonly apiBaseUrl: string;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('DOWNLOAD_TOKEN_SECRET');
    this.apiBaseUrl = config.getOrThrow<string>('API_BASE_URL').replace(/\/$/, '');
  }

  createToken(job: { id: unknown }, partner: { id: unknown }, ttlSeconds = 900) {
    const claims: DownloadClaims = {
      jobId: String(job.id),
      partnerId: String(partner.id),
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const signature = this.sign(payload);
    return `${payload}.${signature}`;
  }

  createDownloadUrl(job: { id: unknown }, partner: { id: unknown }) {
    return `${this.apiBaseUrl}/v1/downloads/${this.createToken(job, partner)}`;
  }

  verify(token: string): DownloadClaims {
    const [payload, signature] = token.split('.');
    if (!payload || !signature) throw new ApiError(HttpStatus.UNAUTHORIZED, 'INVALID_DOWNLOAD_TOKEN', 'Download token is invalid.');
    const expected = Buffer.from(this.sign(payload));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'INVALID_DOWNLOAD_TOKEN', 'Download token is invalid.');
    }
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as DownloadClaims;
    if (claims.exp < Math.floor(Date.now() / 1000)) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, 'DOWNLOAD_TOKEN_EXPIRED', 'Download token has expired.');
    }
    return claims;
  }

  openReport(path: string) {
    if (!existsSync(path)) throw new ApiError(HttpStatus.NOT_FOUND, 'REPORT_NOT_FOUND', 'Report file was not found.');
    return createReadStream(path);
  }

  private sign(payload: string) {
    return createHmac('sha256', this.secret).update(payload).digest('base64url');
  }
}
