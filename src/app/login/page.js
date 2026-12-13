import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import { USER_ROLES } from '@/lib/constants';
import { LoginClient } from './LoginClient';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(session.user.role === USER_ROLES.ADMIN ? '/admin' : '/learner');
  }

  return <LoginClient />;
}
