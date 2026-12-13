'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CompletionBadge, DifficultyBadge } from '@/components/StatusBadge';
import { LessonContentRenderer } from '@/components/LessonContentRenderer';
import { useToast } from '@/components/ToastProvider';
import { formatDate, formatDateTime } from '@/lib/format';
import styles from '@/components/ui.module.css';

export function LessonDetailClient({ lessonId }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadLesson() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/learner/lessons/${lessonId}`, {
          cache: 'no-store',
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(json.error || 'This lesson is unavailable or unpublished.');
        }
        if (active) setLesson(json.lesson);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load lesson.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadLesson();
    return () => {
      active = false;
    };
  }, [lessonId]);

  const handleMarkCompleted = async () => {
    if (!lesson || lesson.is_completed || completing) return;
    setCompleting(true);

    try {
      const response = await fetch(`/api/learner/lessons/${lesson.id}/complete`, {
        method: 'POST',
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.error || 'Failed to record completion.');
      }

      setLesson((prev) => ({
        ...prev,
        is_completed: true,
        completed_at: json.completion?.completed_at || new Date().toISOString(),
      }));
      showToast(json.message || 'Lesson marked as completed!', 'success');
      router.refresh();
    } catch (err) {
      showToast(err.message || 'Could not record completion.', 'error');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeleton} style={{ height: 28, width: 220, marginBottom: 16 }} />
        <div className={styles.skeleton} style={{ height: 42, width: '70%', marginBottom: 18 }} />
        <div className={styles.skeleton} style={{ height: 320 }} />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>
          {error || 'Published lesson not found.'}
        </div>
        <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 880, margin: '0 auto' }}>
      <div className={styles.actionsRow} style={{ justifyContent: 'space-between', marginBottom: 18 }}>
        <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Catalogue
        </Link>
        <Link href="/learner/progress" className={`${styles.btn} ${styles.btnGhost}`}>
          View My Progress
        </Link>
      </div>

      <article className={styles.card} style={{ padding: '28px 30px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <span className={`${styles.badge} ${styles.badgeIndigo}`}>{lesson.category}</span>
          <DifficultyBadge difficulty={lesson.difficulty} />
          <span className={`${styles.badge} ${styles.badgeSlate} tabular-nums`}>
            {lesson.duration_minutes} min
          </span>
          <CompletionBadge isCompleted={lesson.is_completed} />
        </div>

        <h1 className={styles.pageTitle} style={{ fontSize: '1.85rem', marginBottom: 10 }}>
          {lesson.title}
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: '1.02rem', color: 'var(--color-slate-600)', lineHeight: 1.6 }}>
          {lesson.description}
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 16,
            padding: '12px 16px',
            background: 'var(--color-slate-50)',
            border: '1px solid var(--color-slate-200)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.82rem',
            color: 'var(--color-slate-600)',
            marginBottom: 24,
          }}
        >
          <span>Author: <strong>{lesson.author_name}</strong></span>
          <span>Published: <strong>{formatDate(lesson.published_at)}</strong></span>
          {lesson.is_completed && (
            <span style={{ color: 'var(--color-emerald-700)', fontWeight: 600 }}>
              Completed on: {formatDateTime(lesson.completed_at)}
            </span>
          )}
        </div>

        <div
          style={{
            paddingTop: 6,
            paddingBottom: 26,
            borderBottom: '1px solid var(--color-slate-200)',
            marginBottom: 24,
          }}
        >
          <LessonContentRenderer content={lesson.content} />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            {lesson.is_completed ? (
              <div className={`${styles.alert} ${styles.alertSuccess}`} style={{ marginBottom: 0 }}>
                ✓ You completed this lesson on {formatDateTime(lesson.completed_at)}.
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--color-slate-600)' }}>
                Finished reviewing this training module? Record your completion below.
              </p>
            )}
          </div>

          <div className={styles.actionsRow}>
            <Link href="/learner/catalogue" className={`${styles.btn} ${styles.btnSecondary}`}>
              Back to Catalogue
            </Link>
            <button
              type="button"
              onClick={handleMarkCompleted}
              disabled={lesson.is_completed || completing}
              className={`${styles.btn} ${
                lesson.is_completed ? styles.btnSuccess : styles.btnPrimary
              }`}
            >
              {lesson.is_completed
                ? '✓ Completed'
                : completing
                ? 'Recording Completion...'
                : 'Mark as Completed'}
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
