import type {
  BlogPost,
  CalendarEvent,
  StudyLog,
  Subject,
  SyncConflict,
  SyncEntityType,
  SyncOutboxItem,
  SyncSnapshot,
  ThemeConfig,
} from '../types';

export interface MergeResult {
  merged: SyncSnapshot;
  conflicts: SyncConflict[];
  pushedCount: number;
  pulledCount: number;
}

interface VersionedEntity {
  id: string;
  updatedAt: string;
  revision?: number;
  deletedAt?: string | null;
}

function summarizeEntity(type: SyncEntityType, entity: unknown): { label: string; summary: string } {
  if (!entity || typeof entity !== 'object') {
    return { label: type, summary: 'データなし' };
  }
  if (type === 'post') {
    const p = entity as BlogPost;
    return {
      label: `記事: ${p.title}`,
      summary: p.deletedAt
        ? '削除済み'
        : `${p.status === 'published' ? '公開' : '下書き'} / ${p.bodyMarkdown.slice(0, 60)}...`,
    };
  }
  if (type === 'event') {
    const e = entity as CalendarEvent;
    return {
      label: `予定: ${e.title}`,
      summary: e.deletedAt ? '削除済み' : `${e.date} ${e.startTime}-${e.endTime}`,
    };
  }
  if (type === 'studyLog') {
    const l = entity as StudyLog;
    return {
      label: `勉強記録 (${l.date})`,
      summary: l.deletedAt ? '削除済み' : `${l.durationMinutes}分 / ${l.note || 'メモなし'}`,
    };
  }
  if (type === 'subject') {
    const s = entity as Subject;
    return { label: `科目: ${s.name}`, summary: `目標 ${s.weeklyGoalMinutes}分/週` };
  }
  const t = entity as ThemeConfig;
  return {
    label: `テーマ設定 (${t.name})`,
    summary: `リキッドグラス:${t.liquidGlass ? 'ON' : 'OFF'} / 背景:${t.backgroundEngine}`,
  };
}

function stableComparableString(entity: unknown): string {
  if (!entity || typeof entity !== 'object') return '';
  const clone = { ...(entity as Record<string, unknown>) };
  delete clone.updatedAt;
  delete clone.revision;
  return JSON.stringify(clone);
}

function mergeList<T extends VersionedEntity>(
  type: SyncEntityType,
  localItems: T[],
  remoteItems: T[],
  outbox: SyncOutboxItem[],
  lastSyncedAt: string | null,
  conflicts: SyncConflict[]
): { items: T[]; pushed: number; pulled: number } {
  const localMap = new Map(localItems.map((i) => [i.id, i]));
  const remoteMap = new Map(remoteItems.map((i) => [i.id, i]));
  const dirtyIds = new Set(outbox.filter((o) => o.entityType === type).map((o) => o.entityId));

  const allIds = new Set([...localMap.keys(), ...remoteMap.keys()]);
  const merged: T[] = [];
  let pushed = 0;
  let pulled = 0;

  for (const id of allIds) {
    const loc = localMap.get(id);
    const rem = remoteMap.get(id);

    if (loc && !rem) {
      merged.push(loc);
      pushed++;
      continue;
    }

    if (!loc && rem) {
      merged.push(rem);
      pulled++;
      continue;
    }

    if (loc && rem) {
      const sameContent = stableComparableString(loc) === stableComparableString(rem);
      if (sameContent) {
        merged.push(loc.updatedAt >= rem.updatedAt ? loc : rem);
        continue;
      }

      const isDirtyLocally = dirtyIds.has(id);
      const remoteNewerThanLastSync = !lastSyncedAt || rem.updatedAt > lastSyncedAt;

      if (isDirtyLocally && remoteNewerThanLastSync && loc.updatedAt !== rem.updatedAt) {
        const locMeta = summarizeEntity(type, loc);
        const remMeta = summarizeEntity(type, rem);
        conflicts.push({
          id: `${type}:${id}`,
          entityType: type,
          entityId: id,
          label: locMeta.label,
          localSummary: locMeta.summary,
          remoteSummary: remMeta.summary,
          localUpdatedAt: loc.updatedAt,
          remoteUpdatedAt: rem.updatedAt,
          localPayload: loc,
          remotePayload: rem,
        });
        // Hold local temporarily until user resolves
        merged.push(loc);
      } else if (isDirtyLocally) {
        merged.push(loc);
        pushed++;
      } else if (rem.updatedAt > loc.updatedAt) {
        merged.push(rem);
        pulled++;
      } else {
        merged.push(loc);
        if (loc.updatedAt > rem.updatedAt) pushed++;
      }
    }
  }

  return { items: merged, pushed, pulled };
}

