import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { parseIdParam, serverErrorResponse } from '@/lib/api-helpers';
import { getLearnerProgressDetail } from '@/lib/repositories/lessons';

export async function GET(_request, context) {
  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const { id: rawId } = await context.params;
    const { id: learnerId, errorResponse: idError } = parseIdParam(rawId, 'learner ID');
    if (idError) return idError;

    const detail = getLearnerProgressDetail(learnerId);
    if (!detail) {
      return NextResponse.json({ error: 'Learner not found.' }, { status: 404 });
    }

    return NextResponse.json(detail, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/admin/learners/[id]/progress', error);
  }
}
