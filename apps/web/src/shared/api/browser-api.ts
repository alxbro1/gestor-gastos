import { SESSION_EXPIRED_PATH } from '@/shared/lib/session';
import { createHttpClient } from './http-client';

export const PROXY_BASE_PATH = '/api/proxy';

export const browserApi = createHttpClient({
  baseUrl: PROXY_BASE_PATH,
  onUnauthorized: () => window.location.assign(SESSION_EXPIRED_PATH),
});
