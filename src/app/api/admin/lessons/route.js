import { NextResponse } from 'next/server';
import { checkCsrf, requireAdminApi } from '@/lib/auth';
import { parseJsonBody, serverErrorResponse } from '@/lib/api-helpers';
import {
  LESSON_CATEGORIES,
  LESSON_DIFFICULTIES,
  VALID_LESSON_STATUSES,
} from '@/lib/constants';
import { createLesson, listAdminLessons } from '@/lib/repositories/lessons';
import { validateLessonInput } from '@/lib/validation';

export async function GET(request) {
  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const difficulty = searchParams.get('difficulty') || '';
    const status = searchParams.get('status') || '';
    const rawPage = searchParams.get('page') || '1';
    const rawPageSize = searchParams.get('pageSize') || '20';

    if (category && !LESSON_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: 'Invalid category filter.' }, { status: 400 });
    }
    if (difficulty && !LESSON_DIFFICULTIES.includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty filter.' }, { status: 400 });
    }
    if (status && !VALID_LESSON_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid status filter.' }, { status: 400 });
    }

    const page = Number.parseInt(rawPage, 10);
    const pageSize = Number.parseInt(rawPageSize, 10);

    const result = listAdminLessons({
      search,
      category,
      difficulty,
      status,
      page: Number.isInteger(page) && page > 0 ? page : 1,
      pageSize: Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 20,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/admin/lessons', error);
  }
}

export async function POST(request) {
  const csrfError = checkCsrf(request);
  if (csrfError) return csrfError;

  try {
    const { session, errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { data: body, errorResponse: bodyError } = await parseJsonBody(request);
    if (bodyError) return bodyError;

    const validation = validateLessonInput(body, { isPartial: false });
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: 'Lesson validation failed. Please review the highlighted fields.',
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    const lesson = createLesson(session.user.id, validation.data);
    return NextResponse.json(
      {
        message:
          lesson.status === 'Published'
            ? 'Lesson created and published successfully.'
            : 'Lesson saved as draft successfully.',
        lesson,
      },
      { status: 201 }
    );
  } catch (error) {
    return serverErrorResponse('POST /api/admin/lessons', error);
  }
}
