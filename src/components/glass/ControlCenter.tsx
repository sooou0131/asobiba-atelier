import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CloudOff,
  FileText,
  Gem,
  Mountain,
  Moon,
  Music,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Waves,
  Wifi,
  Wind,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { BackgroundEngine } from '../../types';

const QUICK_SCENES: Array<{ id: BackgroundEngine; label: string; Icon: LucideIcon }> = [
  { id: 'prism-playground', label: '3Dプリズム', Icon: Gem },
  { id: 'study-island', label: '勉強島3D', Icon: Mountain },
  { id: 'liquid-aurora', label: 'オーロラ', Icon: Waves },
  { id: 'kinetic-ribbons', label: 'リボン', Icon: Wind },
  { id: 'calm-paper', label: '静かな紙', Icon: FileText },
];

export const ControlCenter: React.FC = () => {
  const {
    controlCenterOpen,
    setControlCenterOpen,
    theme,
    toggleLiquidGlass,
    updateTheme,
    simulateOffline,
    setSimulateOffline,
    ambientPlaying,
    toggleAmbient,
    setActiveTab,
    playSound,
  } = useApp();

  return (
    <AnimatePresence>
      {controlCenterOpen && (
        <>
          <motion.div
            className="control-center-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setControlCenterOpen(false)}
          />
          <motion.aside
            id="control-center-panel"
            className="control-center-panel"
            initial={{ opacity: 0, scale: 0.92, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            aria-label="iOS風 コントロールセンター"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <SlidersHorizontal size={17} style={{ color: 'var(--accent)' }} />
                <strong style={{ fontSize: '0.98rem' }}>コントロールセンター</strong>
              </div>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setControlCenterOpen(false)}
                aria-label="閉じる"
                style={{ width: 32, height: 32 }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Master Apple Liquid Glass Switch */}
            <div
              className="surface-subtle"
              style={{
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={16} style={{ color: 'var(--accent)' }} />
                    Apple風 Liquid Glass
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    光学透過・スペキュラ光沢・iOS操作体験
                  </div>
                </div>
                <button
                  id="cc-liquid-glass-toggle"
                  type="button"
                  onClick={toggleLiquidGlass}
                  className={theme.liquidGlass ? 'btn-primary' : 'btn-secondary'}
                  style={{ padding: '7px 14px', fontSize: '0.82rem', flexShrink: 0 }}
                >
                  {theme.liquidGlass ? 'ON' : 'OFF'}
                </button>
              </div>

              {theme.liquidGlass && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={theme.glassPolarity === 'light' ? 'btn-primary' : 'btn-secondary'}
                      onClick={() => updateTheme({ glassPolarity: 'light' })}
                      style={{ flex: 1, padding: '6px 10px', fontSize: '0.78rem' }}
                    >
                      <Sun size={13} /> ライトガラス
                    </button>
                    <button
                      type="button"
                      className={theme.glassPolarity === 'dark' ? 'btn-primary' : 'btn-secondary'}
                      onClick={() => updateTheme({ glassPolarity: 'dark' })}
                      style={{ flex: 1, padding: '6px 10px', fontSize: '0.78rem' }}
                    >
                      <Moon size={13} /> ダークガラス
                    </button>
                  </div>

                  <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>すりガラス強度 (Blur)</span>
                      <strong>{theme.glassBlur}px</strong>
                    </span>
                    <input
                      type="range"
                      min={10}
                      max={40}
                      value={theme.glassBlur}
                      onChange={(e) => updateTheme({ glassBlur: Number(e.target.value) })}
                      className="atelier-range"
                    />
                  </label>

                  <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>エッジ光沢 (Specular)</span>
                      <strong>{theme.glassSpecular}%</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={theme.glassSpecular}
                      onChange={(e) => updateTheme({ glassSpecular: Number(e.target.value) })}
                      className="atelier-range"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Quick Scene Switcher */}
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                背景・3D／モーション切り替え
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {QUICK_SCENES.map(({ id, label, Icon }) => {
                  const active = theme.backgroundEngine === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        playSound('pop');
                        updateTheme({ backgroundEngine: id });
                      }}
                      className={active ? 'btn-primary' : 'btn-secondary'}
                      style={{
                        padding: '8px 6px',
                        fontSize: '0.75rem',
                        borderRadius: 14,
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick iOS Tiles */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  playSound(simulateOffline ? 'toggleOn' : 'toggleOff');
                  setSimulateOffline(!simulateOffline);
                }}
                className={simulateOffline ? 'btn-primary' : 'btn-secondary'}
                style={{ borderRadius: 16, padding: '10px 12px', fontSize: '0.8rem' }}
              >
                {simulateOffline ? <CloudOff size={15} /> : <Wifi size={15} />}
                {simulateOffline ? '疑似オフライン中' : 'オンライン中'}
              </button>

              <button
                type="button"
                onClick={() => updateTheme({ soundEffectsEnabled: !theme.soundEffectsEnabled })}
                className={theme.soundEffectsEnabled ? 'btn-primary' : 'btn-secondary'}
                style={{ borderRadius: 16, padding: '10px 12px', fontSize: '0.8rem' }}
              >
                {theme.soundEffectsEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                タップ音 {theme.soundEffectsEnabled ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={toggleAmbient}
                className={ambientPlaying ? 'btn-primary' : 'btn-secondary'}
                style={{ borderRadius: 16, padding: '10px 12px', fontSize: '0.8rem' }}
              >
                <Music size={15} />
                集中環境音
              </button>

              <button
                type="button"
                onClick={() => {
                  setControlCenterOpen(false);
                  setActiveTab('studio');
                }}
                className="btn-secondary"
                style={{ borderRadius: 16, padding: '10px 12px', fontSize: '0.8rem' }}
              >
                <Sparkles size={15} />
                詳細スタジオ <ArrowRight size={13} />
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
