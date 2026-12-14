import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cloud, CloudOff, Images, Music, Plus, Sparkles } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const DynamicIsland: React.FC = () => {
  const {
    posts,
    allMediaItems,
    islandExpanded,
    setIslandExpanded,
    effectiveOnline,
    outbox,
    ambientPlaying,
    toggleAmbient,
    theme,
    toggleLiquidGlass,
    setActiveTab,
    setComposeOpen,
    openLightbox,
    playSound,
  } = useApp();

  const activePostsCount = posts.filter((p) => !p.deletedAt).length;

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 430, damping: 32 }}
        className="dynamic-island"
        style={{
          cursor: 'pointer',
          padding: islandExpanded ? '12px 18px' : '6px 14px',
          borderRadius: islandExpanded ? 28 : 9999,
          minWidth: islandExpanded ? 'min(348px, 88vw)' : 210,
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
        onClick={() => {
          playSound('tap');
          setIslandExpanded(!islandExpanded);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playSound('tap');
            setIslandExpanded(!islandExpanded);
          }
        }}
        tabIndex={0}
        role="button"
        aria-expanded={islandExpanded}
        aria-label="ダイナミックアイランド（ステータス・クイック操作）"
        id="dynamic-island-pill"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: '0.82rem',
            fontWeight: 700,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Images size={14} style={{ color: '#fbbf24' }} />
            <span>{activePostsCount}件 · {allMediaItems.length}枚</span>
          </span>

          <span style={{ opacity: 0.72, fontSize: '0.74rem' }}>
            {theme.liquidGlass ? 'Liquid Glass' : 'sooou`s vlog'}
          </span>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {ambientPlaying && <Music size={13} style={{ color: '#60a5fa' }} />}
            {!effectiveOnline ? (
              <CloudOff size={13} style={{ color: '#fb923c' }} />
            ) : outbox.length > 0 ? (
              <span
                style={{
                  background: '#f27d42',
                  color: '#fff',
                  borderRadius: 999,
                  padding: '1px 6px',
                  fontSize: '0.68rem',
                }}
              >
                +{outbox.length}
              </span>
            ) : (
              <Cloud size={13} style={{ color: '#38bdf8' }} />
            )}
          </span>
        </div>

        <AnimatePresence>
          {islandExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                overflow: 'hidden',
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1px solid rgba(255,255,255,0.14)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setIslandExpanded(false);
                  setActiveTab('blog');
                  setComposeOpen(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 11px',
                  borderRadius: 999,
                  background: 'rgba(242,125,66,0.34)',
                  color: '#fff',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                <Plus size={13} /> 新規ポスト
              </button>

              <button
                type="button"
                onClick={() => {
                  setIslandExpanded(false);
                  openLightbox('all', 0, null);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 10px',
                  borderRadius: 999,
                  background: 'rgba(56,189,248,0.24)',
                  color: '#fff',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                }}
              >
                <Images size={12} /> 写真一気見
              </button>

              <button
                type="button"
                onClick={toggleAmbient}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 10px',
                  borderRadius: 999,
                  background: ambientPlaying ? 'rgba(96,165,250,0.34)' : 'rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                }}
              >
                <Music size={12} />
                {ambientPlaying ? '環境音ON' : '環境音'}
              </button>

              <button
                type="button"
                onClick={toggleLiquidGlass}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 10px',
                  borderRadius: 999,
                  background: theme.liquidGlass ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)',
                  color: '#fff',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                }}
              >
                <Sparkles size={12} />
                Glass
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
