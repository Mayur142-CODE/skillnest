import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth';
import { serverErrorResponse } from '@/lib/api-helpers';
import { getAdminDashboardData } from '@/lib/repositories/lessons';

export async function GET() {
  try {
    const { errorResponse } = await requireAdminApi();
    if (errorResponse) return errorResponse;

    const data = getAdminDashboardData();
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return serverErrorResponse('GET /api/admin/dashboard', error);
  }
}
