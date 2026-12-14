import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AppTab,
  BlogPost,
  CalendarEvent,
  ContextMenuTarget,
  GoogleUserProfile,
  StickerKey,
  StudyLog,
  Subject,
  SyncConflict,
  SyncHistoryEntry,
  SyncOutboxItem,
  SyncSnapshot,
  SyncStatus,
  ThemeConfig,
  WeatherAtmosphere,
} from '../types';
import {
  DEFAULT_THEME,
  SEED_EVENTS,
  SEED_POSTS,
  SEED_STUDY_LOGS,
  SEED_SUBJECTS,
  formatDateISO,
} from '../data/seedData';
import {
  appendSyncHistory,
  clearOutbox,
  enqueueOutbox,
  loadAllLocalState,
  putEntity,
  putMeta,
  replaceAllSyncedData,
} from '../storage/localDb';
import { applyConflictResolution, mergeSnapshots } from '../sync/syncEngine';
import {
  getCachedGoogleToken,
  readGoogleDriveSnapshot,
  signInWithGoogleOAuth,
  signOutGoogleOAuth,
  writeGoogleDriveSnapshot,
} from '../sync/googleDriveProvider';
import {
  createDemoGoogleProfile,
  readDemoCloudSnapshot,
  simulateRemoteDeviceEdit,
  writeDemoCloudSnapshot,
} from '../sync/demoCloudProvider';
import { fetchOnlineWeather, getCachedWeather } from '../sync/onlineServices';
import { useSoundEffects } from '../hooks/useSoundEffects';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

export interface StudyTimerState {
  mode: 'pomodoro-25' | 'pomodoro-50' | 'stopwatch';
  running: boolean;
  elapsedSeconds: number;
  targetSeconds: number;
  subjectId: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppContextValue {
  ready: boolean;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  posts: BlogPost[];
  events: CalendarEvent[];
  studyLogs: StudyLog[];
  subjects: Subject[];
  theme: ThemeConfig;
  outbox: SyncOutboxItem[];
  history: SyncHistoryEntry[];
  conflicts: SyncConflict[];
  user: GoogleUserProfile | null;
  googleClientId: string;
  setGoogleClientId: (id: string) => void;
  lastSyncedAt: string | null;
  browserOnline: boolean;
  simulateOffline: boolean;
  setSimulateOffline: (val: boolean) => void;
  effectiveOnline: boolean;
  syncStatus: SyncStatus;
  weather: WeatherAtmosphere | null;
  refreshWeather: () => Promise<void>;
  controlCenterOpen: boolean;
  setControlCenterOpen: (open: boolean) => void;
  islandExpanded: boolean;
  setIslandExpanded: (open: boolean) => void;
  contextMenu: ContextMenuTarget | null;
  setContextMenu: (menu: ContextMenuTarget | null) => void;
  sheetOpenCount: number;
  registerSheetOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  // Theme actions
  updateTheme: (patch: Partial<ThemeConfig>) => void;
  toggleLiquidGlass: () => void;
  resetTheme: () => void;
  // Blog actions
  savePost: (post: Omit<BlogPost, 'revision'> & { revision?: number }) => void;
  deletePost: (postId: string) => void;
  reactToPost: (postId: string, sticker: StickerKey) => void;
  togglePostBookmark: (postId: string) => void;
  // Calendar & Study actions
  saveEvent: (evt: Omit<CalendarEvent, 'revision'> & { revision?: number }) => void;
  deleteEvent: (eventId: string) => void;
  toggleEventComplete: (eventId: string) => void;
  moveEventDate: (eventId: string, newDate: string) => void;
  addStudyLog: (log: Omit<StudyLog, 'id' | 'createdAt' | 'updatedAt' | 'revision'>) => void;
  deleteStudyLog: (logId: string) => void;
  addSubject: (sub: Omit<Subject, 'id' | 'updatedAt'>) => void;
  // Study Timer + Sound
  timer: StudyTimerState;
  setTimerMode: (mode: StudyTimerState['mode']) => void;
  setTimerSubject: (subjectId: string) => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  saveTimerToCalendar: () => void;
  playSound: (kind: 'tap' | 'pop' | 'toggleOn' | 'toggleOff' | 'chime' | 'sticker') => void;
  ambientPlaying: boolean;
  toggleAmbient: () => void;
  // Sync & Google Account actions
  connectDemoGoogle: () => Promise<void>;
  connectGoogleOAuth: (clientId: string) => Promise<void>;
  disconnectGoogle: () => void;
  syncNow: () => Promise<void>;
  resolveSyncConflict: (conflictId: string, choice: 'local' | 'remote' | 'keep-both') => Promise<void>;
  triggerConflictSimulation: () => Promise<void>;
  exportSnapshotJson: () => SyncSnapshot;
  importSnapshotJson: (snapshot: SyncSnapshot) => Promise<void>;
  // PWA Install
  canInstallPWA: boolean;
  isStandalonePWA: boolean;
  installPWA: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(true);
  const [activeTab, setActiveTabState] = useState<AppTab>(() => {
    if (typeof window === 'undefined') return 'blog';
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param === 'blog' || param === 'calendar' || param === 'studio' || param === 'sync') {
      return param;
    }
    return 'blog';
  });

