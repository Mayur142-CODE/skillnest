import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth';
import { USER_ROLES } from '@/lib/constants';
import { AppShell } from '@/components/AppShell';

export const dynamic = 'force-dynamic';

const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/lessons', label: 'Manage Lessons' },
  { href: '/admin/learners', label: 'Learner Progress' },
];

export default async function AdminLayout({ children }) {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login');
  }
  if (session.user.role !== USER_ROLES.ADMIN) {
    redirect('/unauthorized');
  }

  return (
    <AppShell
      user={session.user}
      navItems={ADMIN_NAV_ITEMS}
      portalLabel="Administrator"
    >
      {children}
    </AppShell>
  );
}
