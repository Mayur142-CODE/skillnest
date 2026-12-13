import { getCurrentSession } from '@/lib/auth';
import { LearnerProgressClient } from './LearnerProgressClient';

export const dynamic = 'force-dynamic';

export default async function LearnerProgressPage() {
  const session = await getCurrentSession();
  return <LearnerProgressClient learnerName={session?.user?.name || 'Learner'} />;
}
