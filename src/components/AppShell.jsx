'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogo } from './BrandLogo';
import { useToast } from './ToastProvider';
import styles from './AppShell.module.css';

export function AppShell({ user, navItems, portalLabel, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isActive = (href) => {
    if (href === '/admin' || href === '/learner') {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        throw new Error('Failed to sign out cleanly.');
      }
      showToast('Signed out of SkillNest.', 'info');
      router.push('/login');
      router.refresh();
    } catch {
      showToast('Unable to sign out right now. Please try again.', 'error');
      setLoggingOut(false);
    }
  };

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brandGroup}>
            <Link href={user.role === 'admin' ? '/admin' : '/learner'}>
              <BrandLogo compact light />
            </Link>
            <span className={styles.portalTag}>{portalLabel}</span>
          </div>

          <nav className={styles.desktopNav} aria-label={`${portalLabel} navigation`}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${isActive(item.href) ? styles.navLinkActive : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.userActions}>
            <div className={styles.userChip} title={user.email}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '9999px',
                  background: '#10B981',
                  display: 'inline-block',
                }}
              />
              <span>{user.name}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className={styles.logoutBtn}
            >
              {loggingOut ? 'Signing out...' : 'Logout'}
            </button>
          </div>

          <button
            type="button"
            className={styles.mobileMenuBtn}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        <div className={`${styles.mobileDrawer} ${menuOpen ? styles.mobileDrawerOpen : ''}`}>
          <nav className={styles.mobileNavList} aria-label="Mobile navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`${styles.navLink} ${isActive(item.href) ? styles.navLinkActive : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className={styles.mobileUserFooter}>
            <div style={{ fontSize: '0.85rem', color: '#E2E8F0' }}>
              <div style={{ fontWeight: 600 }}>{user.name}</div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{user.email}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className={styles.logoutBtn}
            >
              {loggingOut ? 'Signing out...' : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>SkillNest Learning Solutions · Training Catalogue Prototype (FS-031)</span>
          <span>Synthetic demonstration environment · SQLite persistent storage</span>
        </div>
      </footer>
    </div>
  );
}
