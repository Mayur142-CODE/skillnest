'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DifficultyBadge, PublicationBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function LearnerDetailClient({ learnerId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/admin/learners/${learnerId}/progress`, {
          cache: 'no-store',
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(json.error || 'Failed to load learner progress details.');
        }
        if (active) setData(json);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load learner details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [learnerId]);

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeleton} style={{ height: 32, width: 260, marginBottom: 18 }} />
        <div className={styles.skeleton} style={{ height: 220 }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>{error || 'Learner not found.'}</div>
        <Link href="/admin/learners" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Learner Progress
        </Link>
      </div>
    );
  }

  const { learner, summary, completedLessons, pendingLessons } = data;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>{learner.name}</h1>
          <p className={styles.pageSubtitle}>
            {learner.email} · Individual training completion history & remaining modules
          </p>
        </div>
        <Link href="/admin/learners" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Learner Progress
        </Link>
      </div>

      <section className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Available Lessons</span>
          <span className={styles.kpiValue}>{summary.totalAvailableLessons}</span>
          <span className={styles.kpiHint}>Currently published</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Completed Lessons</span>
          <span className={styles.kpiValue} style={{ color: 'var(--color-emerald-700)' }}>
            {summary.completedLessons}
          </span>
          <span className={styles.kpiHint}>
            {summary.totalHistoricalCompletions} total historical record(s)
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Remaining Lessons</span>
          <span className={styles.kpiValue}>{summary.remainingLessons}</span>
          <span className={styles.kpiHint}>Published lessons pending</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Overall Progress</span>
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
              <h2 className={styles.cardTitle}>Completed Lessons ({completedLessons.length})</h2>
              <p className={styles.cardSubtitle}>
                Last completion: {formatDateTime(summary.lastCompletionDate)}
              </p>
            </div>
          </div>

          {completedLessons.length === 0 ? (
            <EmptyState
              title="No completed lessons yet"
              description={`${learner.name} has not marked any training lesson as completed yet.`}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {completedLessons.map((item) => (
                <div
                  key={item.completion_id}
                  style={{
                    padding: '12px 14px',
                    border: '1px solid var(--color-slate-200)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                      {item.title}
                    </span>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <DifficultyBadge difficulty={item.difficulty} />
                      {item.status !== 'Published' && <PublicationBadge status={item.status} />}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)', marginTop: 6 }}>
                    {item.category} · {item.duration_minutes} min · Completed {formatDateTime(item.completed_at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Pending Published Lessons ({pendingLessons.length})</h2>
              <p className={styles.cardSubtitle}>Published modules not yet completed</p>
            </div>
          </div>

          {pendingLessons.length === 0 ? (
            <EmptyState
              title="All published lessons completed"
              description={`${learner.name} has completed every currently published lesson in the catalogue.`}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pendingLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  style={{
                    padding: '12px 14px',
                    border: '1px solid var(--color-slate-200)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                      {lesson.title}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)', marginTop: 4 }}>
                      {lesson.category} · {lesson.duration_minutes} min
                    </div>
                  </div>
                  <DifficultyBadge difficulty={lesson.difficulty} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
