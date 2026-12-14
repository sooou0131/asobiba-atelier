import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearOutbox,
  enqueueOutbox,
  loadAllLocalState,
  putMeta,
  putPost,
  resetDbConnectionForTests,
} from '../storage/localDb';
import { DEFAULT_AUTHOR_PROFILE, DEFAULT_THEME } from '../data/seedData';
import type { BlogPost } from '../types';

describe('localDb IndexedDB persistence', () => {
  beforeEach(() => {
    resetDbConnectionForTests();
  });

  it('initializes multi-image posts, author profile, and outbox updates', async () => {
    const initial = await loadAllLocalState();
    expect(initial.posts.length).toBeGreaterThanOrEqual(4);
    expect(initial.posts.some((p) => p.images.length >= 3)).toBe(true);
    expect(initial.profile.displayName).toBe('sooou`s vlog');
    expect(initial.theme.palette).toBe(DEFAULT_THEME.palette);

    const newPost: BlogPost = {
      id: 'post-vitest-1',
      title: 'テスト用のタイムラインポスト',
      subtitle: 'オフライン保存検証',
      bodyMarkdown: '# テスト本文\nローカルIndexedDBに保存されます。',
      images: [{ id: 'img-t1', url: './illustrations/study-desk.jpg', caption: 'テスト画像' }],
      tags: ['テスト'],
      mood: 'ひらめき',
      reactions: { sparkle: 1, focus: 0, coffee: 0, music: 0 },
      replies: [],
      bookmarked: false,
      status: 'local-draft',
      readingMinutes: 1,
      createdAt: '2026-12-14T00:00:00.000Z',
      updatedAt: '2026-12-14T00:01:00.000Z',
      revision: 1,
    };

    await putPost(newPost);
    await putMeta('authorProfile', {
      ...DEFAULT_AUTHOR_PROFILE,
      handle: '@custom_sooou',
      avatarFrame: 'squircle',
    });
    await enqueueOutbox({
      id: 'post:post-vitest-1',
      entityType: 'post',
      entityId: 'post-vitest-1',
      action: 'upsert',
      timestamp: '2026-12-14T00:01:00.000Z',
      summary: 'テストポスト追加',
    });

    const reloaded = await loadAllLocalState();
    expect(reloaded.posts.some((p) => p.id === 'post-vitest-1')).toBe(true);
    expect(reloaded.profile.handle).toBe('@custom_sooou');
    expect(reloaded.profile.avatarFrame).toBe('squircle');
    expect(reloaded.outbox.some((o) => o.id === 'post:post-vitest-1')).toBe(true);

    await clearOutbox();
    const afterClear = await loadAllLocalState();
    expect(afterClear.outbox.length).toBe(0);
  });
});
