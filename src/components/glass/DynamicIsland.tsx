import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Cloud, CloudOff, Music, Pause, Play, Sparkles, Timer } from 'lucide-react';
import { useApp } from '../../store/AppContext';

function formatTimerClock(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export const DynamicIsland: React.FC = () => {
  const {
    timer,
    toggleTimerRunning,
    saveTimerToCalendar,
    islandExpanded,
    setIslandExpanded,
    effectiveOnline,
    outbox,
    ambientPlaying,
    toggleAmbient,
    theme,
    toggleLiquidGlass,
    subjects,
    playSound,
  } = useApp();

  const subject = subjects.find((s) => s.id === timer.subjectId) ?? subjects[0];
  const remaining =
    timer.mode === 'stopwatch'
      ? timer.elapsedSeconds
      : Math.max(0, timer.targetSeconds - timer.elapsedSeconds);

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
          minWidth: islandExpanded ? 'min(340px, 86vw)' : 196,
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
        onClick={() => {
          playSound('tap');
          setIslandExpanded(!islandExpanded);
        }}
        role="button"
        aria-expanded={islandExpanded}
        aria-label="ダイナミックアイランド（タイマー・同期ステータス）"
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
            <Timer
              size={14}
              style={{
                color: timer.running ? '#4ade80' : '#fbbf24',
              }}
            />
            <span>{formatTimerClock(remaining)}</span>
          </span>

          <span style={{ opacity: 0.72, fontSize: '0.74rem' }}>
            {timer.running ? `${subject?.name ?? '集中'}中` : theme.liquidGlass ? 'Liquid Glass' : 'Studio'}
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
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={toggleTimerRunning}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 12px',
                    borderRadius: 999,
                    background: timer.running ? 'rgba(248,113,113,0.22)' : 'rgba(74,222,128,0.24)',
                    color: '#fff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                  }}
                >
                  {timer.running ? <Pause size={13} /> : <Play size={13} />}
                  {timer.running ? '一時停止' : '開始'}
                </button>

                {timer.elapsedSeconds >= 10 && (
                  <button
                    type="button"
                    onClick={saveTimerToCalendar}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 11px',
                      borderRadius: 999,
                      background: 'rgba(56,189,248,0.26)',
                      color: '#fff',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    <Check size={13} />
                    記録
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  onClick={toggleAmbient}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '6px 10px',
                    borderRadius: 999,
                    background: ambientPlaying ? 'rgba(96,165,250,0.32)' : 'rgba(255,255,255,0.12)',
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
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
