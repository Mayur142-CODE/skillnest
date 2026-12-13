export const APP_NAME = 'SkillNest';
export const APP_TAGLINE = 'Learn. Grow. Achieve.';
export const COMPANY_NAME = 'SkillNest Learning Solutions';
export const ASSESSMENT_ID = 'FS-031';

export const USER_ROLES = Object.freeze({
  ADMIN: 'admin',
  LEARNER: 'learner',
});

export const LESSON_CATEGORIES = Object.freeze([
  'Web Development',
  'Programming Fundamentals',
  'Cybersecurity',
  'Database Management',
  'Professional Skills',
]);

export const LESSON_DIFFICULTIES = Object.freeze([
  'Beginner',
  'Intermediate',
  'Advanced',
]);

export const LESSON_STATUSES = Object.freeze({
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
});

export const VALID_LESSON_STATUSES = Object.freeze([
  LESSON_STATUSES.DRAFT,
  LESSON_STATUSES.PUBLISHED,
]);

export const VALIDATION_LIMITS = Object.freeze({
  TITLE_MIN: 3,
  TITLE_MAX: 120,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 500,
  CONTENT_MIN: 20,
  CONTENT_MAX: 50000,
  DURATION_MIN: 1,
  DURATION_MAX: 600,
});
