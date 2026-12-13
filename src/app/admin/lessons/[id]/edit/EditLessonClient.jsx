'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LessonForm } from '@/components/LessonForm';
import { PublicationBadge } from '@/components/StatusBadge';
import styles from '@/components/ui.module.css';

export function EditLessonClient({ lessonId }) {
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`/api/admin/lessons/${lessonId}`, { cache: 'no-store' });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(json.error || 'Lesson could not be loaded.');
        }
        if (active) setLesson(json.lesson);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load lesson.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [lessonId]);

  if (loading) {
    return (
      <div className={styles.card}>
        <div className={styles.skeleton} style={{ height: 32, width: 280, marginBottom: 18 }} />
        <div className={styles.skeleton} style={{ height: 360 }} />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className={styles.card}>
        <div className={`${styles.alert} ${styles.alertError}`}>{error || 'Lesson not found.'}</div>
        <Link href="/admin/lessons" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Lessons
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className={styles.pageTitle}>Edit Lesson</h1>
            <PublicationBadge status={lesson.status} />
          </div>
          <p className={styles.pageSubtitle}>
            Editing #{lesson.id}: {lesson.title} ({lesson.completion_count} recorded completion(s))
          </p>
        </div>
        <Link href="/admin/lessons" className={`${styles.btn} ${styles.btnSecondary}`}>
          ← Back to Lessons
        </Link>
      </div>

      <LessonForm mode="edit" initialLesson={lesson} />
    </div>
  );
}
