import React, { useEffect, useRef } from 'react';
import type { PaletteId } from '../../types';

interface AuroraShaderCanvasProps {
  palette: PaletteId;
  polarity: 'light' | 'dark';
  speed: number;
  turbulence: number;
}

const PALETTE_AURORA_RGB: Record<
  PaletteId,
  { light: [[number, number, number], [number, number, number], [number, number, number]]; dark: [[number, number, number], [number, number, number], [number, number, number]] }
> = {
  'tangerine-citrus': {
    light: [
      [0.98, 0.94, 0.87],
      [0.96, 0.57, 0.36],
      [0.25, 0.72, 0.64],
    ],
    dark: [
      [0.09, 0.13, 0.16],
      [0.85, 0.42, 0.22],
      [0.14, 0.56, 0.52],
    ],
  },
  'matcha-cream': {
    light: [
      [0.95, 0.96, 0.91],
      [0.44, 0.72, 0.54],
      [0.92, 0.64, 0.35],
    ],
    dark: [
      [0.08, 0.14, 0.11],
      [0.24, 0.58, 0.42],
      [0.78, 0.48, 0.24],
    ],
  },
  'cobalt-sketch': {
    light: [
      [0.93, 0.96, 1.0],
      [0.24, 0.54, 0.98],
      [0.14, 0.74, 0.72],
    ],
    dark: [
      [0.07, 0.11, 0.18],
      [0.16, 0.45, 0.88],
      [0.08, 0.62, 0.62],
    ],
  },
  'sakura-ink': {
    light: [
      [0.99, 0.94, 0.95],
      [0.92, 0.45, 0.58],
      [0.34, 0.7, 0.66],
    ],
    dark: [
      [0.14, 0.09, 0.12],
      [0.78, 0.31, 0.46],
      [0.18, 0.55, 0.52],
    ],
  },
  'midnight-amber': {
    light: [
      [0.94, 0.95, 0.97],
      [0.92, 0.62, 0.22],
      [0.19, 0.65, 0.62],
    ],
    dark: [
      [0.07, 0.11, 0.14],
      [0.86, 0.54, 0.18],
      [0.14, 0.58, 0.56],
    ],
  },
};

export const AuroraShaderCanvas: React.FC<AuroraShaderCanvasProps> = ({
  palette,
  polarity,
  speed,
  turbulence,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ palette, polarity, speed, turbulence });
  propsRef.current = { palette, polarity, speed, turbulence };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    } catch {
      gl = null;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(2, Math.floor(window.innerWidth * dpr * 0.6));
      canvas.height = Math.max(2, Math.floor(window.innerHeight * dpr * 0.6));
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // Fallback 2D smooth gradient waves if WebGL isn't available
    if (!gl) {
      const ctx = canvas.getContext('2d');
      const start = performance.now();
      const render2d = (now: number) => {
        if (!ctx) return;
        const t = ((now - start) / 1000) * propsRef.current.speed;
        const { palette: p, polarity: pol } = propsRef.current;
        const cols = PALETTE_AURORA_RGB[p][pol];
        const toCss = (c: [number, number, number], a = 1) =>
          `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;
        ctx.fillStyle = toCss(cols[0]);
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const g1 = ctx.createRadialGradient(
          canvas.width * (0.35 + 0.2 * Math.sin(t * 0.5)),
          canvas.height * (0.35 + 0.2 * Math.cos(t * 0.4)),
          10,
          canvas.width * 0.5,
          canvas.height * 0.5,
          canvas.width * 0.72
        );
        g1.addColorStop(0, toCss(cols[1], 0.58));
        g1.addColorStop(0.55, toCss(cols[2], 0.36));
        g1.addColorStop(1, toCss(cols[0], 0));
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        rafId = requestAnimationFrame(render2d);
      };
      rafId = requestAnimationFrame(render2d);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      };
    }

    const vertSrc = `
      attribute vec2 aPos;
      void main() {
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;
    const fragSrc = `
      precision mediump float;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uTurb;
      uniform vec3 uBase;
      uniform vec3 uC1;
      uniform vec3 uC2;

      float wave(vec2 p, float freq, float phase) {
        return sin(p.x * freq + phase) * cos(p.y * (freq * 0.8) - phase * 0.7);
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = (uv - 0.5) * vec2(uRes.x / max(uRes.y, 1.0), 1.0);

        float f1 = wave(p * uTurb, 2.4, uTime * 0.42);
        float f2 = wave((p + vec2(f1 * 0.28, -f1 * 0.18)) * uTurb, 3.6, -uTime * 0.31);
        float ribbon = smoothstep(-0.55, 0.85, f1 * 0.6 + f2 * 0.5);
        float glow = smoothstep(0.1, 0.95, 0.5 + 0.5 * sin((p.x + p.y) * 2.2 + f2 * 2.0 + uTime * 0.25));

        vec3 col = mix(uBase, uC1, ribbon * 0.58);
        col = mix(col, uC2, glow * 0.46);
        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, src);
      gl!.compileShader(sh);
      return sh;
    };

    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertSrc));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragSrc));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uTurb = gl.getUniformLocation(program, 'uTurb');
    const uBase = gl.getUniformLocation(program, 'uBase');
    const uC1 = gl.getUniformLocation(program, 'uC1');
    const uC2 = gl.getUniformLocation(program, 'uC2');

    let elapsed = 0;
    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { palette: p, polarity: pol, speed: spd, turbulence: turb } = propsRef.current;
      elapsed += dt * spd;
      const cols = PALETTE_AURORA_RGB[p][pol];

      gl!.uniform2f(uRes, canvas.width, canvas.height);
      gl!.uniform1f(uTime, elapsed);
      gl!.uniform1f(uTurb, turb);
      gl!.uniform3fv(uBase, cols[0]);
      gl!.uniform3fv(uC1, cols[1]);
      gl!.uniform3fv(uC2, cols[2]);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);

      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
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
