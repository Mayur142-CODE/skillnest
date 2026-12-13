import { getDb, runTransaction } from '../db.js';
import { LESSON_STATUSES, USER_ROLES } from '../constants.js';
import { calculateProgressPercentage } from '../validation.js';

/**
 * Escapes LIKE wildcards so user search terms match literally.
 */
function escapeLikeTerm(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

/**
 * Computes administrator dashboard metrics directly from SQLite tables.
 */
export function getAdminDashboardData() {
  const db = getDb();

  const lessonCounts = db
    .prepare(
      `SELECT
         COUNT(*) AS total_lessons,
         COALESCE(SUM(CASE WHEN status = 'Published' THEN 1 ELSE 0 END), 0) AS published_lessons,
         COALESCE(SUM(CASE WHEN status = 'Draft' THEN 1 ELSE 0 END), 0) AS draft_lessons
       FROM lessons`
    )
    .get();

  const learnerCountRow = db
    .prepare(`SELECT COUNT(*) AS total_learners FROM users WHERE role = ?`)
    .get(USER_ROLES.LEARNER);

  const completionCounts = db
    .prepare(
      `SELECT
         COUNT(*) AS total_completions,
         COALESCE(SUM(CASE WHEN l.status = 'Published' THEN 1 ELSE 0 END), 0) AS published_completions
       FROM lesson_completions lc
       JOIN lessons l ON l.id = lc.lesson_id`
    )
    .get();

  const totalLearners = learnerCountRow.total_learners;
  const publishedLessons = lessonCounts.published_lessons;
  const totalPossible = totalLearners * publishedLessons;
  const overallCompletionRate =
    totalPossible > 0
      ? Math.round((completionCounts.published_completions / totalPossible) * 100)
      : 0;

  const recentlyPublishedLessons = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.published_at,
         COUNT(lc.id) AS completion_count
       FROM lessons l
       LEFT JOIN lesson_completions lc ON lc.lesson_id = l.id
       WHERE l.status = 'Published'
       GROUP BY l.id
       ORDER BY l.published_at DESC, l.id DESC
       LIMIT 5`
    )
    .all()
    .map((row) => ({
      ...row,
      completion_rate: calculateProgressPercentage(row.completion_count, totalLearners),
    }));

  const recentLearnerActivity = db
    .prepare(
      `SELECT
         lc.id,
         lc.completed_at,
         u.id AS learner_id,
         u.name AS learner_name,
         u.email AS learner_email,
         l.id AS lesson_id,
         l.title AS lesson_title,
         l.category AS lesson_category,
         l.status AS lesson_status
       FROM lesson_completions lc
       JOIN users u ON u.id = lc.learner_id
       JOIN lessons l ON l.id = lc.lesson_id
       ORDER BY lc.completed_at DESC, lc.id DESC
       LIMIT 8`
    )
    .all();

  const lessonStats = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         l.published_at,
         COUNT(lc.id) AS completion_count
       FROM lessons l
       LEFT JOIN lesson_completions lc ON lc.lesson_id = l.id
       GROUP BY l.id
       ORDER BY
         CASE WHEN l.status = 'Published' THEN 0 ELSE 1 END,
         completion_count DESC,
         l.updated_at DESC,
         l.id DESC`
    )
    .all()
    .map((row) => ({
      ...row,
      completion_rate: calculateProgressPercentage(row.completion_count, totalLearners),
    }));

  return {
    metrics: {
      totalLessons: lessonCounts.total_lessons,
      publishedLessons,
      draftLessons: lessonCounts.draft_lessons,
      totalLearners,
      totalCompletions: completionCounts.total_completions,
      publishedCompletions: completionCounts.published_completions,
      overallCompletionRate,
    },
    recentlyPublishedLessons,
    recentLearnerActivity,
    lessonStats,
  };
}

/**
 * Lists lessons for the administrator management view with search, filters, and pagination.
 */
