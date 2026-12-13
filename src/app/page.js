import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import { USER_ROLES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect('/login');
  }

  if (session.user.role === USER_ROLES.ADMIN) {
    redirect('/admin');
  }

  redirect('/learner');
}
