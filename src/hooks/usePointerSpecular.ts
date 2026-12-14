import { useEffect } from 'react';

/**
 * Updates --px and --py percentages on the nearest glass/surface card under the pointer,
 * creating Apple-like dynamic specular rim highlights in Liquid Glass mode.
 */
export function usePointerSpecular(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;

    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    let lastTarget: EventTarget | null = null;

    const updateSpecular = () => {
      if (!(lastTarget instanceof HTMLElement)) return;
      const surface = lastTarget.closest(
        '.surface-card, .glass-capsule, .control-center-panel, .ios-sheet-panel'
      ) as HTMLElement | null;
      if (!surface) return;
      const rect = surface.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = Math.max(0, Math.min(100, ((lastX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((lastY - rect.top) / rect.height) * 100));
      surface.style.setProperty('--px', `${px.toFixed(1)}%`);
      surface.style.setProperty('--py', `${py.toFixed(1)}%`);
    };

    const onPointerMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      lastTarget = e.target;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateSpecular);
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', onPointerMove);
    };
  }, [enabled]);
}
