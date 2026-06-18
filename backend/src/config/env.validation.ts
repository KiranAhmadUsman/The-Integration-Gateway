const required = [
  'POSTGRES_HOST',
  'POSTGRES_PORT',
  'POSTGRES_USER',
  'POSTGRES_PASSWORD',
  'POSTGRES_DB',
  'REDIS_HOST',
  'REDIS_PORT',
  'API_BASE_URL',
  'DOWNLOAD_TOKEN_SECRET',
  'WEBHOOK_SIGNING_SECRET',
  'STORAGE_ENCRYPTION_SECRET',
  'STORAGE_ROOT',
];

export function envValidation(config: Record<string, unknown>) {
  for (const key of required) {
    if (!config[key]) throw new Error(`Missing environment variable ${key}`);
  }
  return config;
}
