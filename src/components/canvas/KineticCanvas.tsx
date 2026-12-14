import React, { useEffect, useRef } from 'react';
import type { PaletteId } from '../../types';

interface KineticCanvasProps {
  palette: PaletteId;
  polarity: 'light' | 'dark';
  speed: number;
}

const RIBBON_COLORS: Record<PaletteId, [string, string, string]> = {
  'tangerine-citrus': ['#F27D42', '#2A9D8F', '#F5B841'],
  'matcha-cream': ['#3C8D67', '#D97736', '#8DB360'],
  'cobalt-sketch': ['#2667FF', '#0EA5A0', '#F59E0B'],
  'sakura-ink': ['#D14D72', '#3B827D', '#E88D67'],
  'midnight-amber': ['#E99628', '#2CB6A8', '#5B9BD5'],
};

export const KineticCanvas: React.FC<KineticCanvasProps> = ({ palette, polarity, speed }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ palette, polarity, speed });
  propsRef.current = { palette, polarity, speed };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let pointer = { x: 0.5, y: 0.4 };
    const onMove = (e: PointerEvent) => {
      pointer = {
        x: e.clientX / Math.max(window.innerWidth, 1),
        y: e.clientY / Math.max(window.innerHeight, 1),
      };
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const orbs = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 0.137) % 1,
      y: (i * 0.293) % 1,
      r: 18 + (i % 5) * 16,
      vx: ((i % 2 === 0 ? 1 : -1) * (0.015 + (i % 4) * 0.006)),
      vy: ((i % 3 === 0 ? 1 : -1) * (0.012 + (i % 3) * 0.005)),
      cIdx: i % 3,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let t = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * propsRef.current.speed;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const { palette: pal, polarity: pol } = propsRef.current;
      const cols = RIBBON_COLORS[pal];

      ctx.fillStyle = pol === 'dark' ? '#121C22' : '#FBF8F3';
      ctx.fillRect(0, 0, w, h);

      // Soft bokeh circles reacting to pointer
      for (const orb of orbs) {
        orb.x = (orb.x + orb.vx * dt * propsRef.current.speed + 1) % 1;
        orb.y = (orb.y + orb.vy * dt * propsRef.current.speed + 1) % 1;
        const ox = orb.x * w + (pointer.x - 0.5) * 55;
        const oy = orb.y * h + (pointer.y - 0.5) * 55;

        ctx.beginPath();
        ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
        ctx.fillStyle = cols[orb.cIdx] + (pol === 'dark' ? '26' : '20');
        ctx.fill();
      }

      // 3 sweeping bezier kinetic silk ribbons
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const baseY = h * (0.28 + i * 0.22);
        ctx.moveTo(-40, baseY);
        for (let x = 0; x <= w + 60; x += 60) {
          const wave =
            Math.sin(x * 0.0045 + t * (0.75 + i * 0.2) + i) * 48 +
            Math.cos(x * 0.002 + pointer.y * 3.1 + i) * 26;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.strokeStyle = cols[i] + (pol === 'dark' ? '55' : '44');
        ctx.lineWidth = 28 - i * 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
};
