import type {
  AuthorProfile,
  BlogPost,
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
      label: `ポスト: ${p.title}`,
      summary: p.deletedAt
        ? '削除済み'
        : `${p.status === 'published' ? '公開' : '下書き'} / 画像${p.images?.length ?? 0}枚 / ${p.bodyMarkdown.slice(0, 60)}...`,
    };
  }
  if (type === 'profile') {
    const pr = entity as AuthorProfile;
    return {
      label: `プロフィール・アイコン (${pr.displayName})`,
      summary: `${pr.handle} / フレーム:${pr.avatarFrame}`,
    };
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
      pushedCount: Math.max(outbox.length, local.posts.length),
      pulledCount: 0,
    };
  }

  const conflicts: SyncConflict[] = [];

  const postsMerge = mergeList(
    'post',
    local.posts,
    remote.posts ?? [],
    outbox,
    lastSyncedAt,
    conflicts
  );

  // Merge theme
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

  // Merge author profile / avatar
  const profileDirty = outbox.some((o) => o.entityType === 'profile');
  let mergedProfile = local.profile;
  let profilePulled = 0;
  let profilePushed = 0;

  if (remote.profile) {
    if (profileDirty && lastSyncedAt && remote.profile.updatedAt > lastSyncedAt) {
      if (stableComparableString(local.profile) !== stableComparableString(remote.profile)) {
        const locMeta = summarizeEntity('profile', local.profile);
        const remMeta = summarizeEntity('profile', remote.profile);
        conflicts.push({
          id: 'profile:author-profile',
          entityType: 'profile',
          entityId: 'author-profile',
          label: locMeta.label,
          localSummary: locMeta.summary,
          remoteSummary: remMeta.summary,
          localUpdatedAt: local.profile.updatedAt,
          remoteUpdatedAt: remote.profile.updatedAt,
          localPayload: local.profile,
          remotePayload: remote.profile,
        });
      }
    } else if (!profileDirty && remote.profile.updatedAt > local.profile.updatedAt) {
      mergedProfile = remote.profile;
      profilePulled = 1;
    } else if (profileDirty) {
      profilePushed = 1;
    }
  }

  return {
    merged: {
      version: 2,
      exportedAt: new Date().toISOString(),
      deviceId: local.deviceId,
      posts: postsMerge.items,
      theme: mergedTheme,
      profile: mergedProfile,
    },
    conflicts,
    pushedCount: postsMerge.pushed + themePushed + profilePushed,
    pulledCount: postsMerge.pulled + themePulled + profilePulled,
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
  };

  if (conflict.entityType === 'theme') {
    if (choice === 'remote') {
      next.theme = conflict.remotePayload as ThemeConfig;
    }
    return next;
  }

  if (conflict.entityType === 'profile') {
    if (choice === 'remote') {
      next.profile = conflict.remotePayload as AuthorProfile;
    }
    return next;
  }

  const nowIso = new Date().toISOString();
  const filtered = next.posts.filter((i) => i.id !== conflict.entityId);
  if (choice === 'local') {
    next.posts = [{ ...(conflict.localPayload as BlogPost), updatedAt: nowIso }, ...filtered];
  } else if (choice === 'remote') {
    next.posts = [{ ...(conflict.remotePayload as BlogPost), updatedAt: nowIso }, ...filtered];
  } else {
    const localItem = { ...(conflict.localPayload as BlogPost), updatedAt: nowIso };
    const forkedRemote: BlogPost = {
      ...(conflict.remotePayload as BlogPost),
      id: `${conflict.entityId}-cloud-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: nowIso,
    };
    next.posts = [localItem, forkedRemote, ...filtered];
  }

  return next;
}
