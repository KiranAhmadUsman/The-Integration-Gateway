import { IsNotEmpty, IsObject, IsOptional, IsString, IsUrl } from 'class-validator';

export class CreateJobMetadataDto {
  @IsString()
  @IsNotEmpty()
  externalId: string;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  callbackUrl?: string;

  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown>;
}
