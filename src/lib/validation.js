import {
  LESSON_CATEGORIES,
  LESSON_DIFFICULTIES,
  LESSON_STATUSES,
  VALID_LESSON_STATUSES,
  VALIDATION_LIMITS,
} from './constants.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalizes a string input and rejects non-strings.
 */
export function normalizeText(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim();
}

/**
 * Validates and parses a positive integer ID from route params or JSON body.
 * Rejects floats, negative numbers, zero, and trailing non-numeric characters.
 */
export function parsePositiveIntId(rawId) {
  if (typeof rawId === 'number') {
    if (Number.isInteger(rawId) && rawId > 0) {
      return rawId;
    }
    return null;
  }
  if (typeof rawId !== 'string') {
    return null;
  }
  const trimmed = rawId.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

/**
 * Validates email format and normalizes to lowercase.
 */
export function validateEmail(rawEmail) {
  const email = normalizeText(rawEmail).toLowerCase();
  if (!email) {
    return { valid: false, error: 'Email address is required.', value: '' };
  }
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return { valid: false, error: 'Please enter a valid email address.', value: email };
  }
  return { valid: true, error: null, value: email };
}

/**
 * Validates login payload on client and server.
 */
export function validateLoginInput(payload) {
  const errors = {};
  if (!payload || typeof payload !== 'object') {
    return {
      valid: false,
      errors: { form: 'Invalid request payload.' },
      data: null,
    };
  }

  const emailCheck = validateEmail(payload.email);
  if (!emailCheck.valid) {
    errors.email = emailCheck.error;
  }

  const rawPassword = typeof payload.password === 'string' ? payload.password : '';
  if (!rawPassword.trim()) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: {},
    data: {
      email: emailCheck.value,
      password: rawPassword,
    },
  };
}

/**
 * Validates lesson creation or update payload.
 * When `isPartial` is true (PATCH), only provided fields are validated,
 * unless required fields are explicitly passed as invalid.
 */
export function validateLessonInput(payload, { isPartial = false } = {}) {
  const errors = {};
  const data = {};

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: { form: 'Invalid lesson payload.' },
      data: null,
    };
  }

  const has = (key) => Object.prototype.hasOwnProperty.call(payload, key);

  if (!isPartial || has('title')) {
    const title = normalizeText(payload.title);
    if (!title) {
      errors.title = 'Title is required and cannot be blank.';
    } else if (
      title.length < VALIDATION_LIMITS.TITLE_MIN ||
      title.length > VALIDATION_LIMITS.TITLE_MAX
    ) {
      errors.title = `Title must be between ${VALIDATION_LIMITS.TITLE_MIN} and ${VALIDATION_LIMITS.TITLE_MAX} characters.`;
    } else {
      data.title = title;
    }
  }

  if (!isPartial || has('description')) {
    const description = normalizeText(payload.description);
    if (!description) {
      errors.description = 'Short description is required and cannot be blank.';
    } else if (
      description.length < VALIDATION_LIMITS.DESCRIPTION_MIN ||
      description.length > VALIDATION_LIMITS.DESCRIPTION_MAX
    ) {
      errors.description = `Description must be between ${VALIDATION_LIMITS.DESCRIPTION_MIN} and ${VALIDATION_LIMITS.DESCRIPTION_MAX} characters.`;
    } else {
      data.description = description;
    }
  }

  if (!isPartial || has('content')) {
    const content = normalizeText(payload.content);
    if (!content) {
      errors.content = 'Lesson content is required and cannot be blank.';
    } else if (content.length < VALIDATION_LIMITS.CONTENT_MIN) {
      errors.content = `Lesson content must be at least ${VALIDATION_LIMITS.CONTENT_MIN} characters.`;
    } else if (content.length > VALIDATION_LIMITS.CONTENT_MAX) {
      errors.content = `Lesson content must not exceed ${VALIDATION_LIMITS.CONTENT_MAX} characters.`;
    } else {
      data.content = content;
    }
  }

  if (!isPartial || has('category')) {
    const category = normalizeText(payload.category);
    if (!category) {
      errors.category = 'Category is required.';
    } else if (!LESSON_CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${LESSON_CATEGORIES.join(', ')}.`;
    } else {
      data.category = category;
    }
  }

  if (!isPartial || has('difficulty')) {
    const difficulty = normalizeText(payload.difficulty);
    if (!difficulty) {
      errors.difficulty = 'Difficulty level is required.';
    } else if (!LESSON_DIFFICULTIES.includes(difficulty)) {
      errors.difficulty = `Difficulty must be one of: ${LESSON_DIFFICULTIES.join(', ')}.`;
    } else {
      data.difficulty = difficulty;
    }
  }

  if (!isPartial || has('duration_minutes')) {
    const rawDuration = payload.duration_minutes;
    let parsedDuration = NaN;
    if (typeof rawDuration === 'number') {
      parsedDuration = rawDuration;
    } else if (typeof rawDuration === 'string' && rawDuration.trim() !== '') {
      if (/^-?\d+$/.test(rawDuration.trim())) {
        parsedDuration = Number.parseInt(rawDuration.trim(), 10);
      }
    }

    if (
      !Number.isInteger(parsedDuration) ||
      parsedDuration < VALIDATION_LIMITS.DURATION_MIN ||
      parsedDuration > VALIDATION_LIMITS.DURATION_MAX
    ) {
      errors.duration_minutes = `Duration must be a whole number between ${VALIDATION_LIMITS.DURATION_MIN} and ${VALIDATION_LIMITS.DURATION_MAX} minutes.`;
    } else {
      data.duration_minutes = parsedDuration;
    }
  }

  if (has('status') && payload.status !== undefined) {
    const status = normalizeText(payload.status);
    if (!VALID_LESSON_STATUSES.includes(status)) {
      errors.status = `Publication status must be either ${LESSON_STATUSES.DRAFT} or ${LESSON_STATUSES.PUBLISHED}.`;
    } else {
      data.status = status;
    }
  } else if (!isPartial) {
    data.status = LESSON_STATUSES.DRAFT;
  }

  if (isPartial && Object.keys(data).length === 0 && Object.keys(errors).length === 0) {
    errors.form = 'At least one updatable lesson field must be provided.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return { valid: true, errors: {}, data };
}

/**
 * Calculates learner progress percentage safely avoiding division by zero.
 */
export function calculateProgressPercentage(completedCount, totalPublishedCount) {
  if (!totalPublishedCount || totalPublishedCount <= 0) {
    return 0;
  }
  const safeCompleted = Math.max(0, Math.min(completedCount, totalPublishedCount));
  return Math.round((safeCompleted / totalPublishedCount) * 100);
}
