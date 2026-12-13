import { NextResponse } from 'next/server';
import { checkCsrf, requireAdminApi } from '@/lib/auth';
import { parseIdParam, parseJsonBody, serverErrorResponse } from '@/lib/api-helpers';
import {
  deleteLesson,
  getAdminLessonById,
  updateLesson,
} from '@/lib/repositories/lessons';
import { validateLessonInput } from '@/lib/validation';

export async function GET(_request, context) {
  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const lesson = getAdminLessonById(lessonId);
    if (!lesson) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    return NextResponse.json({ lesson }, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/admin/lessons/[id]', error);
  }
}

export async function PATCH(request, context) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const { data: body, errorResponse: bodyError } = await parseJsonBody(request);
    if (bodyError) return bodyError;

    const validation = validateLessonInput(body, { isPartial: true });
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: 'Lesson validation failed. Please review the highlighted fields.',
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    const updated = updateLesson(lessonId, validation.data);
    if (!updated) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: 'Lesson updated successfully.',
        lesson: updated,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse('PATCH /api/admin/lessons/[id]', error);
  }
}

export async function DELETE(request, context) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: lessonId, errorResponse: idError } = parseIdParam(rawId, 'lesson ID');
    if (idError) return idError;

    const deleted = deleteLesson(lessonId);
    if (!deleted) {
      return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
    }

    return NextResponse.json(
      {
        message: `Lesson "${deleted.title}" deleted successfully.`,
        deleted,
      },
      { status: 200 }
    );
  } catch (error) {
    return serverErrorResponse('DELETE /api/admin/lessons/[id]', error);
  }
}
