import { NextResponse } from 'next/server';
import { checkCsrf, requireLearnerApi } from '@/lib/auth';
import { parseIdParam, serverErrorResponse } from '@/lib/api-helpers';
import {
  getLearnerDashboardData,
  markLessonCompleted,
} from '@/lib/repositories/lessons';

export async function POST(request, context) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const { session, errorResponse } = await requireLearnerApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const result = markLessonCompleted(session.user.id, lessonId);
    if (!result.found) {
      return NextResponse.json(
        { error: 'Published lesson not found or unavailable.' },
        { status: 404 }
      );
    }

    const dashboard = getLearnerDashboardData(session.user.id);

    return NextResponse.json(
      {
        message: result.alreadyCompleted
          ? 'Lesson was already marked as completed.'
          : 'Lesson marked as completed.',
        alreadyCompleted: result.alreadyCompleted,
        completion: result.completion,
        summary: dashboard.summary,
      },
      { status: result.alreadyCompleted ? 200 : 201 }
    );
  } catch (error) {
    return serverErrorResponse('POST /api/learner/lessons/[id]/complete', error);
  }
}
