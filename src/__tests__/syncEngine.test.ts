import { describe, expect, it } from 'vitest';
import { applyConflictResolution, mergeSnapshots } from '../sync/syncEngine';
import { DEFAULT_THEME, SEED_EVENTS, SEED_POSTS, SEED_STUDY_LOGS, SEED_SUBJECTS } from '../data/seedData';
import type { SyncOutboxItem, SyncSnapshot } from '../types';

function makeSnapshot(overrides: Partial<SyncSnapshot> = {}): SyncSnapshot {
  return {
    version: 1,
    exportedAt: '2026-12-14T01:00:00.000Z',
    deviceId: 'dev-a',
    posts: SEED_POSTS.map((p) => ({ ...p })),
    events: SEED_EVENTS.map((e) => ({ ...e })),
    studyLogs: SEED_STUDY_LOGS.map((l) => ({ ...l })),
    subjects: SEED_SUBJECTS.map((s) => ({ ...s })),
    theme: { ...DEFAULT_THEME },
    ...overrides,
  };
}

describe('syncEngine 3-way merge & conflict resolution', () => {
  it('merges non-conflicting offline local edits and new remote items cleanly', () => {
    const lastSyncedAt = '2026-12-14T00:00:00.000Z';
    const local = makeSnapshot();
    local.posts.unshift({
      ...SEED_POSTS[0],
      id: 'post-local-new',
      title: 'ローカル追加記事',
      updatedAt: '2026-12-14T02:00:00.000Z',
    });

    const remote = makeSnapshot({ deviceId: 'dev-b' });
    remote.events.push({
      ...SEED_EVENTS[0],
      id: 'evt-remote-new',
      title: 'クラウド側の予定',
      updatedAt: '2026-12-14T02:05:00.000Z',
    });

    const outbox: SyncOutboxItem[] = [
      {
        id: 'post:post-local-new',
        entityType: 'post',
        entityId: 'post-local-new',
        action: 'upsert',
        timestamp: '2026-12-14T02:00:00.000Z',
        summary: 'add local post',
      },
    ];

    const res = mergeSnapshots(local, remote, outbox, lastSyncedAt);
    expect(res.conflicts).toHaveLength(0);
    expect(res.pushedCount).toBeGreaterThanOrEqual(1);
    expect(res.pulledCount).toBeGreaterThanOrEqual(1);
    expect(res.merged.posts.some((p) => p.id === 'post-local-new')).toBe(true);
    expect(res.merged.events.some((e) => e.id === 'evt-remote-new')).toBe(true);
  });

  it('detects true conflict when both devices edit same item and resolves local / remote / keep-both', () => {
    const lastSyncedAt = '2026-12-14T00:00:00.000Z';
    const targetId = SEED_POSTS[0].id;

    const local = makeSnapshot();
    local.posts[0] = {
      ...local.posts[0],
      subtitle: 'Local version subtitle',
      updatedAt: '2026-12-14T02:00:00.000Z',
    };

    const remote = makeSnapshot({ deviceId: 'dev-ipad' });
    remote.posts[0] = {
      ...remote.posts[0],
      subtitle: 'Remote iPad version subtitle',
      updatedAt: '2026-12-14T02:05:00.000Z',
    };

    const outbox: SyncOutboxItem[] = [
      {
        id: `post:${targetId}`,
        entityType: 'post',
        entityId: targetId,
        action: 'upsert',
        timestamp: '2026-12-14T02:00:00.000Z',
        summary: 'local edit',
      },
    ];

    const res = mergeSnapshots(local, remote, outbox, lastSyncedAt);
    expect(res.conflicts).toHaveLength(1);
    const conflict = res.conflicts[0];

    const keepLocal = applyConflictResolution(res.merged, conflict, 'local');
    expect(keepLocal.posts.find((p) => p.id === targetId)?.subtitle).toBe('Local version subtitle');

    const takeRemote = applyConflictResolution(res.merged, conflict, 'remote');
    expect(takeRemote.posts.find((p) => p.id === targetId)?.subtitle).toBe('Remote iPad version subtitle');

    const keepBoth = applyConflictResolution(res.merged, conflict, 'keep-both');
    expect(keepBoth.posts.some((p) => p.subtitle === 'Local version subtitle')).toBe(true);
    expect(keepBoth.posts.some((p) => p.subtitle === 'Remote iPad version subtitle')).toBe(true);
  });
});
