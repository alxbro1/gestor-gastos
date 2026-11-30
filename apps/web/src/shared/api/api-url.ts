import 'server-only';

const DEFAULT_API_URL = 'http://localhost:3001';

export function getApiUrl(): string {
  return (process.env.API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');
}
