'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LESSON_CATEGORIES,
  LESSON_DIFFICULTIES,
  LESSON_STATUSES,
  VALIDATION_LIMITS,
} from '@/lib/constants';
import { validateLessonInput } from '@/lib/validation';
import { useToast } from './ToastProvider';
import styles from './ui.module.css';

export function LessonForm({ mode = 'create', initialLesson = null }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [title, setTitle] = useState(initialLesson?.title || '');
  const [description, setDescription] = useState(initialLesson?.description || '');
  const [category, setCategory] = useState(initialLesson?.category || LESSON_CATEGORIES[0]);
  const [difficulty, setDifficulty] = useState(
    initialLesson?.difficulty || LESSON_DIFFICULTIES[0]
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initialLesson?.duration_minutes ? String(initialLesson.duration_minutes) : '25'
  );
  const [status, setStatus] = useState(initialLesson?.status || LESSON_STATUSES.DRAFT);
  const [content, setContent] = useState(initialLesson?.content || '');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (targetStatus) => {
    if (submitting) return;

    const effectiveStatus = targetStatus || status;
    const payload = {
      title,
      description,
      category,
      difficulty,
      duration_minutes: durationMinutes,
      status: effectiveStatus,
      content,
    };

    const validation = validateLessonInput(payload, { isPartial: false });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setFormError('Please fix the highlighted validation errors before saving.');
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);

    try {
      const endpoint =
        mode === 'edit' && initialLesson
          ? `/api/admin/lessons/${initialLesson.id}`
          : '/api/admin/lessons';
      const method = mode === 'edit' ? 'PATCH' : 'POST';

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error || 'Unable to save lesson.');
        setSubmitting(false);
        return;
      }

      showToast(result.message || 'Lesson saved successfully.', 'success');
      router.push('/admin/lessons');
      router.refresh();
    } catch {
      setFormError('Network error while saving lesson. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit(mode === 'edit' ? status : LESSON_STATUSES.DRAFT);
      }}
      noValidate
    >
      {formError && (
        <div className={`${styles.alert} ${styles.alertError}`} role="alert">
          {formError}
        </div>
      )}

      <div className={styles.formGrid}>
        <div className={styles.fieldGroup}>
          <div className={styles.fieldHeader}>
            <label htmlFor="lesson-title" className={styles.label}>
              Lesson Title<span className={styles.requiredMark}>*</span>
            </label>
            <span className={styles.charCount}>
              {title.trim().length}/{VALIDATION_LIMITS.TITLE_MAX}
            </span>
          </div>
          <input
            id="lesson-title"
            name="title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
            }}
            placeholder="e.g., Secure API Design Essentials"
            className={`${styles.input} ${fieldErrors.title ? styles.inputError : ''}`}
            aria-invalid={Boolean(fieldErrors.title)}
            required
          />
          {fieldErrors.title ? (
            <p className={styles.fieldError}>{fieldErrors.title}</p>
          ) : (
            <p className={styles.fieldHint}>
              Required: {VALIDATION_LIMITS.TITLE_MIN}–{VALIDATION_LIMITS.TITLE_MAX} characters.
            </p>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <div className={styles.fieldHeader}>
            <label htmlFor="lesson-description" className={styles.label}>
              Short Description<span className={styles.requiredMark}>*</span>
            </label>
            <span className={styles.charCount}>
              {description.trim().length}/{VALIDATION_LIMITS.DESCRIPTION_MAX}
            </span>
          </div>
          <textarea
            id="lesson-description"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (fieldErrors.description) {
                setFieldErrors((p) => ({ ...p, description: undefined }));
              }
            }}
            placeholder="Summarize what learners will master in this training module..."
            className={`${styles.textarea} ${fieldErrors.description ? styles.inputError : ''}`}
            aria-invalid={Boolean(fieldErrors.description)}
            required
          />
          {fieldErrors.description ? (
            <p className={styles.fieldError}>{fieldErrors.description}</p>
          ) : (
            <p className={styles.fieldHint}>
              Required: {VALIDATION_LIMITS.DESCRIPTION_MIN}–{VALIDATION_LIMITS.DESCRIPTION_MAX} characters.
            </p>
          )}
        </div>

        <div className={styles.formRow}>
          <div className={styles.fieldGroup}>
            <label htmlFor="lesson-category" className={styles.label}>
              Category<span className={styles.requiredMark}>*</span>
            </label>
            <select
              id="lesson-category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${styles.select} ${fieldErrors.category ? styles.inputError : ''}`}
            >
              {LESSON_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && <p className={styles.fieldError}>{fieldErrors.category}</p>}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="lesson-difficulty" className={styles.label}>
              Difficulty Level<span className={styles.requiredMark}>*</span>
            </label>
            <select
              id="lesson-difficulty"
              name="difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className={`${styles.select} ${fieldErrors.difficulty ? styles.inputError : ''}`}
            >
              {LESSON_DIFFICULTIES.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
            {fieldErrors.difficulty && (
              <p className={styles.fieldError}>{fieldErrors.difficulty}</p>
            )}
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="lesson-duration" className={styles.label}>
              Estimated Duration (minutes)<span className={styles.requiredMark}>*</span>
            </label>
            <input
              id="lesson-duration"
              name="duration_minutes"
              type="number"
              min={VALIDATION_LIMITS.DURATION_MIN}
              max={VALIDATION_LIMITS.DURATION_MAX}
              step={1}
              value={durationMinutes}
              onChange={(e) => {
                setDurationMinutes(e.target.value);
                if (fieldErrors.duration_minutes) {
                  setFieldErrors((p) => ({ ...p, duration_minutes: undefined }));
                }
              }}
              className={`${styles.input} ${fieldErrors.duration_minutes ? styles.inputError : ''}`}
              aria-invalid={Boolean(fieldErrors.duration_minutes)}
              required
            />
            {fieldErrors.duration_minutes ? (
              <p className={styles.fieldError}>{fieldErrors.duration_minutes}</p>
            ) : (
              <p className={styles.fieldHint}>Whole number between 1 and 600.</p>
            )}
          </div>
        </div>

        {mode === 'edit' && (
          <div className={styles.fieldGroup} style={{ maxWidth: '280px' }}>
            <label htmlFor="lesson-status" className={styles.label}>
              Publication Status
            </label>
            <select
              id="lesson-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={styles.select}
            >
              <option value={LESSON_STATUSES.DRAFT}>Draft (Hidden from learners)</option>
              <option value={LESSON_STATUSES.PUBLISHED}>Published (Visible to learners)</option>
            </select>
            {fieldErrors.status && <p className={styles.fieldError}>{fieldErrors.status}</p>}
          </div>
        )}

        <div className={styles.fieldGroup}>
          <div className={styles.fieldHeader}>
            <label htmlFor="lesson-content" className={styles.label}>
              Detailed Lesson Content<span className={styles.requiredMark}>*</span>
            </label>
            <span className={styles.charCount}>
              {content.trim().length} chars (min {VALIDATION_LIMITS.CONTENT_MIN})
            </span>
          </div>
          <textarea
            id="lesson-content"
            name="content"
            rows={12}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (fieldErrors.content) setFieldErrors((p) => ({ ...p, content: undefined }));
            }}
            placeholder={`## Lesson Overview\nExplain core concepts clearly...\n\n## Learning Objectives\n- Key takeaway 1\n- Key takeaway 2`}
            className={`${styles.textarea} ${fieldErrors.content ? styles.inputError : ''}`}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', lineHeight: 1.6 }}
            aria-invalid={Boolean(fieldErrors.content)}
            required
          />
          {fieldErrors.content ? (
            <p className={styles.fieldError}>{fieldErrors.content}</p>
          ) : (
            <p className={styles.fieldHint}>
              Supports ## Section headings, - bullet lists, and 1. numbered steps. Minimum 20 characters.
            </p>
          )}
        </div>

        <div
          className={styles.actionsRow}
          style={{
            justifyContent: 'space-between',
            paddingTop: '12px',
            borderTop: '1px solid var(--color-slate-200)',
          }}
        >
          <Link href="/admin/lessons" className={`${styles.btn} ${styles.btnSecondary}`}>
            Cancel
          </Link>

          <div className={styles.actionsRow}>
            {mode === 'create' ? (
              <>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`${styles.btn} ${styles.btnSecondary}`}
                >
                  {submitting ? 'Saving...' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(LESSON_STATUSES.PUBLISHED)}
                  className={`${styles.btn} ${styles.btnPrimary}`}
                >
                  {submitting ? 'Publishing...' : 'Save & Publish'}
                </button>
              </>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className={`${styles.btn} ${styles.btnPrimary}`}
              >
                {submitting ? 'Saving Changes...' : 'Save Lesson Changes'}
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
