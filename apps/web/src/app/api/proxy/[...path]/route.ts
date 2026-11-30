import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { getApiUrl } from '@/shared/api/api-url';
import { SESSION_COOKIE } from '@/shared/lib/session';

async function forward(request: NextRequest, params: { path: string[] }) {
  const path = params.path.join('/');
  const query = request.nextUrl.search;
  const targetUrl = `${getApiUrl()}/${path}${query}`;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const method = request.method;
  let body: string | undefined = undefined;

  if (method !== 'GET' && method !== 'HEAD') {
    try {
      body = await request.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const apiResponse = await fetch(targetUrl, {
      method,
      headers,
      body,
      cache: 'no-store',
    });

    const responseText = await apiResponse.text();
    const responseHeaders = new Headers();
    responseHeaders.set(
      'Content-Type',
      apiResponse.headers.get('Content-Type') || 'application/json',
    );

    return new NextResponse(responseText, {
      status: apiResponse.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { message: 'Error comunicando con la API' },
      { status: 502 },
    );
  }
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ path: string[] }> },
) {
  const params = await props.params;
  return forward(request, params);
}

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ path: string[] }> },
) {
  const params = await props.params;
  return forward(request, params);
}

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ path: string[] }> },
) {
  const params = await props.params;
  return forward(request, params);
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ path: string[] }> },
) {
  const params = await props.params;
  return forward(request, params);
}
