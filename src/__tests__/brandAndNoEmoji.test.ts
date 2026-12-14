import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

function collectFiles(dir: string, exts: string[]): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

describe('Brand & Zero-Emoji verification', () => {
  const root = path.resolve(__dirname, '../..');

  it('uses sooou`s vlog branding in HTML, seedData, and PWA config', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf-8');
    const seed = fs.readFileSync(path.join(root, 'src/data/seedData.ts'), 'utf-8');
    const viteCfg = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf-8');

    expect(html).toContain('sooou`s vlog');
    expect(seed).toContain('sooou`s vlog');
    expect(viteCfg).toContain('sooou`s vlog');
    expect(html).not.toContain('カレンダー');
    expect(viteCfg).not.toContain('カレンダー');
  });

  it('contains zero Extended_Pictographic emoji characters across source, HTML, config, Electron, and docs', () => {
    const files = [
      path.join(root, 'index.html'),
      path.join(root, 'vite.config.ts'),
      path.join(root, 'electron-builder.yml'),
      path.join(root, 'README.md'),
      ...collectFiles(path.join(root, 'src'), ['.ts', '.tsx', '.css']),
      ...collectFiles(path.join(root, 'electron'), ['.ts']),
    ];

    const emojiRegex = /\p{Extended_Pictographic}/gu;
    const violations: Array<{ file: string; matches: string[] }> = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      const matches = content.match(emojiRegex);
      if (matches && matches.length > 0) {
        violations.push({
          file: path.relative(root, file),
          matches: Array.from(new Set(matches)),
        });
      }
    }

    expect(violations).toEqual([]);
  });
});
