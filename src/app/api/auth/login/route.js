import { NextResponse } from 'next/server';
import {
  authenticateUser,
  checkCsrf,
  createSession,
  getSessionCookieOptions,
} from '@/lib/auth';
import { parseJsonBody, serverErrorResponse } from '@/lib/api-helpers';
import { validateLoginInput } from '@/lib/validation';

export async function POST(request) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  const { data: body, errorResponse } = await parseJsonBody(request);
  if (errorResponse) return errorResponse;

  const validation = validateLoginInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      {
        error: 'Please correct the highlighted login errors.',
        fieldErrors: validation.errors,
      },
      { status: 400 }
    );
  }

  try {
    const user = authenticateUser(validation.data.email, validation.data.password);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email address or password.' },
        { status: 401 }
      );
    }

    const { token, expiresAt } = createSession(user.id);
    const response = NextResponse.json(
      {
        message: 'Signed in successfully.',
        user,
      },
      { status: 200 }
    );

    const cookieOpts = getSessionCookieOptions(request, expiresAt);
    response.cookies.set(cookieOpts.name, token, {
      httpOnly: cookieOpts.httpOnly,
      sameSite: cookieOpts.sameSite,
      path: cookieOpts.path,
      secure: cookieOpts.secure,
      expires: cookieOpts.expires,
    });

    return response;
  } catch (error) {
    return serverErrorResponse('POST /api/auth/login', error);
  }
}
