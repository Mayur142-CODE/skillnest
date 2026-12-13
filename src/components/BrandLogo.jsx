import React from 'react';

export function BrandLogo({ compact = false, light = false }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <svg
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skillnest-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#skillnest-grad)" />
        <path
          d="M11 26.5V14.5C11 13.6716 11.6716 13 12.5 13H18.5C19.3284 13 20 13.6716 20 14.5V27.5C18.5 26.4 16.5 26 14 26H11.5C11.2239 26 11 26.2239 11 26.5Z"
          fill="#FFFFFF"
          fillOpacity="0.95"
        />
        <path
          d="M29 26.5V14.5C29 13.6716 28.3284 13 27.5 13H21.5C20.6716 13 20 13.6716 20 14.5V27.5C21.5 26.4 23.5 26 26 26H28.5C28.7761 26 29 26.2239 29 26.5Z"
          fill="#C7D2FE"
        />
        <circle cx="29" cy="11" r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
        <span
          style={{
            fontSize: compact ? '1.05rem' : '1.25rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: light ? '#FFFFFF' : '#0F172A',
          }}
        >
          SkillNest
        </span>
        {!compact && (
          <span
            style={{
              fontSize: '0.7rem',
              fontWeight: 500,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: light ? '#CBD5E1' : '#64748B',
            }}
          >
            Learn. Grow. Achieve.
          </span>
        )}
      </span>
    </span>
  );
}
