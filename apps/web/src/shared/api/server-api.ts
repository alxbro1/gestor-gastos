import 'server-only';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { SESSION_COOKIE, SESSION_EXPIRED_PATH } from '@/shared/lib/session';
import { getApiUrl } from './api-url';
import { ApiError, createHttpClient } from './http-client';

const NOT_ACCESSIBLE_STATUSES = new Set([403, 404]);

export const publicApi = createHttpClient({ baseUrl: getApiUrl() });

async function sessionHeaders(): Promise<Record<string, string>> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function serverGet<T>(path: string): Promise<T> {
  const client = createHttpClient({ baseUrl: getApiUrl(), headers: await sessionHeaders() });
  try {
    return await client.get<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    throw error;
  }
}

export async function serverGetOrNotFound<T>(path: string): Promise<T> {
  try {
    return await serverGet<T>(path);
  } catch (error) {
    if (error instanceof ApiError && NOT_ACCESSIBLE_STATUSES.has(error.status)) notFound();
    throw error;
  }
}
