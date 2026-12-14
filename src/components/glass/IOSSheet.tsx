import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { useViewportRegime } from '../../hooks/useViewportRegime';

interface IOSSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number;
}

export const IOSSheet: React.FC<IOSSheetProps> = ({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = 760,
}) => {
  const { registerSheetOpen } = useApp();
  const { regime } = useViewportRegime();
  const isBottomSheet = regime === 'portrait' || regime === 'square';

  useEffect(() => {
    if (!open) return;
    registerSheetOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      registerSheetOpen(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, registerSheetOpen]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (isBottomSheet && (info.offset.y > 110 || info.velocity.y > 480)) {
      onClose();
    }
  };

  const sheetContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="ios-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="ios-sheet-panel"
            style={{ maxWidth: isBottomSheet ? '100%' : maxWidth }}
            initial={isBottomSheet ? { y: '100%' } : { opacity: 0, scale: 0.94, y: 18 }}
            animate={isBottomSheet ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isBottomSheet ? { y: '100%' } : { opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            drag={isBottomSheet ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 320 }}
            dragElastic={0.18}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title || '詳細パネル'}
          >
            {isBottomSheet && <div className="ios-sheet-grabber" />}

            <div className="ios-sheet-header">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>{title || ''}</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={onClose}
                aria-label="閉じる"
                style={{ width: 34, height: 34 }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="ios-sheet-body">{children}</div>
            {footer && <div className="ios-sheet-footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(sheetContent, document.body) : sheetContent;
};
