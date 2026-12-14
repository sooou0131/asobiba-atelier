import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../store/AppContext';
import { ContextActionIcon } from '../common/AppIcons';

export const ContextMenu: React.FC = () => {
  const { contextMenu, setContextMenu, playSound } = useApp();

  useEffect(() => {
    if (!contextMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contextMenu, setContextMenu]);

  if (!contextMenu) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const left = Math.max(12, Math.min(contextMenu.x, vw - 260));
  const top = Math.max(12, Math.min(contextMenu.y, vh - 240));

  return (
    <AnimatePresence>
      <motion.div
        className="context-menu-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setContextMenu(null)}
      >
        <motion.div
          className="context-menu-panel"
          style={{ left, top }}
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.86 }}
          transition={{ type: 'spring', stiffness: 460, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: '6px 10px',
              fontSize: '0.75rem',
              fontWeight: 800,
              color: 'var(--text-muted)',
              borderBottom: '1px solid var(--border-subtle)',
              marginBottom: 2,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {contextMenu.title}
          </div>
          {contextMenu.actions.map((act) => (
            <button
              key={act.id}
              type="button"
              className={`context-menu-item ${act.destructive ? 'destructive' : ''}`}
              onClick={() => {
                playSound('tap');
                setContextMenu(null);
                act.onSelect();
              }}
            >
              <span>{act.label}</span>
              <ContextActionIcon iconKey={act.iconKey} size={15} />
            </button>
          ))}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
