import { getCurrentSession } from '@/lib/auth';
import { LearnerDashboardClient } from './LearnerDashboardClient';

export const dynamic = 'force-dynamic';

export default async function LearnerDashboardPage() {
  const session = await getCurrentSession();
  return <LearnerDashboardClient learnerName={session?.user?.name || 'Learner'} />;
}
