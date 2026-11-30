export const NETWORK_ERROR_MESSAGE = 'No pudimos conectar con el servidor. Probá de nuevo en unos segundos.';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Revisá los datos ingresados.',
  401: 'Tu sesión expiró. Ingresá de nuevo.',
  403: 'No tenés permiso para hacer esto.',
  404: 'No encontramos lo que buscabas.',
  409: 'Ya existe un registro con esos datos.',
  422: 'No pudimos procesar los datos enviados.',
  429: 'Hiciste muchos intentos. Esperá un momento.',
};
const SERVER_ERROR_MESSAGE = 'El servidor tuvo un problema. Probá de nuevo más tarde.';
const NO_CONTENT_STATUS = 204;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function messageForStatus(status: number): string {
  return STATUS_MESSAGES[status] ?? SERVER_ERROR_MESSAGE;
}

export function extractErrorMessage(body: unknown, status: number): string {
  if (typeof body === 'object' && body !== null && 'message' in body) {
    const { message } = body;
    if (typeof message === 'string' && message.trim()) return message;
    if (Array.isArray(message)) {
      const parts = message.filter((part): part is string => typeof part === 'string' && part.trim() !== '');
      if (parts.length > 0) return parts.join('. ');
    }
  }
  return messageForStatus(status);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  const body = parseJson(await response.text());
  return new ApiError(response.status, extractErrorMessage(body, response.status));
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return NETWORK_ERROR_MESSAGE;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface HttpClientOptions {
  baseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
  onUnauthorized?: () => void;
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body?: unknown): Promise<T>;
  patch<T>(path: string, body?: unknown): Promise<T>;
  delete<T>(path: string): Promise<T>;
}

export function createHttpClient({ baseUrl, headers = {}, fetchImpl, onUnauthorized }: HttpClientOptions): HttpClient {
  async function request<T>(method: HttpMethod, path: string, body?: unknown): Promise<T> {
    const doFetch = fetchImpl ?? fetch;
    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      throw new ApiError(0, NETWORK_ERROR_MESSAGE);
    }

    if (!response.ok) {
      if (response.status === 401) onUnauthorized?.();
      throw await toApiError(response);
    }
    if (response.status === NO_CONTENT_STATUS) return undefined as T;
    const text = await response.text();
    return (text ? parseJson(text) : undefined) as T;
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
  };
}
