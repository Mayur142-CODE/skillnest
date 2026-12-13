import { NextResponse } from 'next/server';
import { requireLearnerApi } from '@/lib/auth';
import { serverErrorResponse } from '@/lib/api-helpers';
import { getLearnerPersonalProgress } from '@/lib/repositories/lessons';

export async function GET() {
  try {
    const { session, errorResponse } = await requireLearnerApi();
    if (errorResponse) return errorResponse;

    const data = getLearnerPersonalProgress(session.user.id);
    return NextResponse.json(
      {
        learner: session.user,
        ...data,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse('GET /api/learner/progress', error);
  }
}
