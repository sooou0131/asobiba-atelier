import { useEffect, useState } from 'react';
import type { ViewportRegime } from '../types';

export interface ViewportMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  regime: ViewportRegime;
}

export function classifyViewportRegime(width: number, height: number): ViewportRegime {
  const safeHeight = Math.max(height, 1);
  const ratio = width / safeHeight;
  if (width < 680 || ratio < 0.78) {
    return 'portrait';
  }
  if (ratio < 1.05 || width < 860) {
    return 'square';
  }
  if (ratio >= 1.55 && width >= 1180) {
    return 'ultrawide';
  }
  return 'desktop';
}

export function useViewportRegime(): ViewportMetrics {
  const readMetrics = (): ViewportMetrics => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const height = typeof window !== 'undefined' ? window.innerHeight : 800;
    const aspectRatio = Number((width / Math.max(height, 1)).toFixed(2));
    return {
      width,
      height,
      aspectRatio,
      regime: classifyViewportRegime(width, height),
    };
  };

  const [metrics, setMetrics] = useState<ViewportMetrics>(readMetrics);

  useEffect(() => {
    let frame = 0;
    const handleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setMetrics(readMetrics());
      });
    };
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return metrics;
}
