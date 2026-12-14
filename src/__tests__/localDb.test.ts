import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOutbox,
  enqueueOutbox,
  exportCalendarToICS,
  loadAllLocalState,
  putEntity,
  resetDbConnectionForTests,
} from '../storage/localDb';
import { DEFAULT_THEME } from '../data/seedData';
import type { BlogPost } from '../types';

describe('localDb IndexedDB persistence', () => {
  beforeEach(() => {
    resetDbConnectionForTests();
  });

  it('initializes playful Japanese seed data and persists entity + outbox updates', async () => {
    const initial = await loadAllLocalState();
    expect(initial.posts.length).toBeGreaterThanOrEqual(3);
    expect(initial.studyLogs.length).toBeGreaterThanOrEqual(10);
    expect(initial.subjects.length).toBeGreaterThanOrEqual(5);
    expect(initial.theme.palette).toBe(DEFAULT_THEME.palette);

    const newPost: BlogPost = {
      id: 'post-vitest-1',
      title: 'テスト用のローカル記事',
      subtitle: 'オフライン保存検証',
      bodyMarkdown: '# テスト本文\nローカルIndexedDBに保存されます。',
      coverUrl: './illustrations/study-desk.jpg',
      tags: ['テスト'],
      mood: 'ひらめき',
      reactions: { sparkle: 1, focus: 0, coffee: 0, music: 0 },
      bookmarked: false,
      status: 'local-draft',
      readingMinutes: 1,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:01:00.000Z',
      revision: 1,
    };

    await putEntity('posts', newPost);
    await enqueueOutbox({
      id: 'post:post-vitest-1',
      entityType: 'post',
      entityId: 'post-vitest-1',
      action: 'upsert',
      timestamp: '2026-12-14T00:01:00.000Z',
      summary: 'テスト記事追加',
    });

    const reloaded = await loadAllLocalState();
    expect(reloaded.posts.some((p) => p.id === 'post-vitest-1')).toBe(true);
    expect(reloaded.outbox.some((o) => o.id === 'post:post-vitest-1')).toBe(true);

    await clearOutbox();
    const afterClear = await loadAllLocalState();
    expect(afterClear.outbox.length).toBe(0);
  });

  it('exports calendar events and study logs to valid RFC-5545 ICS format', async () => {
    const state = await loadAllLocalState();
    const ics = exportCalendarToICS(state.events, state.studyLogs, state.subjects);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('【勉強');
  });
});
