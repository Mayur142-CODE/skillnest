import { NextResponse } from 'next/server';
import { requireLearnerApi } from '@/lib/auth';
import { parseIdParam, serverErrorResponse } from '@/lib/api-helpers';
import { getLearnerLessonById } from '@/lib/repositories/lessons';

export async function GET(_request, context) {
  try {
    const { session, errorResponse } = await requireLearnerApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const lesson = getLearnerLessonById(session.user.id, lessonId);
    if (!lesson) {
      return NextResponse.json(
        { error: 'Published lesson not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ lesson }, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/learner/lessons/[id]', error);
  }
}
