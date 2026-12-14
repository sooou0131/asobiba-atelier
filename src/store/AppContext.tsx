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
  AuthorProfile,
  BlogPost,
  ContextMenuTarget,
  GoogleUserProfile,
  LightboxImageItem,
  StickerKey,
  SyncConflict,
  SyncHistoryEntry,
  SyncOutboxItem,
  SyncSnapshot,
  SyncStatus,
  ThemeConfig,
  WeatherAtmosphere,
} from '../types';
import {
  DEFAULT_AUTHOR_PROFILE,
  DEFAULT_THEME,
  SEED_POSTS,
} from '../data/seedData';
import {
  appendSyncHistory,
  clearOutbox,
  enqueueOutbox,
  loadAllLocalState,
  putMeta,
  putPost,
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

export interface LightboxState {
  open: boolean;
  scope: 'all' | 'post';
  postId: string | null;
  index: number;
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
  allMediaItems: LightboxImageItem[];
  theme: ThemeConfig;
  authorProfile: AuthorProfile;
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
  avatarEditorOpen: boolean;
  setAvatarEditorOpen: (open: boolean) => void;
  composeOpen: boolean;
  setComposeOpen: (open: boolean) => void;
  lightbox: LightboxState;
  openLightbox: (scope: 'all' | 'post', index?: number, postId?: string | null) => void;
  closeLightbox: () => void;
  setLightboxIndex: (idx: number) => void;
  setLightboxScope: (scope: 'all' | 'post') => void;
  contextMenu: ContextMenuTarget | null;
  setContextMenu: (menu: ContextMenuTarget | null) => void;
  sheetOpenCount: number;
  registerSheetOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  // Theme & Profile actions
  updateTheme: (patch: Partial<ThemeConfig>) => void;
  toggleLiquidGlass: () => void;
  resetTheme: () => void;
  updateAuthorProfile: (patch: Partial<AuthorProfile>) => void;
  // Blog actions
  savePost: (post: Omit<BlogPost, 'revision'> & { revision?: number }) => void;
  deletePost: (postId: string) => void;
  reactToPost: (postId: string, sticker: StickerKey) => void;
  togglePostBookmark: (postId: string) => void;
  togglePinPost: (postId: string) => void;
  addReplyToPost: (postId: string, body: string) => void;
  // Sound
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
    if (param === 'blog' || param === 'studio' || param === 'sync') {
      return param;
    }
    return 'blog';
  });

  const [posts, setPosts] = useState<BlogPost[]>(SEED_POSTS);
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [authorProfile, setAuthorProfile] = useState<AuthorProfile>(DEFAULT_AUTHOR_PROFILE);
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
  const [avatarEditorOpen, setAvatarEditorOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxState>({
    open: false,
    scope: 'all',
    postId: null,
    index: 0,
  });

  const [contextMenu, setContextMenu] = useState<ContextMenuTarget | null>(null);
  const [sheetOpenCount, setSheetOpenCount] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalonePWA, setIsStandalonePWA] = useState(false);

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

  // Hydrate IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadAllLocalState()
      .then((state) => {
        if (!active) return;
        setPosts(state.posts);
        setTheme(state.theme);
        setAuthorProfile(state.profile);
        setOutbox(state.outbox);
        setHistory(state.history);
        setUser(state.user);
        setGoogleClientIdState(state.googleClientId);
        setLastSyncedAt(state.lastSyncedAt);
        setDeviceId(state.deviceId);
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

    let styleEl = document.getElementById('asobiba-user-custom-css') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'asobiba-user-custom-css';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = theme.customCss || '';

    if (window.asobibaDesktop?.isDesktop) {
      void window.asobibaDesktop.setLiquidGlass(theme.liquidGlass, theme.glassPolarity);
    }
  }, [theme, sheetOpenCount]);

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

  const allMediaItems = useMemo<LightboxImageItem[]>(() => {
    const items: LightboxImageItem[] = [];
    for (const post of posts) {
      if (post.deletedAt) continue;
      for (const img of post.images ?? []) {
        items.push({
          id: `${post.id}:${img.id}`,
          url: img.url,
          caption: img.caption || post.title,
          postId: post.id,
          postTitle: post.title,
          postCreatedAt: post.createdAt,
        });
      }
    }
    return items;
  }, [posts]);

  const openLightbox = useCallback(
    (scope: 'all' | 'post', index = 0, postId: string | null = null) => {
      playSound('tap');
      setLightbox({ open: true, scope, postId, index });
    },
    [playSound]
  );

  const closeLightbox = useCallback(() => {
    setLightbox((prev) => ({ ...prev, open: false }));
  }, []);

  const setLightboxIndex = useCallback((index: number) => {
    setLightbox((prev) => ({ ...prev, index }));
  }, []);

  const setLightboxScope = useCallback((scope: 'all' | 'post') => {
    setLightbox((prev) => ({ ...prev, scope, index: 0 }));
  }, []);

  // Theme & Profile mutations
  const updateTheme = useCallback(
    (patch: Partial<ThemeConfig>) => {
      setTheme((prev) => {
        const next: ThemeConfig = {
          ...prev,
          ...patch,
          scene3d: patch.scene3d ? { ...prev.scene3d, ...patch.scene3d } : prev.scene3d,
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

  const updateAuthorProfile = useCallback(
    (patch: Partial<AuthorProfile>) => {
      setAuthorProfile((prev) => {
        const next: AuthorProfile = {
          ...prev,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        void putMeta('authorProfile', next);
        void recordOutbox('profile', 'author-profile', 'upsert', `アイコン・プロフィール更新: ${next.displayName}`);
        return next;
      });
      playSound('pop');
      pushToast('アイコン・プロフィールを更新しました', 'success');
    },
    [playSound, pushToast, recordOutbox]
  );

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
          images: incoming.images ?? [],
          replies: incoming.replies ?? existing?.replies ?? [],
          readingMinutes,
          updatedAt: nowIso,
          revision: (existing?.revision ?? incoming.revision ?? 0) + 1,
        };
        void putPost(saved);
        void recordOutbox('post', saved.id, 'upsert', `ポスト保存: ${saved.title}`);
        const rest = prev.filter((p) => p.id !== saved.id);
        return [saved, ...rest].sort((a, b) => {
          if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        });
      });
      playSound('pop');
      pushToast(`「${incoming.title}」を投稿しました`, 'success');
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
          void putPost(tomb);
          void recordOutbox('post', p.id, 'delete', `ポスト削除: ${p.title}`);
          return tomb;
        })
      );
      pushToast('ポストを削除しました', 'info');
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
          void putPost(next);
          void recordOutbox('post', next.id, 'upsert', `リアクション: ${p.title}`);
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
          void putPost(next);
          void recordOutbox('post', next.id, 'upsert', `ブックマーク切替: ${p.title}`);
          return next;
        })
      );
    },
    [playSound, recordOutbox]
  );

  const togglePinPost = useCallback(
    (postId: string) => {
      playSound('pop');
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev
          .map((p) => {
            if (p.id !== postId) return p;
            const next: BlogPost = {
              ...p,
              pinned: !p.pinned,
              updatedAt: nowIso,
              revision: p.revision + 1,
            };
            void putPost(next);
            void recordOutbox('post', next.id, 'upsert', `固定切替: ${p.title}`);
            return next;
          })
          .sort((a, b) => {
            if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
            return b.updatedAt.localeCompare(a.updatedAt);
          })
      );
    },
    [playSound, recordOutbox]
  );

  const addReplyToPost = useCallback(
    (postId: string, body: string) => {
      const clean = body.trim();
      if (!clean) return;
      playSound('pop');
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const next: BlogPost = {
            ...p,
            replies: [
              ...p.replies,
              { id: `rep-${Date.now().toString(36)}`, body: clean, createdAt: nowIso },
            ],
            updatedAt: nowIso,
            revision: p.revision + 1,
          };
          void putPost(next);
          void recordOutbox('post', next.id, 'upsert', `返信追加: ${p.title}`);
          return next;
        })
      );
      pushToast('スレッド返信を追加しました', 'success');
    },
    [playSound, pushToast, recordOutbox]
  );

  const buildLocalSnapshot = useCallback(
    (): SyncSnapshot => ({
      version: 2,
      exportedAt: new Date().toISOString(),
      deviceId,
      posts,
      theme,
      profile: authorProfile,
    }),
    [authorProfile, deviceId, posts, theme]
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
      pushToast('オンライン天気を更新しました', 'info');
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

  const setGoogleClientId = useCallback((id: string) => {
    setGoogleClientIdState(id);
    void putMeta('googleClientId', id);
  }, []);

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
      setTheme(mergeResult.merged.theme);
      if (mergeResult.merged.profile) {
        setAuthorProfile(mergeResult.merged.profile);
      }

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
    pushToast('デモGoogleアカウントで連携しました', 'success');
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
    pushToast('Googleアカウント連携を解除しました（ローカルデータは保持されます）', 'info');
  }, [playSound, pushToast]);

  const resolveSyncConflict = useCallback(
    async (conflictId: string, choice: 'local' | 'remote' | 'keep-both') => {
      const target = conflicts.find((c) => c.id === conflictId);
      if (!target) return;

      const updatedSnap = applyConflictResolution(buildLocalSnapshot(), target, choice);
      await replaceAllSyncedData(updatedSnap);
      setPosts(updatedSnap.posts);
      setTheme(updatedSnap.theme);
      if (updatedSnap.profile) setAuthorProfile(updatedSnap.profile);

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
        pushToast('すべての競合を解決し、クラウドと一致させました', 'success');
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
      await putPost(editedLocal);
      setPosts((prev) => [editedLocal, ...prev.filter((p) => p.id !== editedLocal.id)]);
      await recordOutbox('post', editedLocal.id, 'upsert', `ローカル編集: ${editedLocal.title}`);
    }
    pushToast('別端末での同時編集をクラウドに作成しました。「今すぐ双方向同期」で競合解決を確認できます', 'info');
  }, [buildLocalSnapshot, connectDemoGoogle, pushToast, recordOutbox, user]);

  const importSnapshotJson = useCallback(
    async (snapshot: SyncSnapshot) => {
      await replaceAllSyncedData(snapshot);
      setPosts(snapshot.posts);
      setTheme({ ...DEFAULT_THEME, ...snapshot.theme });
      if (snapshot.profile) setAuthorProfile({ ...DEFAULT_AUTHOR_PROFILE, ...snapshot.profile });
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
      pushToast('ホーム画面／アプリとしてインストールしました', 'success');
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
    allMediaItems,
    theme,
    authorProfile,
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
    avatarEditorOpen,
    setAvatarEditorOpen,
    composeOpen,
    setComposeOpen,
    lightbox,
    openLightbox,
    closeLightbox,
    setLightboxIndex,
    setLightboxScope,
    contextMenu,
    setContextMenu,
    sheetOpenCount,
    registerSheetOpen,
    toasts,
    pushToast,
    updateTheme,
    toggleLiquidGlass,
    resetTheme,
    updateAuthorProfile,
    savePost,
    deletePost,
    reactToPost,
    togglePostBookmark,
    togglePinPost,
    addReplyToPost,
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
