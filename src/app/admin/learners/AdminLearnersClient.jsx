'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { DifficultyBadge, PublicationBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function AdminLearnersClient() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadLearners = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/learners', { cache: 'no-store' });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load learner progress.');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Unable to load learner progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLearners();
  }, [loadLearners]);

  const filteredLearners = useMemo(() => {
    if (!data?.learners) return [];
    const term = search.trim().toLowerCase();
    if (!term) return data.learners;
    return data.learners.filter(
      (learner) =>
        learner.name.toLowerCase().includes(term) ||
        learner.email.toLowerCase().includes(term)
    );
  }, [data, search]);

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeleton} style={{ height: 30, width: 260, marginBottom: 16 }} />
        <div className={styles.skeleton} style={{ height: 240 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>
        <button type="button" onClick={loadLearners} className={`${styles.btn} ${styles.btnPrimary}`}>
          Retry
        </button>
      </div>
    );
  }

  const { totalAvailableLessons, learners, lessonStats } = data;
  const totalHistoricalCompletions = learners.reduce(
    (sum, item) => sum + item.totalHistoricalCompletions,
    0
  );

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Learner Progress Monitoring</h1>
          <p className={styles.pageSubtitle}>
            Track progress across {learners.length} learner(s) and {totalAvailableLessons} currently
            published lesson(s).
          </p>
        </div>
        <Link href="/admin" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Dashboard
        </Link>
      </div>

      <section className={styles.card} style={{ marginBottom: 24 }}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Learner Progress Overview</h2>
            <p className={styles.cardSubtitle}>
              Progress percentage = Completed currently published lessons ÷ Total currently published lessons × 100
            </p>
          </div>
          <div style={{ minWidth: 240 }}>
            <label htmlFor="learner-search" className="sr-only">
              Search learners
            </label>
            <input
              id="learner-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter learners by name or email..."
              className={styles.input}
            />
          </div>
        </div>

        {totalHistoricalCompletions === 0 && learners.length > 0 && (
          <div className={`${styles.alert} ${styles.alertInfo}`}>
            No completion records have been recorded yet. Learners appear below with 0% progress until they complete published lessons.
          </div>
        )}

        {learners.length === 0 ? (
          <EmptyState
            title="No learner accounts found"
            description="Run the database seed script to populate synthetic demonstration learners."
          />
        ) : filteredLearners.length === 0 ? (
          <EmptyState
            title="No learners match your search"
            description="Try a different learner name or email keyword."
            action={
              <button
                type="button"
                onClick={() => setSearch('')}
                className={`${styles.btn} ${styles.btnSecondary}`}
              >
                Clear Search
              </button>
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Available</th>
                  <th>Completed</th>
                  <th>Remaining</th>
                  <th style={{ minWidth: 165 }}>Progress</th>
                  <th>Last Completion</th>
                  <th style={{ textAlign: 'right' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredLearners.map((learner) => (
                  <tr key={learner.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                        {learner.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-slate-500)' }}>
                        {learner.email}
                      </div>
                    </td>
                    <td className="tabular-nums">{learner.totalAvailableLessons}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600, color: 'var(--color-emerald-700)' }}>
                      {learner.completedLessons}
                    </td>
                    <td className="tabular-nums">{learner.remainingLessons}</td>
                    <td>
                      <ProgressBar
                        value={learner.progressPercentage}
                        label={`${learner.completedLessons}/${learner.totalAvailableLessons}`}
                      />
                    </td>
                    <td className="tabular-nums" style={{ fontSize: '0.82rem' }}>
                      {formatDateTime(learner.lastCompletionDate)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link
                        href={`/admin/learners/${learner.id}`}
                        className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                      >
                        Inspect Progress
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Lesson-wise Completion Statistics</h2>
            <p className={styles.cardSubtitle}>
              Includes both published lessons and unpublished drafts with preserved historical completions
            </p>
          </div>
        </div>

        {lessonStats.length === 0 ? (
          <EmptyState
            title="No lessons available"
            description="Create and publish lessons to gather completion statistics."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Lesson</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Status</th>
                  <th>Completions</th>
                  <th style={{ minWidth: 150 }}>Completion Rate</th>
                </tr>
              </thead>
              <tbody>
                {lessonStats.map((lesson) => (
                  <tr key={lesson.id}>
                    <td style={{ fontWeight: 600 }}>{lesson.title}</td>
                    <td>{lesson.category}</td>
                    <td>
                      <DifficultyBadge difficulty={lesson.difficulty} />
                    </td>
                    <td>
                      <PublicationBadge status={lesson.status} />
                    </td>
                    <td className="tabular-nums">
                      {lesson.completion_count} / {learners.length}
                    </td>
                    <td>
                      <ProgressBar value={lesson.completion_rate} />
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
