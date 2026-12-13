'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CompletionBadge, DifficultyBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { TrainingCatalogueClient } from '@/components/TrainingCatalogueClient';
import { formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function LearnerDashboardClient({ learnerName }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/learner/dashboard', { cache: 'no-store' });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load learner dashboard.');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div>
        <div className={styles.skeleton} style={{ height: 120, marginBottom: 24 }} />
        <div className={styles.kpiGrid}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={styles.skeleton} style={{ height: 108 }} />
          ))}
        </div>
        <div className={styles.gridTwo}>
          <div className={styles.skeleton} style={{ height: 240 }} />
          <div className={styles.skeleton} style={{ height: 240 }} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>
        <button type="button" onClick={loadDashboard} className={`${styles.btn} ${styles.btnPrimary}`}>
          Retry
        </button>
      </div>
    );
  }

  const { summary, continueLearning, recentlyCompleted } = data;

  return (
    <div>
      <section
        className={styles.card}
        style={{
          marginBottom: 24,
          background: 'linear-gradient(135deg, #0F172A 0%, #1E1B4B 65%, #312E81 100%)',
          color: '#FFFFFF',
          border: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <div>
            <span
              className={styles.badge}
              style={{
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#E0E7FF',
                marginBottom: 10,
              }}
            >
              SkillNest Learning Hub
            </span>
            <h1 style={{ margin: 0, fontSize: '1.7rem', fontWeight: 700, letterSpacing: '-0.02em' }}>
              Welcome back, {learnerName}
            </h1>
            <p style={{ margin: '6px 0 0', color: '#CBD5E1', fontSize: '0.95rem' }}>
              {summary.totalAvailableLessons === 0
                ? 'No published training lessons are currently available.'
                : summary.remainingLessons === 0
                ? 'Outstanding work! You have completed all currently published training lessons.'
                : `You have completed ${summary.completedLessons} of ${summary.totalAvailableLessons} published lesson(s). Keep building momentum.`}
            </p>
          </div>
          <div style={{ minWidth: 220, flex: '0 1 280px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.85rem',
                fontWeight: 600,
                color: '#E2E8F0',
                marginBottom: 6,
              }}
            >
              <span>Overall Progress</span>
              <span className="tabular-nums">{summary.progressPercentage}%</span>
            </div>
            <ProgressBar value={summary.progressPercentage} />
          </div>
        </div>
      </section>

      <section className={styles.kpiGrid} aria-label="Learning progress summary">
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Available Lessons</span>
          <span className={styles.kpiValue}>{summary.totalAvailableLessons}</span>
          <span className={styles.kpiHint}>Published in catalogue</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Completed Lessons</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-emerald-700)' }}>
            {summary.completedLessons}
          </span>
          <span className={styles.kpiHint}>Verified completions</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Remaining Lessons</span>
          <span className={styles.kpiValue}>{summary.remainingLessons}</span>
          <span className={styles.kpiHint}>Ready to learn</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Progress Percentage</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-indigo-700)' }}>
            {summary.progressPercentage}%
          </span>
          <ProgressBar value={summary.progressPercentage} />
        </div>
      </section>

      <div className={styles.gridTwo}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Continue Learning</h2>
              <p className={styles.cardSubtitle}>Incomplete published lessons waiting for you</p>
            </div>
            <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnGhost} ${styles.btnSm}`}>
              Full Catalogue
            </Link>
          </div>

          {summary.totalAvailableLessons === 0 ? (
            <EmptyState
              title="No published lessons yet"
              description="New training modules will appear here as soon as an administrator publishes them."
            />
          ) : continueLearning.length === 0 ? (
            <EmptyState
              title="All published lessons completed"
              description="Great job! You have finished every published lesson currently in the catalogue."
              action={
                <Link href="/learner/progress" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}>
                  View Completion History
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {continueLearning.map((lesson) => (
                <div
                  key={lesson.id}
                  style={{
                    padding: '13px 14px',
                    border: '1px solid var(--color-slate-200)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                      {lesson.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 5,
                        fontSize: '0.78rem',
                        color: 'var(--color-slate-500)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>{lesson.category}</span>
                      <span>·</span>
                      <DifficultyBadge difficulty={lesson.difficulty} />
                      <span>·</span>
                      <span className="tabular-nums">{lesson.duration_minutes} min</span>
                    </div>
                  </div>
                  <Link
                    href={`/learner/lessons/${lesson.id}`}
                    className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
                  >
                    Start Learning
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Recently Completed</h2>
              <p className={styles.cardSubtitle}>Your latest recorded completions</p>
            </div>
            <Link href="/learner/progress" className={`${styles.btn} ${styles.btnGhost} ${styles.btnSm}`}>
              My Progress
            </Link>
          </div>

          {recentlyCompleted.length === 0 ? (
            <EmptyState
              title="No completed lessons yet"
              description="Open any lesson from the catalogue and click Mark as Completed to record your progress."
              action={
                <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}>
                  Browse Catalogue
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentlyCompleted.map((lesson) => (
                <div
                  key={lesson.id}
                  style={{
                    padding: '13px 14px',
                    border: '1px solid var(--color-slate-200)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <Link
                      href={`/learner/lessons/${lesson.id}`}
                      style={{ fontWeight: 600, color: 'var(--color-navy-900)', display: 'block' }}
                    >
                      {lesson.title}
                    </Link>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)', marginTop: 4 }}>
                      {lesson.category} · Completed {formatDateTime(lesson.completed_at)}
                    </div>
                  </div>
                  <CompletionBadge isCompleted />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section style={{ marginTop: 8 }}>
        <div className={styles.pageHeader} style={{ marginBottom: 14 }}>
          <div>
            <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem' }}>
              Training Catalogue
            </h2>
            <p className={styles.pageSubtitle}>
              Search and filter all currently published SkillNest training lessons.
            </p>
          </div>
          <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}>
            Open Dedicated Catalogue View
          </Link>
        </div>

        <TrainingCatalogueClient showHeading={false} />
      </section>
    </div>
  );
}
