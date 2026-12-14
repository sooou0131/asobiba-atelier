import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cloud, CloudOff, SlidersHorizontal, Sparkles } from 'lucide-react';
import { AppProvider, useApp } from './store/AppContext';
import { useViewportRegime } from './hooks/useViewportRegime';
import { usePointerSpecular } from './hooks/usePointerSpecular';
import { GlassFilters } from './components/glass/GlassFilters';
import { DynamicIsland } from './components/glass/DynamicIsland';
import { ControlCenter } from './components/glass/ControlCenter';
import { ContextMenu } from './components/glass/ContextMenu';
import { BackgroundStage } from './components/canvas/BackgroundStage';
import { MorphingNav } from './components/nav/MorphingNav';
import { BlogWorkspace } from './components/blog/BlogWorkspace';
import { MediaLightbox } from './components/blog/MediaLightbox';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { SyncWorkspace } from './components/sync/SyncWorkspace';
import { AvatarEditorSheet } from './components/profile/AvatarEditorSheet';

const AtelierShell: React.FC = () => {
  const {
    ready,
    activeTab,
    setActiveTab,
    theme,
    authorProfile,
    setAvatarEditorOpen,
    toggleLiquidGlass,
    controlCenterOpen,
    setControlCenterOpen,
    effectiveOnline,
    outbox,
    toasts,
    playSound,
  } = useApp();

  const { aspectRatio, regime } = useViewportRegime();
  usePointerSpecular(theme.liquidGlass);

  useEffect(() => {
    document.documentElement.setAttribute('data-regime', regime);
  }, [regime]);

  return (
    <div className="app-root" data-regime={regime}>
      <GlassFilters refraction={theme.glassRefraction} />
      <BackgroundStage />
      <div className="paper-grain-overlay" aria-hidden="true" />

      <div className="app-stage-shell">
        {/* Top Floating HUD Bar */}
        <header className="top-hud-bar">
          <button
            id="hud-brand-avatar-btn"
            type="button"
            className="hud-brand-pill surface-card glass-capsule"
            onClick={() => setAvatarEditorOpen(true)}
            title="アイコンとプロフィールを編集"
            style={{ textAlign: 'left' }}
          >
            <img
              src={authorProfile.avatarUrl}
              alt={authorProfile.displayName}
              className={`hud-brand-icon avatar-img avatar-frame-${authorProfile.avatarFrame}`}
            />
            <div className="hud-brand-text">
              <span className="hud-brand-title">{authorProfile.displayName}</span>
              <span className="hud-brand-sub">{authorProfile.handle} · Vlog · 3D</span>
            </div>
          </button>

          <div className="hud-island-slot">
            <DynamicIsland />
          </div>

          <div className="hud-actions">
            <button
              id="hud-liquid-glass-btn"
              type="button"
              onClick={toggleLiquidGlass}
              className={theme.liquidGlass ? 'btn-primary refract-lens' : 'btn-secondary glass-capsule'}
              style={{ padding: '7px 13px', fontSize: '0.8rem' }}
              title="Apple風 Liquid Glass ON/OFF"
            >
              <Sparkles size={14} />
              <span>{theme.liquidGlass ? 'Glass ON' : 'Glass OFF'}</span>
            </button>

            <button
              id="hud-sync-status-btn"
              type="button"
              className="btn-secondary glass-capsule"
              onClick={() => setActiveTab('sync')}
              style={{ padding: '7px 11px', fontSize: '0.8rem' }}
              title="ローカル・オンライン同期センター"
            >
              {effectiveOnline ? (
                <Cloud size={14} style={{ color: 'var(--accent-2)' }} />
              ) : (
                <CloudOff size={14} style={{ color: 'var(--accent)' }} />
              )}
              {outbox.length > 0 && <span>+{outbox.length}</span>}
            </button>

            <button
              id="hud-control-center-btn"
              type="button"
              className="btn-icon glass-capsule"
              onClick={() => {
                playSound('tap');
                setControlCenterOpen(!controlCenterOpen);
              }}
              aria-label="コントロールセンターを開く"
              aria-expanded={controlCenterOpen}
              title="iOS風コントロールセンター"
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>
        </header>

        {/* Aspect-Ratio Morphing Body */}
        <div className="shell-body">
          <MorphingNav regime={regime} aspectRatio={aspectRatio} />

          <main className="workspace-viewport">
            {!ready ? (
              <div className="surface-card" style={{ padding: 36, textAlign: 'center' }}>
                スタジオを準備中...
              </div>
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {activeTab === 'blog' && <BlogWorkspace />}
                {activeTab === 'studio' && <StudioWorkspace />}
                {activeTab === 'sync' && <SyncWorkspace />}
              </motion.div>
            )}
          </main>
        </div>
      </div>

      <ControlCenter />
      <ContextMenu />
      <AvatarEditorSheet />
      <MediaLightbox />

      {/* Toast Notifications */}
      <div className="toast-stack" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              className="surface-card toast-item"
            >
              <span>{t.text}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AtelierShell />
    </AppProvider>
  );
}

export default App;
