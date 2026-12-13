import React from 'react';

/**
 * Safely parses structured plain-text / lightweight markdown lesson content
 * into semantic React elements without dangerouslySetInnerHTML.
 */
export function LessonContentRenderer({ content }) {
  if (!content || typeof content !== 'string') {
    return null;
  }

  const lines = content.split(/\r?\n/);
  const blocks = [];
  let currentList = null;
  let currentParagraph = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({ type: 'p', text: currentParagraph.join(' ') });
      currentParagraph = [];
    }
  };

  const flushList = () => {
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    if (line.startsWith('## ')) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith('### ')) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(line.slice(2).trim());
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      flushParagraph();
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(orderedMatch[1].trim());
      continue;
    }

    flushList();
    currentParagraph.push(line);
  }

  flushParagraph();
  flushList();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', color: '#1E293B', lineHeight: 1.72 }}>
      {blocks.map((block, index) => {
        if (block.type === 'h2') {
          return (
            <h2
              key={index}
              style={{
                margin: index === 0 ? '0 0 2px' : '12px 0 2px',
                fontSize: '1.2rem',
                fontWeight: 700,
                color: '#0F172A',
                letterSpacing: '-0.01em',
              }}
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'h3') {
          return (
            <h3
              key={index}
              style={{
                margin: '8px 0 2px',
                fontSize: '1.05rem',
                fontWeight: 600,
                color: '#0F172A',
              }}
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul
              key={index}
              style={{
                margin: '0',
                paddingLeft: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {block.items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol
              key={index}
              style={{
                margin: '0',
                paddingLeft: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              {block.items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index} style={{ margin: 0, fontSize: '0.98rem' }}>
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
