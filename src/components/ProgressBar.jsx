import React from 'react';
import styles from './ui.module.css';

export function ProgressBar({ value = 0, label = null }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const isComplete = clamped >= 100;

  return (
    <div className={styles.progressWrap}>
      {label !== null && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: 'var(--color-navy-700)',
          }}
        >
          <span>{label}</span>
          <span className="tabular-nums">{clamped}%</span>
        </div>
      )}
      <div
        className={styles.progressTrack}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-label={label || 'Completion progress'}
      >
        <div
          className={`${styles.progressFill} ${isComplete ? styles.progressFillComplete : ''}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
