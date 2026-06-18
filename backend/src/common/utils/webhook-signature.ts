import { createHmac } from 'crypto';

export function signWebhookBody(secret: string, timestamp: number, rawBody: string) {
  return `v1=${createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')}`;
}
