'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLogo } from '@/components/BrandLogo';
import { useToast } from '@/components/ToastProvider';
import { validateLoginInput } from '@/lib/validation';
import uiStyles from '@/components/ui.module.css';
import styles from './login.module.css';

const QUICK_DEMO_ACCOUNTS = [
  {
    label: 'Administrator · Elena Vance',
    email: 'admin@skillnest.example.test',
    password: 'AdminDemo!2026',
  },
  {
    label: 'Learner · Maya Lin (56% progress)',
    email: 'maya.lin@skillnest.example.test',
    password: 'LearnerDemo!2026',
  },
  {
    label: 'Learner · Nora Patel (0% progress)',
    email: 'nora.patel@skillnest.example.test',
    password: 'LearnerDemo!2026',
  },
];

export function LoginClient() {
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setFieldErrors({});
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validateLoginInput({ email, password });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setFormError('Please enter a valid email address and password.');
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error || 'Invalid login credentials.');
        setSubmitting(false);
        return;
      }

      showToast(`Welcome back, ${result.user.name}.`, 'success');
      const target = result.user.role === 'admin' ? '/admin' : '/learner';
      router.push(target);
      router.refresh();
    } catch {
      setFormError('Network error while signing in. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.pageWrap}>
      <section className={styles.brandPanel} aria-label="SkillNest overview">
        <div>
          <BrandLogo light />
          <h1 className={styles.heroTitle}>
            Structured internal training, built for clarity and measurable progress.
          </h1>
          <p className={styles.heroLead}>
            SkillNest Learning Solutions enables administrators to draft, curate, and publish
            training lessons while learners explore the catalogue and record verified completions.
          </p>
          <ul className={styles.featureList}>
            <li className={styles.featureItem}>
              <span className={styles.featureDot}>✓</span>
              <span>Draft-to-publish editorial workflow with instant catalogue availability</span>
            </li>
            <li className={styles.featureItem}>
              <span className={styles.featureDot}>✓</span>
              <span>Role-protected dashboards and persistent SQLite completion tracking</span>
            </li>
            <li className={styles.featureItem}>
              <span className={styles.featureDot}>✓</span>
              <span>Real-time learner progress monitoring across published modules</span>
            </li>
          </ul>
        </div>
        <div className={styles.brandFooter}>
          Assessment ID: FS-031 · Fictional organization & synthetic demonstration records only
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.authCard}>
          <h2 className={styles.authTitle}>Sign in to SkillNest</h2>
          <p className={styles.authSubtitle}>
            Enter your demonstration credentials to open your role portal.
          </p>

          {formError && (
            <div className={`${uiStyles.alert} ${uiStyles.alertError}`} role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className={uiStyles.formGrid} noValidate>
            <div className={uiStyles.fieldGroup}>
              <label htmlFor="login-email" className={uiStyles.label}>
                Email Address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                }}
                placeholder="name@skillnest.example.test"
                className={`${uiStyles.input} ${fieldErrors.email ? uiStyles.inputError : ''}`}
                aria-invalid={Boolean(fieldErrors.email)}
                required
              />
              {fieldErrors.email && <p className={uiStyles.fieldError}>{fieldErrors.email}</p>}
            </div>

            <div className={uiStyles.fieldGroup}>
              <label htmlFor="login-password" className={uiStyles.label}>
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Enter your password"
                className={`${uiStyles.input} ${fieldErrors.password ? uiStyles.inputError : ''}`}
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              {fieldErrors.password && (
                <p className={uiStyles.fieldError}>{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`${uiStyles.btn} ${uiStyles.btnPrimary}`}
              style={{ width: '100%', padding: '11px 16px' }}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className={styles.demoBox}>
            <h3 className={styles.demoTitle}>Synthetic Demo Accounts</h3>
            <p className={styles.demoNote}>
              Reserved <code>.example.test</code> accounts for evaluation. Click Use to autofill.
            </p>
            {QUICK_DEMO_ACCOUNTS.map((acc) => (
              <div key={acc.email} className={styles.demoAccountRow}>
                <div className={styles.demoAccountMeta}>
                  <div className={styles.demoAccountRole}>{acc.label}</div>
                  <div className={styles.demoAccountCreds}>
                    {acc.email} · {acc.password}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fillDemo(acc)}
                  className={`${uiStyles.btn} ${uiStyles.btnSecondary} ${uiStyles.btnSm}`}
                >
                  Use
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
