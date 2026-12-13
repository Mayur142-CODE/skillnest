'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { DifficultyBadge, PublicationBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { formatDate, formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function AdminDashboardClient({ adminName }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/dashboard', { cache: 'no-store' });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load administrator dashboard.');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard statistics.');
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
        <div className={styles.pageHeader}>
          <div>
            <div className={styles.skeleton} style={{ width: 260, height: 32, marginBottom: 8 }} />
            <div className={styles.skeleton} style={{ width: 340, height: 18 }} />
          </div>
        </div>
        <div className={styles.kpiGrid}>
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className={styles.skeleton} style={{ height: 112 }} />
          ))}
        </div>
        <div className={styles.gridTwo}>
          <div className={styles.skeleton} style={{ height: 280 }} />
          <div className={styles.skeleton} style={{ height: 280 }} />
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

  const { metrics, recentlyPublishedLessons, recentLearnerActivity, lessonStats } = data;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Administrator Dashboard</h1>
          <p className={styles.pageSubtitle}>
            Signed in as {adminName} · Real-time overview of lessons, publications, and learner completions.
          </p>
        </div>
        <div className={styles.actionsRow}>
          <Link href="/admin/lessons" className={`${styles.btn} ${styles.btnSecondary}`}>
            Manage Lessons
          </Link>
          <Link href="/admin/lessons/new" className={`${styles.btn} ${styles.btnPrimary}`}>
            + Create Lesson
          </Link>
        </div>
      </div>

      <section className={styles.kpiGrid} aria-label="Training metrics summary">
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Lessons</span>
          <span className={styles.kpiValue}>{metrics.totalLessons}</span>
          <span className={styles.kpiHint}>Across all categories</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Published Lessons</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-emerald-700)' }}>
            {metrics.publishedLessons}
          </span>
          <span className={styles.kpiHint}>Live in learner catalogue</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Draft Lessons</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-amber-700)' }}>
            {metrics.draftLessons}
          </span>
          <span className={styles.kpiHint}>Hidden from learners</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Learners</span>
          <span className={styles.kpiValue}>{metrics.totalLearners}</span>
          <span className={styles.kpiHint}>Active learner accounts</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Completions</span>
          <span className={styles.kpiValue}>{metrics.totalCompletions}</span>
          <span className={styles.kpiHint}>Recorded completions</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Overall Completion Rate</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-indigo-700)' }}>
            {metrics.overallCompletionRate}%
          </span>
          <ProgressBar value={metrics.overallCompletionRate} />
        </div>
      </section>

      <div className={styles.gridTwo}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Recently Published Lessons</h2>
              <p className={styles.cardSubtitle}>Latest modules released to learners</p>
            </div>
            <Link href="/admin/lessons?status=Published" className={`${styles.btn} ${styles.btnGhost} ${styles.btnSm}`}>
              View all
            </Link>
          </div>

          {recentlyPublishedLessons.length === 0 ? (
            <EmptyState
              title="No published lessons yet"
              description="Publish a draft lesson so it appears in the learner training catalogue."
              action={
                <Link href="/admin/lessons/new" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}>
                  Create Lesson
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentlyPublishedLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  style={{
                    padding: '12px 14px',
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
                      href={`/admin/lessons/${lesson.id}/edit`}
                      style={{ fontWeight: 600, color: 'var(--color-navy-900)', display: 'block' }}
                    >
                      {lesson.title}
                    </Link>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)', marginTop: 4 }}>
                      {lesson.category} · {lesson.duration_minutes} min · Published {formatDate(lesson.published_at)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <DifficultyBadge difficulty={lesson.difficulty} />
                    <div className="tabular-nums" style={{ fontSize: '0.78rem', color: 'var(--color-slate-600)', marginTop: 4 }}>
                      {lesson.completion_count}/{metrics.totalLearners} ({lesson.completion_rate}%)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Recent Learner Activity</h2>
              <p className={styles.cardSubtitle}>Latest completed lessons recorded in SQLite</p>
            </div>
            <Link href="/admin/learners" className={`${styles.btn} ${styles.btnGhost} ${styles.btnSm}`}>
              All learners
            </Link>
          </div>

          {recentLearnerActivity.length === 0 ? (
            <EmptyState
              title="No learner activity recorded"
              description="Learner completion timestamps will appear here once learners finish published lessons."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentLearnerActivity.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '12px 14px',
                    border: '1px solid var(--color-slate-200)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-navy-900)' }}>
                      <Link href={`/admin/learners/${item.learner_id}`} style={{ color: 'var(--color-indigo-700)' }}>
                        {item.learner_name}
                      </Link>{' '}
                      completed <span style={{ fontWeight: 600 }}>{item.lesson_title}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)', marginTop: 3 }}>
                      {item.lesson_category} · {formatDateTime(item.completed_at)}
                    </div>
                  </div>
                  <PublicationBadge status={item.lesson_status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Lesson-wise Completion Statistics</h2>
            <p className={styles.cardSubtitle}>
              Completion counts and rates computed dynamically against {metrics.totalLearners} learner(s)
            </p>
          </div>
          <Link href="/admin/learners" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}>
            Inspect Learner Progress
          </Link>
        </div>

        {lessonStats.length === 0 ? (
          <EmptyState
            title="No lessons created yet"
            description="Create your first training lesson to track catalogue readiness and completion statistics."
            action={
              <Link href="/admin/lessons/new" className={`${styles.btn} ${styles.btnPrimary}`}>
                + Create Lesson
              </Link>
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Lesson Title</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Status</th>
                  <th>Completions</th>
                  <th style={{ minWidth: 160 }}>Completion Rate</th>
                </tr>
              </thead>
              <tbody>
                {lessonStats.map((stat) => (
                  <tr key={stat.id}>
                    <td style={{ fontWeight: 600 }}>
                      <Link href={`/admin/lessons/${stat.id}/edit`} style={{ color: 'var(--color-indigo-700)' }}>
                        {stat.title}
                      </Link>
                    </td>
                    <td>{stat.category}</td>
                    <td>
                      <DifficultyBadge difficulty={stat.difficulty} />
                    </td>
                    <td>
                      <PublicationBadge status={stat.status} />
                    </td>
                    <td className="tabular-nums">
                      {stat.completion_count} / {metrics.totalLearners}
                    </td>
                    <td>
                      <ProgressBar value={stat.completion_rate} label={`${stat.completion_count} completed`} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
