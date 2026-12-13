import { NextResponse } from 'next/server';
import { checkCsrf, requireAdminApi } from '@/lib/auth';
import { parseIdParam, serverErrorResponse } from '@/lib/api-helpers';
import { publishLesson } from '@/lib/repositories/lessons';

export async function PATCH(request, context) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const lesson = publishLesson(lessonId);
    if (!lesson) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: 'Lesson published and is now visible in the learner catalogue.',
        lesson,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse('PATCH /api/admin/lessons/[id]/publish', error);
  }
}
