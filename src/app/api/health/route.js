import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const row = db.prepare('SELECT 1 AS ok').get();
    if (!row || row.ok !== 1) {
      return NextResponse.json({ status: 'error' }, { status: 500 });
    }
    return NextResponse.json(
      {
        status: 'ok',
        database: 'ready',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[SkillNest Healthcheck Error]:', error);
    return NextResponse.json(
      { status: 'error', error: 'Database unavailable.' },
      { status: 500 }
    );
  }
}
