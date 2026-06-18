import { signWebhookBody } from './webhook-signature';

describe('signWebhookBody', () => {
  it('signs the timestamp and exact raw body', () => {
    expect(signWebhookBody('secret', 123, '{"ok":true}')).toBe(
      'v1=12f14ade5e7e737164d9ae20ea4e070056a3045b2c8f42f5f216008eae4684dd',
    );
  });
});
