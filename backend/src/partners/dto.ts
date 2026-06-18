import { IsString, IsUrl, MinLength } from 'class-validator';

export class RegisterPartnerDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsUrl({ require_tld: false })
  callbackUrl: string;
}
