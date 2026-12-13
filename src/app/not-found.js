import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import styles from '@/components/ui.module.css';

export default function NotFoundPage() {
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
        <span className={`${styles.badge} ${styles.badgeIndigo}`} style={{ marginBottom: '12px' }}>
          404 · Not Found
        </span>
        <h1 className={styles.pageTitle} style={{ fontSize: '1.45rem', marginBottom: '10px' }}>
          Page Not Found
        </h1>
        <p className={styles.pageSubtitle} style={{ marginBottom: '22px' }}>
          The page or lesson you requested does not exist or is no longer available.
        </p>
        <Link href="/" className={`${styles.btn} ${styles.btnPrimary}`}>
          Return to SkillNest
        </Link>
      </div>
    </main>
  );
}
