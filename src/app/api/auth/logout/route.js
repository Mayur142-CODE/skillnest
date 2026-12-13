import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  checkCsrf,
  deleteSessionByToken,
  getSessionCookieName,
  getSessionCookieOptions,
} from '@/lib/auth';
import { serverErrorResponse } from '@/lib/api-helpers';

export async function POST(request) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const cookieStore = await cookies();
    const cookieName = getSessionCookieName();
    const token = cookieStore.get(cookieName)?.value;

    if (token) {
      deleteSessionByToken(token);
    }

    const response = NextResponse.json(
      { message: 'Signed out successfully.' },
      { status: 200 }
    );

    const cookieOpts = getSessionCookieOptions(request, new Date(0).toISOString());
    response.cookies.set(cookieName, '', {
      httpOnly: cookieOpts.httpOnly,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      secure: cookieOpts.secure,
      maxAge: 0,
    });

    return response;
  } catch (error) {
    return serverErrorResponse('POST /api/auth/logout', error);
  }
}
