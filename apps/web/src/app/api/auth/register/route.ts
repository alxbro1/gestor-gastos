import { NextResponse, type NextRequest } from 'next/server';
import { getApiUrl } from '@/shared/api/api-url';
import { SESSION_COOKIE, sessionCookieOptions } from '@/shared/lib/session';
import type { AuthResponse } from '@gastos/shared';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const apiUrl = getApiUrl();

    const response = await fetch(`${apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const err = await response.json();
      return NextResponse.json(err, { status: response.status });
    }

    const data: AuthResponse = await response.json();
    const res = NextResponse.json(data);
    res.cookies.set(SESSION_COOKIE, data.accessToken, sessionCookieOptions());
    return res;
  } catch {
    return NextResponse.json(
      { message: 'Error de conexión con el servidor' },
      { status: 500 },
    );
  }
}