  const [posts, setPosts] = useState<BlogPost[]>(SEED_POSTS);
  const [events, setEvents] = useState<CalendarEvent[]>(SEED_EVENTS);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>(SEED_STUDY_LOGS);
  const [subjects, setSubjects] = useState<Subject[]>(SEED_SUBJECTS);
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [outbox, setOutbox] = useState<SyncOutboxItem[]>([]);
  const [history, setHistory] = useState<SyncHistoryEntry[]>([]);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [user, setUser] = useState<GoogleUserProfile | null>(null);
  const [googleClientId, setGoogleClientIdState] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [deviceId, setDeviceId] = useState('dev-local');

  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulateOffline, setSimulateOfflineState] = useState(false);
  const effectiveOnline = browserOnline && !simulateOffline;
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);

  const [weather, setWeather] = useState<WeatherAtmosphere | null>(null);
  const [controlCenterOpen, setControlCenterOpen] = useState(false);
  const [islandExpanded, setIslandExpanded] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [sheetOpenCount, setSheetOpenCount] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalonePWA, setIsStandalonePWA] = useState(false);

  const [timer, setTimer] = useState<StudyTimerState>({
    mode: 'pomodoro-25',
    running: false,
    elapsedSeconds: 0,
    targetSeconds: 25 * 60,
    subjectId: 'sub-code',
  });

  const { playSound, ambientPlaying, toggleAmbient } = useSoundEffects(theme.soundEffectsEnabled);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      playSound('tap');
      setActiveTabState(tab);
      setControlCenterOpen(false);
    },
    [playSound]
  );

  // Initial Load from IndexedDB
  useEffect(() => {
    let active = true;
    loadAllLocalState()
      .then((state) => {
        if (!active) return;
        setPosts(state.posts);
        setEvents(state.events);
        setStudyLogs(state.studyLogs);
        setSubjects(state.subjects);
        setTheme(state.theme);
        setOutbox(state.outbox);
        setHistory(state.history);
        setUser(state.user);
        setGoogleClientIdState(state.googleClientId);
        setLastSyncedAt(state.lastSyncedAt);
        setDeviceId(state.deviceId);
        if (state.subjects[0]) {
          setTimer((t) => ({ ...t, subjectId: state.subjects[0].id }));
        }
        setReady(true);
      })
      .catch((err) => {
        console.error('Failed to load IndexedDB state', err);
        setReady(true);
      });

    getCachedWeather()
      .then((cached) => {
        if (active && cached) setWeather(cached);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Browser online/offline & PWA install capture
  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const standalone =
      Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalonePWA(standalone);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  // Apply Theme & Liquid Glass tokens to DOM + Desktop vibrancy IPC
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.liquidGlass = theme.liquidGlass ? 'on' : 'off';
    root.dataset.glassPolarity = theme.glassPolarity;
    root.dataset.palette = theme.palette;
    root.dataset.fontPairing = theme.fontPairing;
    root.dataset.density = theme.density;
    root.dataset.sheetOpen = sheetOpenCount > 0 ? 'true' : 'false';

    root.style.setProperty('--radius-card', `${theme.cornerRadius}px`);
    root.style.setProperty('--glass-blur', `${theme.glassBlur}px`);
    root.style.setProperty('--glass-refraction', String(theme.glassRefraction));
    root.style.setProperty('--glass-specular', (theme.glassSpecular / 100).toFixed(2));
    root.style.setProperty('--glass-tint-opacity', theme.glassTintOpacity.toFixed(2));

    if (theme.customHue !== null) {
      root.style.setProperty('--accent-h', String(theme.customHue));
      root.style.setProperty('--accent-s', `${theme.customSaturation}%`);
    } else {
      root.style.removeProperty('--accent-h');
      root.style.removeProperty('--accent-s');
    }

    // Custom CSS sandbox
    let styleEl = document.getElementById('asobiba-user-custom-css') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'asobiba-user-custom-css';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = theme.customCss || '';

    // Desktop native Liquid Glass bridge
    if (window.asobibaDesktop?.isDesktop) {
      void window.asobibaDesktop.setLiquidGlass(theme.liquidGlass, theme.glassPolarity);
    }
  }, [theme, sheetOpenCount]);

  // Study Timer tick
  useEffect(() => {
    if (!timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.running) return prev;
        const nextSec = prev.elapsedSeconds + 1;
        if (prev.mode !== 'stopwatch' && nextSec >= prev.targetSeconds) {
          playSound('chime');
          if (window.asobibaDesktop?.isDesktop) {
            void window.asobibaDesktop.notify(
              'sooou`s vlog：集中タイマー完了',
              'おつかれさま。カレンダーに勉強記録を残しましょう。'
            );
          }
          pushToast('集中タイマー完了！「カレンダーに記録」から保存できます', 'success');
          return { ...prev, elapsedSeconds: prev.targetSeconds, running: false };
        }
        return { ...prev, elapsedSeconds: nextSec };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.running, playSound, pushToast]);

  const registerSheetOpen = useCallback((open: boolean) => {
    setSheetOpenCount((c) => Math.max(0, c + (open ? 1 : -1)));
  }, []);

  const recordOutbox = useCallback(
    async (
      entityType: SyncOutboxItem['entityType'],
      entityId: string,
      action: 'upsert' | 'delete',
      summary: string
    ) => {
      const item: SyncOutboxItem = {
        id: `${entityType}:${entityId}`,
        entityType,
        entityId,
        action,
        timestamp: new Date().toISOString(),
        summary,
      };
      setOutbox((prev) => [item, ...prev.filter((o) => o.id !== item.id)]);
      await enqueueOutbox(item);
    },
    []
  );

  // Theme mutations
  const updateTheme = useCallback(
    (patch: Partial<ThemeConfig>) => {
      setTheme((prev) => {
        const next: ThemeConfig = {
          ...prev,
          ...patch,
          scene3d: patch.scene3d
            ? { ...prev.scene3d, ...patch.scene3d }
            : prev.scene3d,
          updatedAt: new Date().toISOString(),
        };
        void putMeta('theme', next);
        void recordOutbox('theme', 'theme-active', 'upsert', `テーマ変更: ${next.name}`);
        return next;
      });
    },
    [recordOutbox]
  );

  const toggleLiquidGlass = useCallback(() => {
    setTheme((prev) => {
      const nextVal = !prev.liquidGlass;
      playSound(nextVal ? 'toggleOn' : 'toggleOff');
      const next: ThemeConfig = {
        ...prev,
        liquidGlass: nextVal,
        updatedAt: new Date().toISOString(),
      };
      void putMeta('theme', next);
      void recordOutbox('theme', 'theme-active', 'upsert', `リキッドグラス ${nextVal ? 'ON' : 'OFF'}`);
      return next;
    });
  }, [playSound, recordOutbox]);

  const resetTheme = useCallback(() => {
    const fresh: ThemeConfig = { ...DEFAULT_THEME, updatedAt: new Date().toISOString() };
    setTheme(fresh);
    void putMeta('theme', fresh);
    void recordOutbox('theme', 'theme-active', 'upsert', 'テーマを初期設定に戻す');
    pushToast('見た目・3D設定をデフォルトに戻しました', 'info');
  }, [pushToast, recordOutbox]);

  // Blog mutations
  const savePost = useCallback(
    (incoming: Omit<BlogPost, 'revision'> & { revision?: number }) => {
      const nowIso = new Date().toISOString();
      const words = Math.max(1, incoming.bodyMarkdown.trim().length);
      const readingMinutes = Math.max(1, Math.round(words / 420));
      setPosts((prev) => {
        const existing = prev.find((p) => p.id === incoming.id);
        const saved: BlogPost = {
          ...incoming,
          readingMinutes,
          updatedAt: nowIso,
          revision: (existing?.revision ?? incoming.revision ?? 0) + 1,
        };
        void putEntity('posts', saved);
        void recordOutbox('post', saved.id, 'upsert', `記事保存: ${saved.title}`);
        return [saved, ...prev.filter((p) => p.id !== saved.id)];
      });
      playSound('pop');
      pushToast(`「${incoming.title}」をローカルに保存しました`, 'success');
    },
    [playSound, pushToast, recordOutbox]
  );

  const deletePost = useCallback(
    (postId: string) => {
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const tomb: BlogPost = {
            ...p,
            deletedAt: nowIso,
            updatedAt: nowIso,
            revision: p.revision + 1,
          };
          void putEntity('posts', tomb);
          void recordOutbox('post', p.id, 'delete', `記事削除: ${p.title}`);
          return tomb;
        })
      );
      pushToast('記事をゴミ箱（同期削除）へ移動しました', 'info');
    },
    [pushToast, recordOutbox]
  );

  const reactToPost = useCallback(
    (postId: string, sticker: StickerKey) => {
      playSound('sticker');
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const next: BlogPost = {
            ...p,
            reactions: {
              ...p.reactions,
              [sticker]: (p.reactions[sticker] ?? 0) + 1,
            },
            updatedAt: nowIso,
            revision: p.revision + 1,
          };
          void putEntity('posts', next);
          void recordOutbox('post', next.id, 'upsert', `リアクション追加: ${p.title}`);
          return next;
        })
      );
    },
    [playSound, recordOutbox]
  );

  const togglePostBookmark = useCallback(
    (postId: string) => {
      playSound('pop');
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const next: BlogPost = {
            ...p,
            bookmarked: !p.bookmarked,
            updatedAt: nowIso,
            revision: p.revision + 1,
          };
          void putEntity('posts', next);
          void recordOutbox('post', next.id, 'upsert', `ブックマーク変更: ${p.title}`);
          return next;
        })
      );
    },
    [playSound, recordOutbox]
  );

  // Calendar Event & Study Log mutations
  const saveEvent = useCallback(
    (incoming: Omit<CalendarEvent, 'revision'> & { revision?: number }) => {
      const nowIso = new Date().toISOString();
      setEvents((prev) => {
        const existing = prev.find((e) => e.id === incoming.id);
        const saved: CalendarEvent = {
          ...incoming,
          updatedAt: nowIso,
          revision: (existing?.revision ?? incoming.revision ?? 0) + 1,
        };
        void putEntity('events', saved);
        void recordOutbox('event', saved.id, 'upsert', `予定: ${saved.title}`);
        return [saved, ...prev.filter((e) => e.id !== saved.id)].sort((a, b) =>
          `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)
        );
      });
      playSound('pop');
      pushToast(`予定「${incoming.title}」を保存しました`, 'success');
    },
    [playSound, pushToast, recordOutbox]
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      const nowIso = new Date().toISOString();
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== eventId) return e;
          const tomb: CalendarEvent = {
            ...e,
            deletedAt: nowIso,
            updatedAt: nowIso,
            revision: e.revision + 1,
          };
          void putEntity('events', tomb);
          void recordOutbox('event', e.id, 'delete', `予定削除: ${e.title}`);
          return tomb;
        })
      );
    },
    [recordOutbox]
  );

  const toggleEventComplete = useCallback(
    (eventId: string) => {
      playSound('pop');
      const nowIso = new Date().toISOString();
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== eventId) return e;
          const next: CalendarEvent = {
            ...e,
            completed: !e.completed,
            updatedAt: nowIso,
            revision: e.revision + 1,
          };
          void putEntity('events', next);
          void recordOutbox('event', next.id, 'upsert', `予定完了切替: ${e.title}`);
          return next;
        })
      );
    },
    [playSound, recordOutbox]
  );

  const moveEventDate = useCallback(
    (eventId: string, newDate: string) => {
      playSound('pop');
      const nowIso = new Date().toISOString();
      setEvents((prev) =>
        prev.map((e) => {
          if (e.id !== eventId) return e;
          const next: CalendarEvent = {
            ...e,
            date: newDate,
            updatedAt: nowIso,
            revision: e.revision + 1,
          };
          void putEntity('events', next);
          void recordOutbox('event', next.id, 'upsert', `予定移動(${newDate}): ${e.title}`);
          return next;
        })
      );
      pushToast(`${newDate} に予定を移動しました`, 'info');
    },
    [playSound, pushToast, recordOutbox]
  );

  const addStudyLog = useCallback(
    (incoming: Omit<StudyLog, 'id' | 'createdAt' | 'updatedAt' | 'revision'>) => {
      const nowIso = new Date().toISOString();
      const created: StudyLog = {
        ...incoming,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: nowIso,
        updatedAt: nowIso,
        revision: 1,
      };
      setStudyLogs((prev) => [created, ...prev]);
      void putEntity('studyLogs', created);
      void recordOutbox(
        'studyLog',
        created.id,
        'upsert',
        `勉強 ${created.durationMinutes}分 (${created.date})`
      );
      playSound('sticker');
      pushToast(`勉強記録 +${created.durationMinutes}分 を保存しました`, 'success');
    },
    [playSound, pushToast, recordOutbox]
  );

  const deleteStudyLog = useCallback(
    (logId: string) => {
      const nowIso = new Date().toISOString();
      setStudyLogs((prev) =>
        prev.map((l) => {
          if (l.id !== logId) return l;
          const tomb: StudyLog = {
            ...l,
            deletedAt: nowIso,
            updatedAt: nowIso,
            revision: l.revision + 1,
          };
          void putEntity('studyLogs', tomb);
          void recordOutbox('studyLog', l.id, 'delete', `勉強記録削除 (${l.date})`);
          return tomb;
        })
      );
    },
    [recordOutbox]
  );

  const addSubject = useCallback(
    (sub: Omit<Subject, 'id' | 'updatedAt'>) => {
      const created: Subject = {
        ...sub,
        id: `sub-${Date.now().toString(36)}`,
        updatedAt: new Date().toISOString(),
      };
      setSubjects((prev) => [...prev, created]);
      void putEntity('subjects', created);
      void recordOutbox('subject', created.id, 'upsert', `科目追加: ${created.name}`);
      pushToast(`科目「${created.name}」を追加しました`, 'success');
    },
    [pushToast, recordOutbox]
  );

  // Study Timer Controls
  const setTimerMode = useCallback((mode: StudyTimerState['mode']) => {
    const targetSeconds =
      mode === 'pomodoro-25' ? 25 * 60 : mode === 'pomodoro-50' ? 50 * 60 : 60 * 60;
    setTimer((prev) => ({
      ...prev,
      mode,
      running: false,
      elapsedSeconds: 0,
      targetSeconds,
    }));
  }, []);

  const setTimerSubject = useCallback((subjectId: string) => {
    setTimer((prev) => ({ ...prev, subjectId }));
  }, []);

  const toggleTimerRunning = useCallback(() => {
    setTimer((prev) => {
      const nextRun = !prev.running;
      playSound(nextRun ? 'toggleOn' : 'toggleOff');
      return { ...prev, running: nextRun };
    });
  }, [playSound]);

  const resetTimer = useCallback(() => {
    setTimer((prev) => ({ ...prev, running: false, elapsedSeconds: 0 }));
  }, []);

  const saveTimerToCalendar = useCallback(() => {
    const mins = Math.max(1, Math.round(timer.elapsedSeconds / 60));
    addStudyLog({
      date: formatDateISO(new Date()),
      subjectId: timer.subjectId,
      durationMinutes: mins,
      focusScore: mins >= 25 ? 5 : 4,
      moodLabel: 'タイマー集中',
      note: '集中タイマーからワンタップ記録',
      source: 'timer',
    });
    setTimer((prev) => ({ ...prev, running: false, elapsedSeconds: 0 }));
  }, [addStudyLog, timer.elapsedSeconds, timer.subjectId]);

  // Snapshot builder
  const buildLocalSnapshot = useCallback(
    (): SyncSnapshot => ({
      version: 1,
      exportedAt: new Date().toISOString(),
      deviceId,
      posts,
      events,
      studyLogs,
      subjects,
      theme,
    }),
    [deviceId, events, posts, studyLogs, subjects, theme]
  );

  // Online Weather
  const refreshWeather = useCallback(async () => {
    if (!effectiveOnline) {
      pushToast('オフライン中のため天気予報の更新はできません（キャッシュ表示中）', 'warning');
      return;
    }
    try {
      const fresh = await fetchOnlineWeather();
      setWeather(fresh);
      pushToast('オンライン天気と空気感を更新しました', 'info');
    } catch {
      pushToast('天気情報の取得に失敗しました', 'warning');
    }
  }, [effectiveOnline, pushToast]);

  useEffect(() => {
    if (ready && effectiveOnline && !weather) {
      void fetchOnlineWeather()
        .then((w) => setWeather(w))
        .catch(() => {});
    }
  }, [ready, effectiveOnline, weather]);

  // Google Client ID setter
  const setGoogleClientId = useCallback((id: string) => {
    setGoogleClientIdState(id);
    void putMeta('googleClientId', id);
  }, []);

  // Bidirectional Cloud Sync
  const syncNow = useCallback(async () => {
    if (!user) {
      pushToast('先に同期タブでGoogleアカウント（またはデモアカウント）を連携してください', 'warning');
      return;
    }
    if (!effectiveOnline) {
      pushToast('現在オフラインのため変更はローカルキューに待機しています', 'warning');
      return;
    }

    setIsSyncing(true);
    setSyncError(false);

    try {
      const localSnap = buildLocalSnapshot();
      let remoteSnap: SyncSnapshot | null = null;
      let provider: SyncHistoryEntry['provider'] = 'demo-cloud';
      let googleToken: string | null = null;

      if (user.mode === 'google-oauth') {
        provider = 'google-drive';
        googleToken = getCachedGoogleToken();
        if (!googleToken) {
          const auth = await signInWithGoogleOAuth(googleClientId);
          googleToken = auth.token;
          setUser(auth.profile);
          await putMeta('googleUser', auth.profile);
        }
        remoteSnap = await readGoogleDriveSnapshot(googleToken);
      } else {
        provider = 'demo-cloud';
        remoteSnap = readDemoCloudSnapshot();
      }

      const mergeResult = mergeSnapshots(localSnap, remoteSnap, outbox, lastSyncedAt);

      if (mergeResult.conflicts.length > 0) {
        setConflicts(mergeResult.conflicts);
        setIsSyncing(false);
        pushToast(`${mergeResult.conflicts.length}件の同期競合が見つかりました。解決してください`, 'warning');
        return;
      }

      await replaceAllSyncedData(mergeResult.merged);
      setPosts(mergeResult.merged.posts);
      setEvents(mergeResult.merged.events);
      setStudyLogs(mergeResult.merged.studyLogs);
      setSubjects(mergeResult.merged.subjects);
      setTheme(mergeResult.merged.theme);

      if (provider === 'google-drive' && googleToken) {
        await writeGoogleDriveSnapshot(googleToken, mergeResult.merged);
      } else {
        writeDemoCloudSnapshot(mergeResult.merged);
      }

      const syncedIso = new Date().toISOString();
      await clearOutbox();
      setOutbox([]);
      setLastSyncedAt(syncedIso);
      await putMeta('lastSyncedAt', syncedIso);
      await putMeta('lastSyncedSnapshot', mergeResult.merged);

      const entry: SyncHistoryEntry = {
        id: `sync-${Date.now()}`,
        timestamp: syncedIso,
        provider,
        direction: 'bidirectional',
        pushedCount: mergeResult.pushedCount,
        pulledCount: mergeResult.pulledCount,
        conflictsCount: 0,
        note: `送信 ${mergeResult.pushedCount}件 / 受信 ${mergeResult.pulledCount}件`,
      };
      await appendSyncHistory(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 20));
      playSound('pop');
      pushToast(`同期完了（送信 ${mergeResult.pushedCount} / 受信 ${mergeResult.pulledCount}）`, 'success');
    } catch (err) {
      setSyncError(true);
      const msg = err instanceof Error ? err.message : '同期エラーが発生しました';
      pushToast(msg, 'warning');
    } finally {
      setIsSyncing(false);
    }
  }, [buildLocalSnapshot, effectiveOnline, googleClientId, lastSyncedAt, outbox, playSound, pushToast, user]);

  // Auto-sync when returning online with connected user and pending outbox
  const prevEffectiveOnline = useRef(effectiveOnline);
  useEffect(() => {
    if (!prevEffectiveOnline.current && effectiveOnline && user && outbox.length > 0) {
      void syncNow();
    }
    prevEffectiveOnline.current = effectiveOnline;
  }, [effectiveOnline, outbox.length, syncNow, user]);

  const connectDemoGoogle = useCallback(async () => {
    const profile = createDemoGoogleProfile();
    setUser(profile);
    await putMeta('googleUser', profile);
    playSound('toggleOn');
    pushToast('デモGoogleアカウントで連携しました！双方向同期を試せます', 'success');
  }, [playSound, pushToast]);

  const connectGoogleOAuth = useCallback(
    async (clientId: string) => {
      if (!effectiveOnline) {
        pushToast('Googleログインにはオンライン接続が必要です', 'warning');
        return;
      }
      try {
        setGoogleClientIdState(clientId);
        await putMeta('googleClientId', clientId);
        const { profile } = await signInWithGoogleOAuth(clientId);
        setUser(profile);
        await putMeta('googleUser', profile);
        playSound('toggleOn');
        pushToast(`${profile.email} でGoogle連携しました`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Googleログインに失敗しました';
        pushToast(msg, 'warning');
      }
    },
    [effectiveOnline, playSound, pushToast]
  );

  const disconnectGoogle = useCallback(() => {
    signOutGoogleOAuth();
    setUser(null);
    setConflicts([]);
    void putMeta('googleUser', null);
    playSound('toggleOff');
    pushToast('Googleアカウント連携を解除しました（ローカルデータは安全に保持されます）', 'info');
  }, [playSound, pushToast]);

  const resolveSyncConflict = useCallback(
    async (conflictId: string, choice: 'local' | 'remote' | 'keep-both') => {
      const target = conflicts.find((c) => c.id === conflictId);
      if (!target) return;

      const updatedSnap = applyConflictResolution(buildLocalSnapshot(), target, choice);
      await replaceAllSyncedData(updatedSnap);
      setPosts(updatedSnap.posts);
      setEvents(updatedSnap.events);
      setStudyLogs(updatedSnap.studyLogs);
      setSubjects(updatedSnap.subjects);
      setTheme(updatedSnap.theme);

      const remaining = conflicts.filter((c) => c.id !== conflictId);
      setConflicts(remaining);

      if (remaining.length === 0 && user && effectiveOnline) {
        if (user.mode === 'demo-account') {
          writeDemoCloudSnapshot(updatedSnap);
        } else {
          const tok = getCachedGoogleToken();
          if (tok) await writeGoogleDriveSnapshot(tok, updatedSnap);
        }
        await clearOutbox();
        setOutbox([]);
        const syncedIso = new Date().toISOString();
        setLastSyncedAt(syncedIso);
        await putMeta('lastSyncedAt', syncedIso);
        pushToast('すべての競合を解決し、クラウドと一致させました！', 'success');
      }
    },
    [buildLocalSnapshot, conflicts, effectiveOnline, pushToast, user]
  );

  const triggerConflictSimulation = useCallback(async () => {
    if (!user || user.mode !== 'demo-account') {
      await connectDemoGoogle();
    }
    const localSnap = buildLocalSnapshot();
    simulateRemoteDeviceEdit(localSnap);
    if (localSnap.posts[0]) {
      const first = localSnap.posts[0];
      const editedLocal: BlogPost = {
        ...first,
        subtitle: '【ローカル編集】手元の端末でも同時に編集した状態',
        updatedAt: new Date().toISOString(),
        revision: first.revision + 1,
      };
      await putEntity('posts', editedLocal);
      setPosts((prev) => [editedLocal, ...prev.filter((p) => p.id !== editedLocal.id)]);
      await recordOutbox('post', editedLocal.id, 'upsert', `記事ローカル編集: ${editedLocal.title}`);
    }
    pushToast('別端末(iPad)での同時編集をクラウドに作成しました。「今すぐ同期」を押すと競合解決を体験できます', 'info');
  }, [buildLocalSnapshot, connectDemoGoogle, pushToast, recordOutbox, user]);

  const importSnapshotJson = useCallback(
    async (snapshot: SyncSnapshot) => {
      await replaceAllSyncedData(snapshot);
      setPosts(snapshot.posts);
      setEvents(snapshot.events);
      setStudyLogs(snapshot.studyLogs);
      setSubjects(snapshot.subjects);
      setTheme({ ...DEFAULT_THEME, ...snapshot.theme });
      pushToast('JSONバックアップからローカルデータを復元しました', 'success');
    },
    [pushToast]
  );

  const installPWA = useCallback(async (): Promise<boolean> => {
    if (!deferredInstallPrompt) return false;
    await deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredInstallPrompt(null);
      pushToast('ホーム画面／アプリとしてインストールしました！', 'success');
      return true;
    }
    return false;
  }, [deferredInstallPrompt, pushToast]);

  const syncStatus: SyncStatus = useMemo(() => {
    if (conflicts.length > 0) return 'conflict';
    if (isSyncing) return 'syncing';
    if (syncError) return 'error';
    if (!user) return 'local-only';
    if (!effectiveOnline || outbox.length > 0) return 'offline-queued';
    return 'synced';
  }, [conflicts.length, effectiveOnline, isSyncing, outbox.length, syncError, user]);

  const value: AppContextValue = {
    ready,
    activeTab,
    setActiveTab,
    posts,
    events,
    studyLogs,
    subjects,
    theme,
    outbox,
    history,
    conflicts,
    user,
    googleClientId,
    setGoogleClientId,
    lastSyncedAt,
    browserOnline,
    simulateOffline,
    setSimulateOffline: setSimulateOfflineState,
    effectiveOnline,
    syncStatus,
    weather,
    refreshWeather,
    controlCenterOpen,
    setControlCenterOpen,
    islandExpanded,
    setIslandExpanded,
    contextMenu,
    setContextMenu,
    sheetOpenCount,
    registerSheetOpen,
    toasts,
    pushToast,
    updateTheme,
    toggleLiquidGlass,
    resetTheme,
    savePost,
    deletePost,
    reactToPost,
    togglePostBookmark,
    saveEvent,
    deleteEvent,
    toggleEventComplete,
    moveEventDate,
    addStudyLog,
    deleteStudyLog,
    addSubject,
    timer,
    setTimerMode,
    setTimerSubject,
    toggleTimerRunning,
    resetTimer,
    saveTimerToCalendar,
    playSound,
    ambientPlaying,
    toggleAmbient,
    connectDemoGoogle,
    connectGoogleOAuth,
    disconnectGoogle,
    syncNow,
    resolveSyncConflict,
    triggerConflictSimulation,
    exportSnapshotJson: buildLocalSnapshot,
    importSnapshotJson,
    canInstallPWA: Boolean(deferredInstallPrompt),
    isStandalonePWA,
    installPWA,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
