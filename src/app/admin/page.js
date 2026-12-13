import { getCurrentSession } from '@/lib/auth';
import { AdminDashboardClient } from './AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await getCurrentSession();
  return <AdminDashboardClient adminName={session?.user?.name || 'Administrator'} />;
}
