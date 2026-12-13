import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import { USER_ROLES } from '@/lib/constants';
import { AppShell } from '@/components/AppShell';

export const dynamic = 'force-dynamic';

const LEARNER_NAV_ITEMS = [
  { href: '/learner', label: 'Dashboard' },
  { href: '/learner/catalogue', label: 'Training Catalogue' },
  { href: '/learner/progress', label: 'My Progress' },
];

export default async function LearnerLayout({ children }) {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login');
  }
  if (session.user.role !== USER_ROLES.LEARNER) {
    redirect('/unauthorized');
  }

  return (
    <AppShell
      user={session.user}
      navItems={LEARNER_NAV_ITEMS}
      portalLabel="Learner"
    >
      {children}
    </AppShell>
  );
}