export function listAdminLessons({
  search = '',
  category = '',
  difficulty = '',
  status = '',
  page = 1,
  pageSize = 20,
} = {}) {
  const db = getDb();
  const conditions = [];
  const params = [];

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const pattern = `%${escapeLikeTerm(trimmedSearch)}%`;
    conditions.push(`(l.title LIKE ? ESCAPE '\\' OR l.description LIKE ? ESCAPE '\\')`);
    params.push(pattern, pattern);
  }

  if (category) {
    conditions.push('l.category = ?');
    params.push(category);
  }

  if (difficulty) {
    conditions.push('l.difficulty = ?');
    params.push(difficulty);
  }

  if (status) {
    conditions.push('l.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? Math.min(pageSize, 100) : 20;
  const offset = (safePage - 1) * safePageSize;

  const totalRow = db
    .prepare(`SELECT COUNT(*) AS total FROM lessons l ${whereClause}`)
    .get(...params);

  const lessons = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.content,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         l.created_by,
         u.name AS created_by_name,
         l.created_at,
         l.updated_at,
         l.published_at,
         COUNT(lc.id) AS completion_count
       FROM lessons l
       JOIN users u ON u.id = l.created_by
       LEFT JOIN lesson_completions lc ON lc.lesson_id = l.id
       ${whereClause}
       GROUP BY l.id
       ORDER BY l.updated_at DESC, l.id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, safePageSize, offset);

  return {
    lessons,
    pagination: {
      total: totalRow.total,
      page: safePage,
      pageSize: safePageSize,
      totalPages: Math.max(1, Math.ceil(totalRow.total / safePageSize)),
    },
  };
}

/**
 * Fetches a single lesson by ID for administrators (both Draft and Published).
 */
export function getAdminLessonById(lessonId) {
  const db = getDb();
  const lesson = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.content,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         l.created_by,
         u.name AS created_by_name,
         l.created_at,
         l.updated_at,
         l.published_at,
         COUNT(lc.id) AS completion_count
       FROM lessons l
       JOIN users u ON u.id = l.created_by
       LEFT JOIN lesson_completions lc ON lc.lesson_id = l.id
       WHERE l.id = ?
       GROUP BY l.id`
    )
    .get(lessonId);

  return lesson || null;
}

/**
 * Creates a new lesson (Draft by default unless Published is requested).
 */
export function createLesson(adminId, input) {
  const db = getDb();
  const now = new Date().toISOString();
  const status = input.status || LESSON_STATUSES.DRAFT;
  const publishedAt = status === LESSON_STATUSES.PUBLISHED ? now : null;

  const result = db
    .prepare(
      `INSERT INTO lessons (
         title,
         description,
         content,
         category,
         difficulty,
         duration_minutes,
         status,
         created_by,
         created_at,
         updated_at,
         published_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.title,
      input.description,
      input.content,
      input.category,
      input.difficulty,
      input.duration_minutes,
      status,
      adminId,
      now,
      now,
      publishedAt
    );

  return getAdminLessonById(Number(result.lastInsertRowid));
}

/**
 * Updates an existing lesson's fields cleanly inside a transaction.
 */
export function updateLesson(lessonId, updates) {
  const db = getDb();

  return runTransaction(db, () => {
    const existing = db.prepare('SELECT * FROM lessons WHERE id = ?').get(lessonId);
    if (!existing) {
      return null;
    }

    const now = new Date().toISOString();
    const nextStatus = updates.status !== undefined ? updates.status : existing.status;

    let nextPublishedAt = existing.published_at;
    if (updates.status === LESSON_STATUSES.PUBLISHED && existing.status !== LESSON_STATUSES.PUBLISHED) {
      nextPublishedAt = now;
    } else if (updates.status === LESSON_STATUSES.DRAFT && existing.status !== LESSON_STATUSES.DRAFT) {
      nextPublishedAt = null;
    }

    db.prepare(
      `UPDATE lessons
       SET
         title = ?,
         description = ?,
         content = ?,
         category = ?,
         difficulty = ?,
         duration_minutes = ?,
         status = ?,
         updated_at = ?,
         published_at = ?
       WHERE id = ?`
    ).run(
      updates.title ?? existing.title,
      updates.description ?? existing.description,
      updates.content ?? existing.content,
      updates.category ?? existing.category,
      updates.difficulty ?? existing.difficulty,
      updates.duration_minutes ?? existing.duration_minutes,
      nextStatus,
      now,
      nextPublishedAt,
      lessonId
    );

    return getAdminLessonById(lessonId);
  });
}

