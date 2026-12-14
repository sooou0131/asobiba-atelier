import { useCallback, useRef } from 'react';
import type React from 'react';

interface LongPressOptions {
  delay?: number;
  onTrigger: (x: number, y: number) => void;
}

export function useLongPress({ delay = 430, onTrigger }: LongPressOptions) {
  const timerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const triggeredRef = useRef(false);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button === 2) return;
      triggeredRef.current = false;
      const x = e.clientX;
      const y = e.clientY;
      startPosRef.current = { x, y };
      clear();
      timerRef.current = window.setTimeout(() => {
        triggeredRef.current = true;
        onTrigger(x, y);
      }, delay);
    },
    [clear, delay, onTrigger]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > 10 || dy > 10) {
        clear();
      }
    },
    [clear]
  );

  const onContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      clear();
      onTrigger(e.clientX, e.clientY);
    },
    [clear, onTrigger]
  );

  return {
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: clear,
      onPointerCancel: clear,
      onContextMenu,
    },
    wasTriggered: () => triggeredRef.current,
  };
}
