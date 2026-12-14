export type AppTab = 'blog' | 'calendar' | 'studio' | 'sync';

export type ViewportRegime = 'ultrawide' | 'desktop' | 'square' | 'portrait';

export type BackgroundEngine =
  | 'prism-playground'
  | 'study-island'
  | 'liquid-aurora'
  | 'kinetic-ribbons'
  | 'custom-wallpaper'
  | 'calm-paper';

export type FontPairingId = 'maru' | 'editorial' | 'modern' | 'mono-mix';

export type PaletteId =
  | 'tangerine-citrus'
  | 'matcha-cream'
  | 'cobalt-sketch'
  | 'sakura-ink'
  | 'midnight-amber';

export type PrimitiveKind = 'torusknot' | 'icosahedron' | 'torus' | 'sphere' | 'box' | 'capsule';

export type MaterialFinish = 'liquid-glass' | 'matte-clay' | 'glossy-ceramic' | 'hologram-wire';

export type LightingMood = 'studio-day' | 'golden-hour' | 'twilight-harbor';

export type SubjectIconKey = 'math' | 'globe' | 'code' | 'atom' | 'pen' | 'book';

export interface Scene3DPrimitive {
  id: string;
  label: string;
  kind: PrimitiveKind;
  color: string;
  position: [number, number, number];
  scale: number;
  speed: number;
}

export interface Scene3DConfig {
  finish: MaterialFinish;
  lighting: LightingMood;
  rotationSpeed: number;
  floatAmplitude: number;
  mouseParallax: boolean;
  showStars: boolean;
  customGlbBlobId?: string | null;
  customGlbName?: string | null;
  primitives: Scene3DPrimitive[];
}

export interface ThemeConfig {
  id: string;
  name: string;
  liquidGlass: boolean;
  glassPolarity: 'light' | 'dark';
  glassBlur: number;
  glassRefraction: number;
  glassSpecular: number;
  glassTintOpacity: number;
  palette: PaletteId;
  customHue: number | null;
  customSaturation: number;
  fontPairing: FontPairingId;
  cornerRadius: number;
  density: 'airy' | 'balanced' | 'compact';
  backgroundEngine: BackgroundEngine;
  backgroundBlur: number;
  backgroundDim: number;
  auroraSpeed: number;
  auroraTurbulence: number;
  wallpaperBlobId?: string | null;
  wallpaperDataUrl?: string | null;
  soundEffectsEnabled: boolean;
  customCss: string;
  scene3d: Scene3DConfig;
  updatedAt: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  config: Partial<ThemeConfig>;
}

export type StickerKey = 'sparkle' | 'focus' | 'coffee' | 'music';

export interface BlogPost {
  id: string;
  title: string;
  subtitle: string;
  bodyMarkdown: string;
  coverUrl: string;
  coverBlobId?: string | null;
  tags: string[];
  mood: string;
  reactions: Record<StickerKey, number>;
  bookmarked: boolean;
  status: 'local-draft' | 'published';
  readingMinutes: number;
  createdAt: string;
  updatedAt: string;
  revision: number;
  deletedAt?: string | null;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  iconKey: SubjectIconKey;
  weeklyGoalMinutes: number;
  updatedAt: string;
}

export interface StudyLog {
  id: string;
  date: string;
  subjectId: string;
  durationMinutes: number;
  focusScore: 1 | 2 | 3 | 4 | 5;
  moodLabel: string;
  note: string;
  source: 'manual' | 'timer' | 'quick-chip';
  createdAt: string;
  updatedAt: string;
  revision: number;
  deletedAt?: string | null;
}

export interface EventChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  title: string;
  category: 'study' | 'life' | 'creative' | 'rest';
  color: string;
  completed: boolean;
  notes: string;
  checklist: EventChecklistItem[];
  createdAt: string;
  updatedAt: string;
  revision: number;
  deletedAt?: string | null;
}

export type SyncEntityType = 'post' | 'event' | 'studyLog' | 'subject' | 'theme';

export interface SyncOutboxItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  action: 'upsert' | 'delete';
  timestamp: string;
  summary: string;
}

export interface SyncConflict {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  label: string;
  localSummary: string;
  remoteSummary: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  localPayload: unknown;
  remotePayload: unknown;
}

export interface SyncHistoryEntry {
  id: string;
  timestamp: string;
  provider: 'google-drive' | 'demo-cloud' | 'local-backup';
  direction: 'push' | 'pull' | 'bidirectional';
  pushedCount: number;
  pulledCount: number;
  conflictsCount: number;
  note: string;
}

export interface SyncSnapshot {
  version: number;
  exportedAt: string;
  deviceId: string;
  posts: BlogPost[];
  events: CalendarEvent[];
  studyLogs: StudyLog[];
  subjects: Subject[];
  theme: ThemeConfig;
}

export interface GoogleUserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  mode: 'google-oauth' | 'demo-account';
  connectedAt: string;
}

export type SyncStatus =
  | 'local-only'
  | 'offline-queued'
  | 'syncing'
  | 'synced'
  | 'conflict'
  | 'error';

export interface WeatherAtmosphere {
  locationName: string;
  temperatureC: number;
  weatherCode: number;
  description: string;
  isDay: boolean;
  fetchedAt: string;
  fromCache: boolean;
}

export type ContextActionIconKey = 'read' | 'edit' | 'bookmark' | 'export' | 'delete';

export interface ContextMenuTarget {
  x: number;
  y: number;
  title: string;
  actions: Array<{
    id: string;
    label: string;
    iconKey?: ContextActionIconKey;
    destructive?: boolean;
    onSelect: () => void;
  }>;
}

export interface DesktopBridge {
  isDesktop: boolean;
  platform: string;
  setLiquidGlass: (enabled: boolean, polarity: 'light' | 'dark') => Promise<void>;
  notify: (title: string, body: string) => Promise<void>;
  saveVaultBackup: (jsonContent: string) => Promise<{ ok: boolean; path?: string }>;
  loadLatestVaultBackup: () => Promise<{ ok: boolean; content?: string; path?: string }>;
  openExternal: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    asobibaDesktop?: DesktopBridge;
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string; expires_in?: number }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
          revoke: (token: string, done: () => void) => void;
        };
      };
    };
  }
}