/**
 * Publishes a lesson immediately, making it visible to learners.
 */
export function publishLesson(lessonId) {
  const db = getDb();
  return runTransaction(db, () => {
    const existing = db.prepare('SELECT id, status FROM lessons WHERE id = ?').get(lessonId);
    if (!existing) {
      return null;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE lessons
       SET status = 'Published',
           published_at = COALESCE(published_at, ?),
           updated_at = ?
       WHERE id = ?`
    ).run(now, now, lessonId);
    return getAdminLessonById(lessonId);
  });
}

/**
 * Unpublishes a lesson, hiding it from learners while preserving historical completion records.
 */
export function unpublishLesson(lessonId) {
  const db = getDb();
  return runTransaction(db, () => {
    const existing = db.prepare('SELECT id FROM lessons WHERE id = ?').get(lessonId);
    if (!existing) {
      return null;
    }
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE lessons
       SET status = 'Draft',
           published_at = NULL,
           updated_at = ?
       WHERE id = ?`
    ).run(now, lessonId);
    return getAdminLessonById(lessonId);
  });
}

/**
 * Deletes a lesson and cascades deletion to its lesson_completions rows inside a transaction.
 */
export function deleteLesson(lessonId) {
  const db = getDb();
  return runTransaction(db, () => {
    const existing = db.prepare('SELECT id, title FROM lessons WHERE id = ?').get(lessonId);
    if (!existing) {
      return null;
    }

    const completionCountRow = db
      .prepare('SELECT COUNT(*) AS count FROM lesson_completions WHERE lesson_id = ?')
      .get(lessonId);

    db.prepare('DELETE FROM lessons WHERE id = ?').run(lessonId);

    return {
      id: existing.id,
      title: existing.title,
      removedCompletionCount: completionCountRow.count,
    };
  });
}

/**
 * Returns all learners with dynamic progress calculations and lesson-wise statistics.
 */
export function listLearnersWithProgress() {
  const db = getDb();
  const publishedRow = db
    .prepare(`SELECT COUNT(*) AS total_published FROM lessons WHERE status = 'Published'`)
    .get();
  const totalAvailableLessons = publishedRow.total_published;

  const learners = db
    .prepare(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.created_at,
         COALESCE(SUM(CASE WHEN l.status = 'Published' THEN 1 ELSE 0 END), 0) AS completed_published,
         COUNT(lc.id) AS total_historical_completions,
         MAX(lc.completed_at) AS last_completion_date
       FROM users u
       LEFT JOIN lesson_completions lc ON lc.learner_id = u.id
       LEFT JOIN lessons l ON l.id = lc.lesson_id
       WHERE u.role = ?
       GROUP BY u.id
       ORDER BY completed_published DESC, u.name ASC`
    )
    .all(USER_ROLES.LEARNER)
    .map((row) => {
      const completedLessons = row.completed_published;
      const remainingLessons = Math.max(0, totalAvailableLessons - completedLessons);
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        createdAt: row.created_at,
        totalAvailableLessons,
        completedLessons,
        remainingLessons,
        progressPercentage: calculateProgressPercentage(completedLessons, totalAvailableLessons),
        totalHistoricalCompletions: row.total_historical_completions,
        lastCompletionDate: row.last_completion_date || null,
      };
    });

  const totalLearners = learners.length;
  const lessonStats = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         COUNT(lc.id) AS completion_count
       FROM lessons l
       LEFT JOIN lesson_completions lc ON lc.lesson_id = l.id
       GROUP BY l.id
       ORDER BY
         CASE WHEN l.status = 'Published' THEN 0 ELSE 1 END,
         completion_count DESC,
         l.title ASC`
    )
    .all()
    .map((row) => ({
      ...row,
      completion_rate: calculateProgressPercentage(row.completion_count, totalLearners),
    }));

  return {
    totalAvailableLessons,
    learners,
    lessonStats,
  };
}

