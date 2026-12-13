import { NextResponse } from 'next/server';
import { requireLearnerApi } from '@/lib/auth';
import { serverErrorResponse } from '@/lib/api-helpers';
import { LESSON_CATEGORIES, LESSON_DIFFICULTIES } from '@/lib/constants';
import { listLearnerPublishedLessons } from '@/lib/repositories/lessons';

const VALID_COMPLETION_FILTERS = ['completed', 'incomplete'];

export async function GET(request) {
  try {
    const { session, errorResponse } = await requireLearnerApi();
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const difficulty = searchParams.get('difficulty') || '';
    const completionStatus = searchParams.get('completionStatus') || '';

    if (category && !LESSON_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: 'Invalid category filter.' }, { status: 400 });
    }
    if (difficulty && !LESSON_DIFFICULTIES.includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty filter.' }, { status: 400 });
    }
    if (completionStatus && !VALID_COMPLETION_FILTERS.includes(completionStatus)) {
      return NextResponse.json({ error: 'Invalid completion status filter.' }, { status: 400 });
    }

    const lessons = listLearnerPublishedLessons(session.user.id, {
      search,
      category,
      difficulty,
      completionStatus,
    });

    return NextResponse.json({ lessons }, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/learner/lessons', error);
  }
}
