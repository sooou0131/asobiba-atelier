import React from 'react';
import { COVER_ILLUSTRATIONS } from '../../data/seedData';
import { useApp } from '../../store/AppContext';
import { AuroraShaderCanvas } from './AuroraShaderCanvas';
import { KineticCanvas } from './KineticCanvas';
import { ThreeSceneCanvas } from './ThreeSceneCanvas';

export const BackgroundStage: React.FC = () => {
  const { theme, playSound, pushToast } = useApp();

  const handleBounce = (label: string) => {
    playSound('pop');
    pushToast(`3Dパーツ「${label}」が弾みました`, 'info');
  };

  const baseTone = theme.glassPolarity === 'dark' || theme.palette === 'midnight-amber' ? 'dark' : 'light';

  return (
    <div className="background-stage-wrapper">
      {theme.backgroundEngine === 'prism-playground' && (
        <ThreeSceneCanvas
          mode="prism-playground"
          sceneConfig={theme.scene3d}
          palette={theme.palette}
          polarity={baseTone}
          onShapeBounce={handleBounce}
        />
      )}

      {theme.backgroundEngine === 'study-island' && (
        <ThreeSceneCanvas
          mode="study-island"
          sceneConfig={theme.scene3d}
          palette={theme.palette}
          polarity={baseTone}
          onShapeBounce={handleBounce}
        />
      )}

      {theme.backgroundEngine === 'liquid-aurora' && (
        <AuroraShaderCanvas
          palette={theme.palette}
          polarity={baseTone}
          speed={theme.auroraSpeed}
          turbulence={theme.auroraTurbulence}
        />
      )}

      {theme.backgroundEngine === 'kinetic-ribbons' && (
        <KineticCanvas
          palette={theme.palette}
          polarity={baseTone}
          speed={theme.auroraSpeed}
        />
      )}

      {theme.backgroundEngine === 'custom-wallpaper' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${theme.wallpaperDataUrl || COVER_ILLUSTRATIONS.studyDesk})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            transform: 'scale(1.03)',
          }}
        />
      )}

      {theme.backgroundEngine === 'calm-paper' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              baseTone === 'dark'
                ? 'radial-gradient(circle at 22% 18%, rgba(233,150,40,0.12), transparent 52%), #121c22'
                : 'radial-gradient(circle at 22% 18%, hsla(var(--accent-h), var(--accent-s), 60%, 0.12), transparent 55%), var(--bg-canvas)',
          }}
        />
      )}

      {/* Optional background blur & dimmer layer controlled in Studio */}
      {(theme.backgroundBlur > 0 || theme.backgroundDim > 0) && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backdropFilter: theme.backgroundBlur > 0 ? `blur(${theme.backgroundBlur}px)` : undefined,
            background:
              baseTone === 'dark'
                ? `rgba(8, 12, 18, ${theme.backgroundDim})`
                : `rgba(255, 252, 246, ${theme.backgroundDim})`,
          }}
        />
      )}
    </div>
  );
};