/**
 * Returns individual learner progress details for the administrator view.
 */
export function getLearnerProgressDetail(learnerId) {
  const db = getDb();
  const learner = db
    .prepare(
      `SELECT id, name, email, role, created_at
       FROM users
       WHERE id = ? AND role = ?`
    )
    .get(learnerId, USER_ROLES.LEARNER);

  if (!learner) {
    return null;
  }

  const publishedRow = db
    .prepare(`SELECT COUNT(*) AS total_published FROM lessons WHERE status = 'Published'`)
    .get();
  const totalAvailableLessons = publishedRow.total_published;

  const completions = db
    .prepare(
      `SELECT
         lc.id AS completion_id,
         lc.completed_at,
         l.id AS lesson_id,
         l.title,
         l.description,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status
       FROM lesson_completions lc
       JOIN lessons l ON l.id = lc.lesson_id
       WHERE lc.learner_id = ?
       ORDER BY lc.completed_at DESC, lc.id DESC`
    )
    .all(learnerId);

  const completedPublished = completions.filter(
    (item) => item.status === LESSON_STATUSES.PUBLISHED
  ).length;
  const remainingLessons = Math.max(0, totalAvailableLessons - completedPublished);
  const progressPercentage = calculateProgressPercentage(
    completedPublished,
    totalAvailableLessons
  );
  const lastCompletionDate = completions.length > 0 ? completions[0].completed_at : null;

  const pendingLessons = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.published_at
       FROM lessons l
       WHERE l.status = 'Published'
         AND NOT EXISTS (
           SELECT 1
           FROM lesson_completions lc
           WHERE lc.lesson_id = l.id AND lc.learner_id = ?
         )
       ORDER BY l.published_at DESC, l.id DESC`
    )
    .all(learnerId);

  return {
    learner: {
      id: learner.id,
      name: learner.name,
      email: learner.email,
      createdAt: learner.created_at,
    },
    summary: {
      totalAvailableLessons,
      completedLessons: completedPublished,
      remainingLessons,
      progressPercentage,
      totalHistoricalCompletions: completions.length,
      lastCompletionDate,
    },
    completedLessons: completions,
    pendingLessons,
  };
}

/**
 * Lists strictly Published lessons for a learner with completion status and filters.
 */
export function listLearnerPublishedLessons(
  learnerId,
  { search = '', category = '', difficulty = '', completionStatus = '' } = {}
) {
  const db = getDb();
  const conditions = [`l.status = 'Published'`];
  const params = [learnerId];

  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  if (trimmedSearch) {
    const pattern = `%${escapeLikeTerm(trimmedSearch)}%`;
    conditions.push(`(l.title LIKE ? ESCAPE '\\' OR l.description LIKE ? ESCAPE '\\')`);
    params.push(pattern, pattern);
  }

  if (category) {
    conditions.push('l.category = ?');
    params.push(category);
  }

  if (difficulty) {
    conditions.push('l.difficulty = ?');
    params.push(difficulty);
  }

  if (completionStatus === 'completed') {
    conditions.push('lc.id IS NOT NULL');
  } else if (completionStatus === 'incomplete') {
    conditions.push('lc.id IS NULL');
  }

  const rows = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         l.published_at,
         CASE WHEN lc.id IS NOT NULL THEN 1 ELSE 0 END AS is_completed,
         lc.completed_at
       FROM lessons l
       LEFT JOIN lesson_completions lc
         ON lc.lesson_id = l.id AND lc.learner_id = ?
       WHERE ${conditions.join(' AND ')}
       ORDER BY l.published_at DESC, l.id DESC`
    )
    .all(...params);

  return rows.map((row) => ({
    ...row,
    is_completed: Boolean(row.is_completed),
    completed_at: row.completed_at || null,
  }));
}

/**
 * Fetches learner dashboard summary, continue learning queue, recent completions, and catalogue.
 */
