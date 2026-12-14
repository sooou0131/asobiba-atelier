import React from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { BookOpen, CloudCog, Palette, Plus, type LucideIcon } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { AppTab, ViewportRegime } from '../../types';

interface MorphingNavProps {
  regime: ViewportRegime;
  aspectRatio: number;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  Icon: LucideIcon;
}> = [
  { id: 'blog', label: 'タイムライン', shortLabel: 'ブログ', Icon: BookOpen },
  { id: 'studio', label: '見た目・3D', shortLabel: 'スタジオ', Icon: Palette },
  { id: 'sync', label: '同期・アプリ', shortLabel: '同期', Icon: CloudCog },
];

export const MorphingNav: React.FC<MorphingNavProps> = ({ regime, aspectRatio }) => {
  const { activeTab, setActiveTab, outbox, setComposeOpen } = useApp();
  const isCompact = regime === 'portrait';

  return (
    <LayoutGroup id="atelier-morphing-nav">
      <motion.nav
        layout
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="morph-nav-dock"
        aria-label="メインナビゲーション"
        data-testid="morphing-nav"
      >
        <motion.div
          layout
          className="morph-nav-inner surface-card glass-capsule"
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        >
          {NAV_ITEMS.map(({ id, label, shortLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <motion.button
                key={id}
                layout="position"
                type="button"
                id={`nav-tab-${id}`}
                className={`morph-nav-btn ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(id)}
                whileTap={{ scale: 0.94 }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    className="morph-nav-pill-bg refract-lens"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="morph-nav-content">
                  <Icon size={isCompact ? 19 : 18} />
                  <span>{isCompact ? shortLabel : label}</span>
                  {id === 'sync' && outbox.length > 0 && (
                    <span
                      style={{
                        background: 'var(--accent)',
                        color: '#fff',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        borderRadius: 999,
                        padding: '1px 6px',
                        lineHeight: 1.3,
                      }}
                    >
                      {outbox.length}
                    </span>
                  )}
                </span>
              </motion.button>
            );
          })}

          {(regime === 'ultrawide' || regime === 'desktop') && (
            <>
              <button
                id="nav-rail-compose-btn"
                type="button"
                className="btn-primary"
                style={{ marginTop: 8, width: '100%', padding: '10px 14px', fontSize: '0.88rem' }}
                onClick={() => {
                  setActiveTab('blog');
                  setComposeOpen(true);
                }}
              >
                <Plus size={16} /> ポストする
              </button>

              <div
                style={{
                  marginTop: 6,
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: 'var(--bg-subtle)',
                  fontSize: '0.73rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                }}
              >
                <strong style={{ color: 'var(--text-secondary)' }}>画面比率モード</strong>
                <span>
                  {regime === 'ultrawide' ? 'ワイド分割' : 'デスクトップ'} ({aspectRatio})
                </span>
              </div>
            </>
          )}
        </motion.div>
      </motion.nav>
    </LayoutGroup>
  );
};
