'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LESSON_CATEGORIES,
  LESSON_DIFFICULTIES,
  VALID_LESSON_STATUSES,
} from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { DifficultyBadge, PublicationBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState';
import { useToast } from '@/components/ToastProvider';
import styles from '@/components/ui.module.css';

export function AdminLessonsClient() {
  const { showToast } = useToast();

  const [lessons, setLessons] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pageSize: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadLessons = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (difficulty) params.set('difficulty', difficulty);
      if (status) params.set('status', status);
      params.set('page', String(page));
      params.set('pageSize', '12');

      const response = await fetch(`/api/admin/lessons?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load lessons.');
      }
      setLessons(json.lessons || []);
      setPagination(json.pagination || { total: 0, page: 1, pageSize: 12, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Unable to load lessons.');
    } finally {
      setLoading(false);
    }
  }, [search, category, difficulty, status, page]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  const hasFilters = Boolean(search.trim() || category || difficulty || status);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDifficulty('');
    setStatus('');
    setPage(1);
  };

  const handleTogglePublish = async (lesson) => {
    if (busyId) return;
    setBusyId(lesson.id);
    const action = lesson.status === 'Published' ? 'unpublish' : 'publish';

    try {
      const response = await fetch(`/api/admin/lessons/${lesson.id}/${action}`, {
        method: 'PATCH',
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || `Failed to ${action} lesson.`);
      }
      showToast(json.message, 'success');
      await loadLessons();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/lessons/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to delete lesson.');
      }
      const removedCount = json.deleted?.removedCompletionCount ?? 0;
      showToast(
        `Deleted "${deleteTarget.title}" (${removedCount} related completion record(s) removed).`,
        'success'
      );
      setDeleteTarget(null);
      await loadLessons();
    } catch (err) {
      showToast(err.message || 'Unable to delete lesson.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Manage Lessons</h1>
          <p className={styles.pageSubtitle}>
            Create, edit, publish, unpublish, or remove training modules in the SkillNest catalogue.
          </p>
        </div>
        <Link href="/admin/lessons/new" className={`${styles.btn} ${styles.btnPrimary}`}>
          + Create Lesson
        </Link>
      </div>

      <section className={styles.card} style={{ marginBottom: 20 }}>
        <div className={styles.filterBar} style={{ marginBottom: 0 }}>
          <div className={styles.fieldGroup}>
            <label htmlFor="admin-lesson-search" className={styles.label}>
              Search Lessons
            </label>
            <input
              id="admin-lesson-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title or description..."
              className={styles.input}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="admin-category-filter" className={styles.label}>
              Category
            </label>
            <select
              id="admin-category-filter"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="">All Categories</option>
              {LESSON_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="admin-difficulty-filter" className={styles.label}>
              Difficulty
            </label>
            <select
              id="admin-difficulty-filter"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="">All Levels</option>
              {LESSON_DIFFICULTIES.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="admin-status-filter" className={styles.label}>
              Status
            </label>
            <select
              id="admin-status-filter"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className={styles.select}
            >
              <option value="">All Statuses</option>
              {VALID_LESSON_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters}
              className={`${styles.btn} ${styles.btnSecondary}`}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className={`${styles.alert} ${styles.alertError}`}>
          {error}
        </div>
      )}

      {loading ? (
        <div className={styles.card}>
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className={styles.skeleton} style={{ height: 52, marginBottom: 12 }} />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No lessons match your filters' : 'No training lessons created yet'}
          description={
            hasFilters
              ? 'Try clearing or adjusting your search keywords, category, difficulty, or status filters.'
              : 'Get started by creating your first draft or published training lesson.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={clearFilters} className={`${styles.btn} ${styles.btnSecondary}`}>
                Clear Filters
              </button>
            ) : (
              <Link href="/admin/lessons/new" className={`${styles.btn} ${styles.btnPrimary}`}>
                + Create Lesson
              </Link>
            )
          }
        />
      ) : (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <h2 className={styles.cardTitle}>Lesson Catalogue ({pagination.total})</h2>
              <p className={styles.cardSubtitle}>
                Unpublishing hides a lesson from learners while preserving historical completion records.
              </p>
            </div>
          </div>

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Completions</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((lesson) => {
                  const isPublished = lesson.status === 'Published';
                  return (
                    <tr key={lesson.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-navy-900)' }}>
                          {lesson.title}
                        </div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--color-slate-500)',
                            maxWidth: 320,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={lesson.description}
                        >
                          {lesson.description}
                        </div>
                      </td>
                      <td>{lesson.category}</td>
                      <td>
                        <DifficultyBadge difficulty={lesson.difficulty} />
                      </td>
                      <td className="tabular-nums">{lesson.duration_minutes} min</td>
                      <td>
                        <PublicationBadge status={lesson.status} />
                      </td>
                      <td className="tabular-nums">{lesson.completion_count}</td>
                      <td className="tabular-nums">{formatDate(lesson.updated_at)}</td>
                      <td>
                        <div className={styles.actionsRow} style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                          <Link
                            href={`/admin/lessons/${lesson.id}/edit`}
                            className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === lesson.id}
                            onClick={() => handleTogglePublish(lesson)}
                            className={`${styles.btn} ${
                              isPublished ? styles.btnSecondary : styles.btnSuccess
                            } ${styles.btnSm}`}
                          >
                            {busyId === lesson.id
                              ? 'Updating...'
                              : isPublished
                              ? 'Unpublish'
                              : 'Publish'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === lesson.id}
                            onClick={() => setDeleteTarget(lesson)}
                            className={`${styles.btn} ${styles.btnDanger} ${styles.btnSm}`}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div
              className={styles.actionsRow}
              style={{ justifyContent: 'space-between', marginTop: 18 }}
            >
              <span style={{ fontSize: '0.85rem', color: 'var(--color-slate-600)' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} lessons)
              </span>
              <div className={styles.actionsRow}>
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lesson Permanently?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}"? Under SkillNest's deletion policy (ON DELETE CASCADE), this will also remove ${deleteTarget.completion_count} associated learner completion record(s). If you want to hide this lesson while keeping historical records, choose Unpublish instead.`
            : ''
        }
        confirmLabel="Delete Lesson"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
