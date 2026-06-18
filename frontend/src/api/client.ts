import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '',
});

api.interceptors.request.use((config) => {
  const apiKey = localStorage.getItem('gateway_api_key');
  if (apiKey) config.headers['X-API-Key'] = apiKey;
  return config;
});

export type Partner = {
  id: string;
  name: string;
  callbackUrl: string;
  webhookSecret: string;
};

export type GatewayJob = {
  id: string;
  externalId: string;
  metadata: Record<string, unknown>;
  status: string;
  failureReason?: string;
  reportDownloadUrl?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
};