export function getLearnerDashboardData(learnerId) {
  const catalogue = listLearnerPublishedLessons(learnerId);
  const totalAvailableLessons = catalogue.length;
  const completedPublished = catalogue.filter((l) => l.is_completed);
  const incompletePublished = catalogue.filter((l) => !l.is_completed);

  const completedCount = completedPublished.length;
  const remainingCount = incompletePublished.length;
  const progressPercentage = calculateProgressPercentage(
    completedCount,
    totalAvailableLessons
  );

  const recentlyCompleted = [...completedPublished]
    .sort((a, b) => Date.parse(b.completed_at) - Date.parse(a.completed_at))
    .slice(0, 4);

  const continueLearning = incompletePublished.slice(0, 4);

  return {
    summary: {
      totalAvailableLessons,
      completedLessons: completedCount,
      remainingLessons: remainingCount,
      progressPercentage,
    },
    continueLearning,
    recentlyCompleted,
    catalogue,
  };
}

/**
 * Fetches a single published lesson for a learner, including completion status.
 * Returns null if the lesson does not exist or is currently a Draft.
 */
export function getLearnerLessonById(learnerId, lessonId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         l.id,
         l.title,
         l.description,
         l.content,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status,
         l.published_at,
         l.updated_at,
         u.name AS author_name,
         CASE WHEN lc.id IS NOT NULL THEN 1 ELSE 0 END AS is_completed,
         lc.completed_at
       FROM lessons l
       JOIN users u ON u.id = l.created_by
       LEFT JOIN lesson_completions lc
         ON lc.lesson_id = l.id AND lc.learner_id = ?
       WHERE l.id = ? AND l.status = 'Published'`
    )
    .get(learnerId, lessonId);

  if (!row) {
    return null;
  }

  return {
    ...row,
    is_completed: Boolean(row.is_completed),
    completed_at: row.completed_at || null,
  };
}

/**
 * Marks a published lesson as completed for a learner idempotently inside a transaction.
 */
export function markLessonCompleted(learnerId, lessonId) {
  const db = getDb();

  return runTransaction(db, () => {
    const lesson = db
      .prepare(`SELECT id, title, status FROM lessons WHERE id = ? AND status = 'Published'`)
      .get(lessonId);

    if (!lesson) {
      return { found: false, alreadyCompleted: false, completion: null };
    }

    const existing = db
      .prepare(
        `SELECT id, learner_id, lesson_id, completed_at
         FROM lesson_completions
         WHERE learner_id = ? AND lesson_id = ?`
      )
      .get(learnerId, lessonId);

    if (existing) {
      return {
        found: true,
        alreadyCompleted: true,
        completion: existing,
      };
    }

    const now = new Date().toISOString();
    const res = db
      .prepare(
        `INSERT INTO lesson_completions (learner_id, lesson_id, completed_at)
         VALUES (?, ?, ?)`
      )
      .run(learnerId, lessonId, now);

    const created = db
      .prepare(
        `SELECT id, learner_id, lesson_id, completed_at
         FROM lesson_completions
         WHERE id = ?`
      )
      .get(Number(res.lastInsertRowid));

    return {
      found: true,
      alreadyCompleted: false,
      completion: created,
    };
  });
}

/**
 * Returns a learner's personal progress summary, completion history, and remaining lessons.
 */
export function getLearnerPersonalProgress(learnerId) {
  const db = getDb();
  const dashboard = getLearnerDashboardData(learnerId);

  const history = db
    .prepare(
      `SELECT
         lc.id AS completion_id,
         lc.completed_at,
         l.id AS lesson_id,
         l.title,
         l.description,
         l.category,
         l.difficulty,
         l.duration_minutes,
         l.status
       FROM lesson_completions lc
       JOIN lessons l ON l.id = lc.lesson_id
       WHERE lc.learner_id = ?
       ORDER BY lc.completed_at DESC, lc.id DESC`
    )
    .all(learnerId);

  return {
    summary: {
      ...dashboard.summary,
      totalHistoricalCompletions: history.length,
      lastCompletionDate: history.length > 0 ? history[0].completed_at : null,
    },
    completedHistory: history,
    incompleteLessons: dashboard.catalogue.filter((lesson) => !lesson.is_completed),
  };
}
