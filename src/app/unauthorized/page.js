import Link from 'next/link';
import { getCurrentSession } from '@/lib/auth';
import { USER_ROLES } from '@/lib/constants';
import { BrandLogo } from '@/components/BrandLogo';
import styles from '@/components/ui.module.css';

export const dynamic = 'force-dynamic';

export default async function UnauthorizedPage() {
  const session = await getCurrentSession();
  const homeHref = !session
    ? '/login'
    : session.user.role === USER_ROLES.ADMIN
    ? '/admin'
    : '/learner';

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div className={styles.card} style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}>
        <div style={{ marginBottom: '20px' }}>
          <BrandLogo />
        </div>
        <span className={`${styles.badge} ${styles.badgeRed}`} style={{ marginBottom: '12px' }}>
          403 · Access Restricted
        </span>
        <h1 className={styles.pageTitle} style={{ fontSize: '1.45rem', marginBottom: '10px' }}>
          Unauthorized Access
        </h1>
        <p className={styles.pageSubtitle} style={{ marginBottom: '22px' }}>
          Your current account does not have permission to view this area. Role-based access rules
          are enforced on both pages and backend API routes.
        </p>
        <div className={styles.actionsRow} style={{ justifyContent: 'center' }}>
          <Link href={homeHref} className={`${styles.btn} ${styles.btnPrimary}`}>
            {session ? 'Go to My Dashboard' : 'Go to Sign In'}
          </Link>
        </div>
      </div>
    </main>
  );
}