export function mergeSnapshots(
  local: SyncSnapshot,
  remote: SyncSnapshot | null,
  outbox: SyncOutboxItem[],
  lastSyncedAt: string | null
): MergeResult {
  if (!remote) {
    return {
      merged: {
        ...local,
        exportedAt: new Date().toISOString(),
      },
      conflicts: [],
      pushedCount: Math.max(outbox.length, local.posts.length + local.events.length + local.studyLogs.length),
      pulledCount: 0,
    };
  }

  const conflicts: SyncConflict[] = [];

  const postsMerge = mergeList('post', local.posts, remote.posts ?? [], outbox, lastSyncedAt, conflicts);
  const eventsMerge = mergeList('event', local.events, remote.events ?? [], outbox, lastSyncedAt, conflicts);
  const logsMerge = mergeList('studyLog', local.studyLogs, remote.studyLogs ?? [], outbox, lastSyncedAt, conflicts);
  const subjectsMerge = mergeList('subject', local.subjects, remote.subjects ?? [], outbox, lastSyncedAt, conflicts);

  // Merge theme (latest timestamp or local if dirty)
  const themeDirty = outbox.some((o) => o.entityType === 'theme');
  let mergedTheme = local.theme;
  let themePulled = 0;
  let themePushed = 0;

  if (remote.theme) {
    if (themeDirty && lastSyncedAt && remote.theme.updatedAt > lastSyncedAt) {
      if (stableComparableString(local.theme) !== stableComparableString(remote.theme)) {
        const locMeta = summarizeEntity('theme', local.theme);
        const remMeta = summarizeEntity('theme', remote.theme);
        conflicts.push({
          id: 'theme:theme-active',
          entityType: 'theme',
          entityId: 'theme-active',
          label: locMeta.label,
          localSummary: locMeta.summary,
          remoteSummary: remMeta.summary,
          localUpdatedAt: local.theme.updatedAt,
          remoteUpdatedAt: remote.theme.updatedAt,
          localPayload: local.theme,
          remotePayload: remote.theme,
        });
      }
    } else if (!themeDirty && remote.theme.updatedAt > local.theme.updatedAt) {
      mergedTheme = remote.theme;
      themePulled = 1;
    } else if (themeDirty) {
      themePushed = 1;
    }
  }

  return {
    merged: {
      version: 1,
      exportedAt: new Date().toISOString(),
      deviceId: local.deviceId,
      posts: postsMerge.items,
      events: eventsMerge.items,
      studyLogs: logsMerge.items,
      subjects: subjectsMerge.items,
      theme: mergedTheme,
    },
    conflicts,
    pushedCount:
      postsMerge.pushed + eventsMerge.pushed + logsMerge.pushed + subjectsMerge.pushed + themePushed,
    pulledCount:
      postsMerge.pulled + eventsMerge.pulled + logsMerge.pulled + subjectsMerge.pulled + themePulled,
  };
}

export function applyConflictResolution(
  snapshot: SyncSnapshot,
  conflict: SyncConflict,
  choice: 'local' | 'remote' | 'keep-both'
): SyncSnapshot {
  const next: SyncSnapshot = {
    ...snapshot,
    posts: [...snapshot.posts],
    events: [...snapshot.events],
    studyLogs: [...snapshot.studyLogs],
    subjects: [...snapshot.subjects],
  };

  if (conflict.entityType === 'theme') {
    if (choice === 'remote') {
      next.theme = conflict.remotePayload as ThemeConfig;
    }
    return next;
  }

  const nowIso = new Date().toISOString();

  const applyToCollection = <T extends VersionedEntity>(list: T[]): T[] => {
    const filtered = list.filter((i) => i.id !== conflict.entityId);
    if (choice === 'local') {
      const localItem = { ...(conflict.localPayload as T), updatedAt: nowIso };
      return [localItem, ...filtered];
    }
    if (choice === 'remote') {
      const remoteItem = { ...(conflict.remotePayload as T), updatedAt: nowIso };
      return [remoteItem, ...filtered];
    }
    // keep-both
    const localItem = { ...(conflict.localPayload as T), updatedAt: nowIso };
    const forkedRemote = {
      ...(conflict.remotePayload as T),
      id: `${conflict.entityId}-cloud-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: nowIso,
    };
    return [localItem, forkedRemote, ...filtered];
  };

  if (conflict.entityType === 'post') next.posts = applyToCollection(next.posts);
  if (conflict.entityType === 'event') next.events = applyToCollection(next.events);
  if (conflict.entityType === 'studyLog') next.studyLogs = applyToCollection(next.studyLogs);
  if (conflict.entityType === 'subject') next.subjects = applyToCollection(next.subjects);

  return next;
}
