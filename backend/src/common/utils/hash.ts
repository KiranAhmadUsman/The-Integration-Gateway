import { createHash, randomBytes } from 'crypto';

export function sha256(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

export function newApiKey() {
  return `pk_live_${randomBytes(32).toString('base64url')}`;
}

export function stableJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, sortValue(item)]),
    );
  }
  return value;
}
