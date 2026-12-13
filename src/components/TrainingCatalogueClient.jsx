'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { LESSON_CATEGORIES, LESSON_DIFFICULTIES } from '@/lib/constants';
import { CompletionBadge, DifficultyBadge } from './StatusBadge';
import { EmptyState } from './EmptyState';
import styles from './ui.module.css';

export function TrainingCatalogueClient({ showHeading = true }) {
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [completionStatus, setCompletionStatus] = useState('');

  const loadCatalogue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (difficulty) params.set('difficulty', difficulty);
      if (completionStatus) params.set('completionStatus', completionStatus);

      const response = await fetch(`/api/learner/lessons?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to load training catalogue.');
      }
      setLessons(json.lessons || []);
    } catch (err) {
      setError(err.message || 'Unable to load training catalogue.');
    } finally {
      setLoading(false);
    }
  }, [search, category, difficulty, completionStatus]);

  useEffect(() => {
    loadCatalogue();
  }, [loadCatalogue]);

  const hasFilters = Boolean(search.trim() || category || difficulty || completionStatus);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setDifficulty('');
    setCompletionStatus('');
  };

  return (
    <div>
      {showHeading && (
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.pageTitle}>Training Catalogue</h1>
            <p className={styles.pageSubtitle}>
              Explore published lessons, filter by skill area or difficulty, and track your completions.
            </p>
          </div>
          <Link href="/learner/progress" className={`${styles.btn} ${styles.btnSecondary}`}>
            View My Progress
          </Link>
        </div>
      )}

      <section className={styles.card} style={{ marginBottom: 22 }}>
        <div className={styles.filterBar} style={{ marginBottom: 0 }}>
          <div className={styles.fieldGroup}>
            <label htmlFor="catalogue-search" className={styles.label}>
              Search Catalogue
            </label>
            <input
              id="catalogue-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or description..."
              className={styles.input}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="catalogue-category" className={styles.label}>
              Category
            </label>
            <select
              id="catalogue-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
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
            <label htmlFor="catalogue-difficulty" className={styles.label}>
              Difficulty
            </label>
            <select
              id="catalogue-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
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
            <label htmlFor="catalogue-status" className={styles.label}>
              Completion
            </label>
            <select
              id="catalogue-status"
              value={completionStatus}
              onChange={(e) => setCompletionStatus(e.target.value)}
              className={styles.select}
            >
              <option value="">All Lessons</option>
              <option value="incomplete">Incomplete Only</option>
              <option value="completed">Completed Only</option>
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

      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}

      {loading ? (
        <div className={styles.catalogueGrid}>
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className={styles.skeleton} style={{ height: 220 }} />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <EmptyState
          title={
            hasFilters
              ? 'No lessons match your current search or filters'
              : 'No published training lessons available yet'
          }
          description={
            hasFilters
              ? 'Try adjusting your search keywords or reset all filters to view the full catalogue.'
              : 'Administrators have not published any lessons yet. Check back soon for new training modules.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                Clear Filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className={styles.catalogueGrid}>
          {lessons.map((lesson) => (
            <article key={lesson.id} className={styles.lessonCard}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <span className={`${styles.badge} ${styles.badgeIndigo}`}>{lesson.category}</span>
                  <CompletionBadge isCompleted={lesson.is_completed} />
                </div>
                <h2 className={styles.lessonCardTitle}>{lesson.title}</h2>
                <p className={styles.lessonCardDesc}>{lesson.description}</p>
              </div>

              <div>
                <div className={styles.lessonCardMeta}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <DifficultyBadge difficulty={lesson.difficulty} />
                    <span className="tabular-nums">{lesson.duration_minutes} min</span>
                  </div>
                  <Link
                    href={`/learner/lessons/${lesson.id}`}
                    className={`${styles.btn} ${
                      lesson.is_completed ? styles.btnSecondary : styles.btnPrimary
                    } ${styles.btnSm}`}
                  >
                    {lesson.is_completed ? 'View Lesson' : 'Start Learning'}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
