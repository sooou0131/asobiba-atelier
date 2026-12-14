import React from 'react';

interface GlassFiltersProps {
  refraction: number; // 0 - 100
}

/**
 * Hidden inline SVG filter providing genuine optical lens displacement
 * for Apple-style Liquid Glass floating pills & navigation lenses.
 */
export const GlassFilters: React.FC<GlassFiltersProps> = ({ refraction }) => {
  const scale = Math.max(0, Math.min(28, Math.round((refraction / 100) * 20)));

  return (
    <svg
      aria-hidden="true"
      style={{
        position: 'fixed',
        width: 0,
        height: 0,
        pointerEvents: 'none',
        visibility: 'hidden',
      }}
    >
      <defs>
        <filter id="liquid-glass-refraction" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.014 0.022"
            numOctaves={2}
            seed={7}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2.5" result="smoothNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="smoothNoise"
            scale={scale}
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
        </filter>
      </defs>
    </svg>
  );
};
