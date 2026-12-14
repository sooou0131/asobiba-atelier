import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\)|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(<strong key={`b-${keyIdx++}`}>{raw.slice(2, -2)}</strong>);
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`c-${keyIdx++}`}
          style={{
            background: 'var(--bg-subtle)',
            padding: '1px 6px',
            borderRadius: 6,
            fontSize: '0.88em',
          }}
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('[') && raw.includes('](')) {
      const sep = raw.indexOf('](');
      const label = raw.slice(1, sep);
      const href = raw.slice(sep + 2, -1);
      tokens.push(
        <a key={`a-${keyIdx++}`} href={href} target="_blank" rel="noreferrer">
          {label}
        </a>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(<em key={`i-${keyIdx++}`}>{raw.slice(1, -1)}</em>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export const MarkdownRenderer: React.FC<{ markdown: string }> = ({ markdown }) => {
  const lines = markdown.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={`pre-${blockKey++}`}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Headings
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={`h3-${blockKey++}`}>{renderInline(line.slice(4))}</h3>);
      i++;
      continue;
    }
    if (line.startsWith('## ')) {
      blocks.push(<h2 key={`h2-${blockKey++}`}>{renderInline(line.slice(3))}</h2>);
      i++;
      continue;
    }
    if (line.startsWith('# ')) {
      blocks.push(<h1 key={`h1-${blockKey++}`}>{renderInline(line.slice(2))}</h1>);
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('> ')) {
      const quotes: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quotes.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote key={`q-${blockKey++}`}>
          {quotes.map((q, idx) => (
            <p key={idx}>{renderInline(q)}</p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Unordered or Checklist
    if (/^\s*-\s+/.test(line)) {
      const items: Array<{ text: string; checked?: boolean }> = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        const rawItem = lines[i].replace(/^\s*-\s+/, '');
        if (rawItem.startsWith('[x] ') || rawItem.startsWith('[X] ')) {
          items.push({ checked: true, text: rawItem.slice(4) });
        } else if (rawItem.startsWith('[ ] ')) {
          items.push({ checked: false, text: rawItem.slice(4) });
        } else {
          items.push({ text: rawItem });
        }
        i++;
      }
      blocks.push(
        <ul key={`ul-${blockKey++}`}>
          {items.map((it, idx) => (
            <li key={idx} style={{ listStyle: typeof it.checked === 'boolean' ? 'none' : 'disc' }}>
              {typeof it.checked === 'boolean' ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 18,
                      height: 18,
                      borderRadius: 6,
                      background: it.checked ? 'var(--accent-2)' : 'var(--bg-subtle)',
                      color: '#fff',
                      fontSize: '0.72rem',
                      fontWeight: 900,
                    }}
                  >
                    {it.checked ? '✓' : ''}
                  </span>
                  <span style={{ textDecoration: it.checked ? 'line-through' : 'none', opacity: it.checked ? 0.72 : 1 }}>
                    {renderInline(it.text)}
                  </span>
                </span>
              ) : (
                renderInline(it.text)
              )}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${blockKey++}`}>
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    blocks.push(<p key={`p-${blockKey++}`}>{renderInline(line)}</p>);
    i++;
  }

  return <div className="md-prose">{blocks}</div>;
};
