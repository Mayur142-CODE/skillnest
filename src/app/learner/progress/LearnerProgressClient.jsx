'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CompletionBadge, DifficultyBadge, PublicationBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function LearnerProgressClient({ learnerName }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/learner/progress', { cache: 'no-store' });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load learning progress.');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to load learning progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeleton} style={{ height: 32, width: 240, marginBottom: 18 }} />
        <div className={styles.skeleton} style={{ height: 220 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>
        <button type="button" onClick={loadProgress} className={`${styles.btn} ${styles.btnPrimary}`}>
          Retry
        </button>
      </div>
    );
  }

  const { summary, completedHistory, incompleteLessons } = data;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>My Learning Progress</h1>
          <p className={styles.pageSubtitle}>
            Personal completion history and remaining training lessons for {learnerName}.
          </p>
        </div>
        <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnPrimary}`}>
          Browse Catalogue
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
            {summary.totalHistoricalCompletions} total recorded completion(s)
          </span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Remaining Lessons</span>
          <span className={styles.kpiValue}>{summary.remainingLessons}</span>
          <span className={styles.kpiHint}>Incomplete published lessons</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Completion Progress</span>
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
              <h2 className={styles.cardTitle}>Completion History ({completedHistory.length})</h2>
              <p className={styles.cardSubtitle}>
                Last completed: {formatDateTime(summary.lastCompletionDate)}
              </p>
            </div>
          </div>

          {completedHistory.length === 0 ? (
            <EmptyState
              title="No completed lessons yet"
              description="Explore the training catalogue and mark lessons as completed to build your history."
              action={
                <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}>
                  Start Learning
                </Link>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {completedHistory.map((item) => {
                const isPublished = item.status === 'Published';
                return (
                  <div
                    key={item.completion_id}
                    style={{
                      padding: '14px',
                      border: '1px solid var(--color-slate-200)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      {isPublished ? (
                        <Link
                          href={`/learner/lessons/${item.lesson_id}`}
                          style={{ fontWeight: 600, color: 'var(--color-indigo-700)' }}
                        >
                          {item.title}
                        </Link>
                      ) : (
                        <span style={{ fontWeight: 600, color: 'var(--color-slate-600)' }}>
                          {item.title}
                        </span>
                      )}
                      <div style={{ display: 'flex', gap: 6 }}>
                        <CompletionBadge isCompleted />
                        {!isPublished && <PublicationBadge status="Unpublished" />}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-slate-500)', marginTop: 6 }}>
                      {item.category} · {item.difficulty} · {item.duration_minutes} min · Completed{' '}
                      {formatDateTime(item.completed_at)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Remaining Lessons ({incompleteLessons.length})</h2>
              <p className={styles.cardSubtitle}>Continue where you left off</p>
            </div>
          </div>

          {incompleteLessons.length === 0 ? (
            <EmptyState
              title="All published lessons completed"
              description="You have completed every currently published lesson in the SkillNest training catalogue."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {incompleteLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  style={{
                    padding: '14px',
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
      </div>
    </div>
  );
}
