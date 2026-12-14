import { openDB, type IDBPDatabase } from 'idb';
import type {
  AuthorProfile,
  BlogPost,
  GoogleUserProfile,
  SyncHistoryEntry,
  SyncOutboxItem,
  SyncSnapshot,
  ThemeConfig,
} from '../types';
import {
  COVER_ILLUSTRATIONS,
  DEFAULT_AUTHOR_PROFILE,
  DEFAULT_THEME,
  SEED_POSTS,
} from '../data/seedData';

const DB_NAME = 'asobiba-atelier-db';
const DB_VERSION = 1;

export interface StoredBlob {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  createdAt: string;
}

type StoreNames = 'posts' | 'outbox' | 'history' | 'blobs' | 'meta';

let dbPromise: Promise<IDBPDatabase> | null = null;

export function resetDbConnectionForTests(): void {
  dbPromise = null;
}

export async function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const stores: StoreNames[] = ['posts', 'outbox', 'history', 'blobs', 'meta'];
        for (const name of stores) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: name === 'meta' ? 'key' : 'id' });
          }
        }
      },
    });
  }
  return dbPromise;
}

export async function getDeviceId(): Promise<string> {
  const db = await getDb();
  const row = await db.get('meta', 'deviceId');
  if (row?.value) return row.value as string;
  const generated = `dev-${Math.random().toString(36).slice(2, 10)}`;
  await db.put('meta', { key: 'deviceId', value: generated });
  return generated;
}

export async function initializeSeedIfEmpty(): Promise<void> {
  const db = await getDb();
  const initialized = await db.get('meta', 'seeded_v3');
  if (initialized?.value) return;

  const tx = db.transaction(['posts', 'meta'], 'readwrite');
  for (const post of SEED_POSTS) {
    await tx.objectStore('posts').put(post);
  }
  await tx.objectStore('meta').put({ key: 'theme', value: DEFAULT_THEME });
  await tx.objectStore('meta').put({ key: 'authorProfile', value: DEFAULT_AUTHOR_PROFILE });
  await tx.objectStore('meta').put({ key: 'seeded_v3', value: true });
  await tx.done;
}

function normalizeLegacyImageUrl(url: string): string {
  if (url === './illustrations/glass-prism.jpg') return COVER_ILLUSTRATIONS.glassPrism;
  if (url === './illustrations/study-desk.jpg') return COVER_ILLUSTRATIONS.studyDesk;
  if (url === './illustrations/night-music.jpg') return COVER_ILLUSTRATIONS.nightMusic;
  if (url === './illustrations/cafe-terrace.jpg') return COVER_ILLUSTRATIONS.cafeTerrace;
  if (url === './illustrations/studio-clay.jpg') return COVER_ILLUSTRATIONS.studioClay;
  return url;
}

export async function loadAllLocalState(): Promise<{
  posts: BlogPost[];
  theme: ThemeConfig;
  profile: AuthorProfile;
  outbox: SyncOutboxItem[];
  history: SyncHistoryEntry[];
  user: GoogleUserProfile | null;
  googleClientId: string;
  lastSyncedAt: string | null;
  lastSyncedSnapshot: SyncSnapshot | null;
  deviceId: string;
}> {
  await initializeSeedIfEmpty();
  const db = await getDb();
  const [
    rawPosts,
    outbox,
    history,
    themeRow,
    profileRow,
    userRow,
    clientIdRow,
    lastSyncRow,
    lastSnapRow,
    deviceId,
  ] = await Promise.all([
    db.getAll('posts') as Promise<Array<BlogPost & { coverUrl?: string }>>,
    db.getAll('outbox') as Promise<SyncOutboxItem[]>,
    db.getAll('history') as Promise<SyncHistoryEntry[]>,
    db.get('meta', 'theme'),
    db.get('meta', 'authorProfile'),
    db.get('meta', 'googleUser'),
    db.get('meta', 'googleClientId'),
    db.get('meta', 'lastSyncedAt'),
    db.get('meta', 'lastSyncedSnapshot'),
    getDeviceId(),
  ]);

  const savedTheme = (themeRow?.value as ThemeConfig | undefined) ?? DEFAULT_THEME;
  const mergedTheme: ThemeConfig = {
    ...DEFAULT_THEME,
    ...savedTheme,
    scene3d: {
      ...DEFAULT_THEME.scene3d,
      ...(savedTheme.scene3d ?? {}),
    },
  };

  const savedProfile = (profileRow?.value as AuthorProfile | undefined) ?? DEFAULT_AUTHOR_PROFILE;
  const mergedProfile: AuthorProfile = {
    ...DEFAULT_AUTHOR_PROFILE,
    ...savedProfile,
    avatarUrl: normalizeLegacyImageUrl(savedProfile.avatarUrl || DEFAULT_AUTHOR_PROFILE.avatarUrl),
    bannerUrl: normalizeLegacyImageUrl(savedProfile.bannerUrl || DEFAULT_AUTHOR_PROFILE.bannerUrl),
  };

  const stripEmoji = (s: string) => s.replace(/\p{Extended_Pictographic}/gu, '').trim();

  const posts: BlogPost[] = rawPosts
    .map((p) => {
      const imgs =
        Array.isArray(p.images) && p.images.length > 0
          ? p.images.map((im) => ({ ...im, url: normalizeLegacyImageUrl(im.url) }))
          : p.coverUrl
            ? [{ id: `${p.id}-img`, url: normalizeLegacyImageUrl(p.coverUrl) }]
            : [];
      return {
        ...p,
        mood: stripEmoji(p.mood || '') || 'ひらめき',
        images: imgs,
        replies: Array.isArray(p.replies) ? p.replies : [],
      };
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  return {
    posts,
    theme: mergedTheme,
    profile: mergedProfile,
    outbox: outbox.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    history: history.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    user: (userRow?.value as GoogleUserProfile | undefined) ?? null,
    googleClientId: (clientIdRow?.value as string | undefined) ?? '',
    lastSyncedAt: (lastSyncRow?.value as string | undefined) ?? null,
    lastSyncedSnapshot: (lastSnapRow?.value as SyncSnapshot | undefined) ?? null,
    deviceId,
  };
}

export async function putPost(post: BlogPost): Promise<void> {
  const db = await getDb();
  await db.put('posts', post);
}

export async function putMeta(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.put('meta', { key, value });
}

export async function enqueueOutbox(item: SyncOutboxItem): Promise<void> {
  const db = await getDb();
  await db.put('outbox', item);
}

export async function clearOutbox(): Promise<void> {
  const db = await getDb();
  await db.clear('outbox');
}

export async function appendSyncHistory(entry: SyncHistoryEntry): Promise<void> {
  const db = await getDb();
  await db.put('history', entry);
}

export async function saveBlobData(blob: StoredBlob): Promise<void> {
  const db = await getDb();
  await db.put('blobs', blob);
}

export async function loadBlobData(id: string): Promise<StoredBlob | undefined> {
  const db = await getDb();
  return (await db.get('blobs', id)) as StoredBlob | undefined;
}

export async function replaceAllSyncedData(snapshot: SyncSnapshot): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['posts', 'meta'], 'readwrite');
  await tx.objectStore('posts').clear();
  for (const p of snapshot.posts) await tx.objectStore('posts').put(p);

  if (snapshot.theme) {
    await tx.objectStore('meta').put({ key: 'theme', value: snapshot.theme });
  }
  if (snapshot.profile) {
    await tx.objectStore('meta').put({ key: 'authorProfile', value: snapshot.profile });
  }
  await tx.done;
}
