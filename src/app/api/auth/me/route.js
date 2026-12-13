import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/auth';
import { serverErrorResponse } from '@/lib/api-helpers';

export async function GET() {
  try {
    const { session, errorResponse } = await requireApiAuth();
    if (errorResponse) return errorResponse;

    return NextResponse.json(
      {
        user: session.user,
        expiresAt: session.expiresAt,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse('GET /api/auth/me', error);
  }
}
