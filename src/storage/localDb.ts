import { openDB, type IDBPDatabase } from 'idb';
import type {
  BlogPost,
  CalendarEvent,
  GoogleUserProfile,
  StudyLog,
  Subject,
  SyncHistoryEntry,
  SyncOutboxItem,
  SyncSnapshot,
  ThemeConfig,
} from '../types';
import {
  DEFAULT_THEME,
  SEED_EVENTS,
  SEED_POSTS,
  SEED_STUDY_LOGS,
  SEED_SUBJECTS,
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

type StoreNames =
  | 'posts'
  | 'events'
  | 'studyLogs'
  | 'subjects'
  | 'outbox'
  | 'history'
  | 'blobs'
  | 'meta';

let dbPromise: Promise<IDBPDatabase> | null = null;

export function resetDbConnectionForTests(): void {
  dbPromise = null;
}

export async function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const stores: StoreNames[] = [
          'posts',
          'events',
          'studyLogs',
          'subjects',
          'outbox',
          'history',
          'blobs',
          'meta',
        ];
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
  const initialized = await db.get('meta', 'seeded_v2');
  if (initialized?.value) return;

  const tx = db.transaction(['posts', 'events', 'studyLogs', 'subjects', 'meta'], 'readwrite');
  for (const post of SEED_POSTS) {
    await tx.objectStore('posts').put(post);
  }
  for (const evt of SEED_EVENTS) {
    await tx.objectStore('events').put(evt);
  }
  for (const log of SEED_STUDY_LOGS) {
    await tx.objectStore('studyLogs').put(log);
  }
  for (const sub of SEED_SUBJECTS) {
    await tx.objectStore('subjects').put(sub);
  }
  await tx.objectStore('meta').put({ key: 'theme', value: DEFAULT_THEME });
  await tx.objectStore('meta').put({ key: 'seeded_v2', value: true });
  await tx.done;
}

export async function loadAllLocalState(): Promise<{
  posts: BlogPost[];
  events: CalendarEvent[];
  studyLogs: StudyLog[];
  subjects: Subject[];
  theme: ThemeConfig;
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
    events,
    rawLogs,
    rawSubjects,
    outbox,
    history,
    themeRow,
    userRow,
    clientIdRow,
    lastSyncRow,
    lastSnapRow,
    deviceId,
  ] = await Promise.all([
    db.getAll('posts') as Promise<BlogPost[]>,
    db.getAll('events') as Promise<CalendarEvent[]>,
    db.getAll('studyLogs') as Promise<StudyLog[]>,
    db.getAll('subjects') as Promise<Subject[]>,
    db.getAll('outbox') as Promise<SyncOutboxItem[]>,
    db.getAll('history') as Promise<SyncHistoryEntry[]>,
    db.get('meta', 'theme'),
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

  const stripEmoji = (s: string) => s.replace(/\p{Extended_Pictographic}/gu, '').trim();

  const posts = rawPosts
    .map((p) => ({
      ...p,
      mood: stripEmoji(p.mood) || 'ひらめき',
      coverUrl:
        p.coverUrl === './illustrations/glass-prism.jpg'
          ? SEED_POSTS[0].coverUrl
          : p.coverUrl === './illustrations/study-desk.jpg'
            ? SEED_POSTS[1].coverUrl
            : p.coverUrl === './illustrations/night-music.jpg'
              ? SEED_POSTS[2].coverUrl
              : p.coverUrl,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const subjects = rawSubjects.map((s) => ({
    ...s,
    name: stripEmoji(s.name) || s.name,
    iconKey: s.iconKey ?? 'book',
  }));

  const studyLogs = rawLogs
    .map((l) => ({
      ...l,
      moodLabel: stripEmoji(l.moodLabel || '') || '集中',
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    posts,
    events: events.sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
    studyLogs,
    subjects,
    theme: mergedTheme,
    outbox: outbox.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    history: history.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    user: (userRow?.value as GoogleUserProfile | undefined) ?? null,
    googleClientId: (clientIdRow?.value as string | undefined) ?? '',
    lastSyncedAt: (lastSyncRow?.value as string | undefined) ?? null,
    lastSyncedSnapshot: (lastSnapRow?.value as SyncSnapshot | undefined) ?? null,
    deviceId,
  };
}

export async function putEntity(
  store: 'posts' | 'events' | 'studyLogs' | 'subjects',
  entity: BlogPost | CalendarEvent | StudyLog | Subject
): Promise<void> {
  const db = await getDb();
  await db.put(store, entity);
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
  const tx = db.transaction(['posts', 'events', 'studyLogs', 'subjects', 'meta'], 'readwrite');
  await tx.objectStore('posts').clear();
  for (const p of snapshot.posts) await tx.objectStore('posts').put(p);

  await tx.objectStore('events').clear();
  for (const e of snapshot.events) await tx.objectStore('events').put(e);

  await tx.objectStore('studyLogs').clear();
  for (const l of snapshot.studyLogs) await tx.objectStore('studyLogs').put(l);

  await tx.objectStore('subjects').clear();
  for (const s of snapshot.subjects) await tx.objectStore('subjects').put(s);

  if (snapshot.theme) {
    await tx.objectStore('meta').put({ key: 'theme', value: snapshot.theme });
  }
  await tx.done;
}

export function exportCalendarToICS(
  events: CalendarEvent[],
  studyLogs: StudyLog[],
  subjects: Subject[]
): string {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const escapeICS = (val: string) =>
    val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//sooou`s vlog//Calendar & Study Log//JA',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:sooou`s vlog 勉強＆予定',
  ];

  for (const evt of events.filter((e) => !e.deletedAt)) {
    const compactDate = evt.date.replace(/-/g, '');
    const st = evt.startTime.replace(':', '') + '00';
    const et = evt.endTime.replace(':', '') + '00';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${evt.id}@sooous-vlog`,
      `DTSTART:${compactDate}T${st}`,
      `DTEND:${compactDate}T${et}`,
      `SUMMARY:${escapeICS(evt.title)}`,
      `DESCRIPTION:${escapeICS(evt.notes || 'sooou`s vlog 予定')}`,
      'END:VEVENT'
    );
  }

  for (const log of studyLogs.filter((l) => !l.deletedAt)) {
    const compactDate = log.date.replace(/-/g, '');
    const sub = subjectMap.get(log.subjectId);
    const title = `【勉強 ${log.durationMinutes}分】${sub ? sub.name : '自習'}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${log.id}@asobiba-atelier`,
      `DTSTART;VALUE=DATE:${compactDate}`,
      `SUMMARY:${escapeICS(title)}`,
      `DESCRIPTION:${escapeICS(log.note || '')}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
