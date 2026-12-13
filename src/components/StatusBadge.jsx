import React from 'react';
import styles from './ui.module.css';

export function DifficultyBadge({ difficulty }) {
  const cls =
    difficulty === 'Beginner'
      ? styles.badgeEmerald
      : difficulty === 'Intermediate'
      ? styles.badgeIndigo
      : styles.badgeAmber;
  return <span className={`${styles.badge} ${cls}`}>{difficulty}</span>;
}

export function PublicationBadge({ status }) {
  const cls = status === 'Published' ? styles.badgeEmerald : styles.badgeAmber;
  return <span className={`${styles.badge} ${cls}`}>{status}</span>;
}

export function CompletionBadge({ isCompleted }) {
  return isCompleted ? (
    <span className={`${styles.badge} ${styles.badgeEmerald}`}>Completed</span>
  ) : (
    <span className={`${styles.badge} ${styles.badgeSlate}`}>Not Started</span>
  );
}
