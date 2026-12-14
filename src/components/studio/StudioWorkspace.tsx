import React from 'react';
import {
  Code2,
  FileText,
  Gem,
  Image,
  ImagePlus,
  Layers,
  Moon,
  Mountain,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Wand2,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { THEME_PRESETS } from '../../data/seedData';
import { useApp } from '../../store/AppContext';
import { useViewportRegime } from '../../hooks/useViewportRegime';
import { saveBlobData } from '../../storage/localDb';
import { fileToDataUrl } from '../../sync/onlineServices';
import type { BackgroundEngine, FontPairingId, PaletteId } from '../../types';
import { Model3DWorkshop } from './Model3DWorkshop';

const PALETTES: Array<{ id: PaletteId; label: string; dot: string }> = [
  { id: 'tangerine-citrus', label: 'タンジェリン', dot: '#F27D42' },
  { id: 'matcha-cream', label: '抹茶クリーム', dot: '#3C8D67' },
  { id: 'cobalt-sketch', label: 'コバルト', dot: '#2667FF' },
  { id: 'sakura-ink', label: 'さくらインク', dot: '#D14D72' },
  { id: 'midnight-amber', label: 'ミッドナイト', dot: '#E99628' },
];

const FONTS: Array<{ id: FontPairingId; label: string }> = [
  { id: 'maru', label: '丸ゴシック' },
  { id: 'editorial', label: '明朝エディトリアル' },
  { id: 'modern', label: 'モダンサンセリフ' },
  { id: 'mono-mix', label: 'コードMIX' },
];

const BG_ENGINES: Array<{ id: BackgroundEngine; label: string; desc: string; Icon: LucideIcon }> = [
  { id: 'prism-playground', label: '3Dプリズム彫刻', desc: 'クリックで弾むガラス＆クレイ立体', Icon: Gem },
  { id: 'study-island', label: '3D勉強島ジオラマ', desc: '机・ランプ・湯気が浮かぶ島', Icon: Mountain },
  { id: 'liquid-aurora', label: 'GLSLオーロラ', desc: 'シェーダによる滑らかな流体モーション', Icon: Waves },
  { id: 'kinetic-ribbons', label: 'キネティック・リボン', desc: 'ポインタ追従する2Dシルク曲線', Icon: Wind },
  { id: 'custom-wallpaper', label: 'カスタム背景画像', desc: '好きな写真・イラストを配置', Icon: Image },
  { id: 'calm-paper', label: '静かな和紙トーン', desc: '集中・執筆向けのシンプル紙面', Icon: FileText },
];

export const StudioWorkspace: React.FC = () => {
  const {
    theme,
    updateTheme,
    toggleLiquidGlass,
    resetTheme,
    authorProfile,
    setAvatarEditorOpen,
    pushToast,
  } = useApp();
  const { width, height, aspectRatio, regime } = useViewportRegime();

  const handleWallpaperUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const blobId = `wall-${Date.now()}`;
    await saveBlobData({
      id: blobId,
      name: file.name,
      mimeType: file.type,
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    updateTheme({
      backgroundEngine: 'custom-wallpaper',
      wallpaperBlobId: blobId,
      wallpaperDataUrl: dataUrl,
    });
    pushToast('背景画像をアップロードして適用しました', 'success');
  };

  return (
    <section aria-label="UI/UX カスタマイズスタジオと3Dラボ">
      <div className="section-header-row">
        <div className="section-title-group">
          <h1 className="section-title">UI / UX・背景・3Dスタジオ</h1>
          <p className="section-subtitle">
            Apple風リキッドグラスの光学調整、配色、アイコン、背景モーション、3Dモデリングを自由に加工
          </p>
        </div>

        <button type="button" className="btn-secondary" onClick={resetTheme}>
          <RotateCcw size={14} /> デフォルトに戻す
        </button>
      </div>

      {/* Avatar & Profile Quick Card */}
      <div
        className="surface-card"
        style={{
          padding: 'var(--space-card)',
          marginBottom: 'var(--space-gap)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img
            src={authorProfile.avatarUrl}
            alt={authorProfile.displayName}
            className={`avatar-img avatar-frame-${authorProfile.avatarFrame}`}
            style={{ width: 54, height: 54 }}
          />
          <div>
            <strong style={{ fontSize: '0.98rem' }}>
              {authorProfile.displayName} ({authorProfile.handle})
            </strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              自分の写真の切り抜きやスタジオアイコン・フレームをいつでも変更できます
            </div>
          </div>
        </div>
        <button
          id="studio-edit-avatar-btn"
          type="button"
          className="btn-primary"
          onClick={() => setAvatarEditorOpen(true)}
        >
          アイコンを変更する
        </button>
      </div>

      {/* Curated One-Click Presets */}
      <div className="surface-card" style={{ padding: 'var(--space-card)', marginBottom: 'var(--space-gap)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 12 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Wand2 size={16} style={{ color: 'var(--accent)' }} />
            ワンタップ・テーマプリセット
          </strong>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>押すだけで全体の雰囲気を変身</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))', gap: 10 }}>
          {THEME_PRESETS.map((preset) => {
            const isCurrent = theme.name === preset.name;
            return (
              <button
                key={preset.id}
                type="button"
                className="surface-subtle"
                onClick={() => {
                  updateTheme({ ...preset.config });
                  pushToast(`プリセット「${preset.name}」を適用しました`, 'success');
                }}
                style={{
                  padding: 12,
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  borderColor: isCurrent ? 'var(--accent)' : undefined,
                  boxShadow: isCurrent ? '0 0 0 2px var(--accent-soft)' : undefined,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: '0.88rem' }}>{preset.name}</strong>
                  <span className="pill-badge accent" style={{ fontSize: '0.68rem' }}>
                    {preset.badge}
                  </span>
                </div>
                <span style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
                  {preset.tagline}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="studio-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-gap)' }}>
          {/* Master Apple Liquid Glass Studio */}
          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1.05rem' }}>
                  <Sparkles size={17} style={{ color: 'var(--accent)' }} />
                  Apple風 Liquid Glass モード
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  ONにすると全カード・ナビ・シートが光沢透過ガラス化し、iOS風UXが有効になります
                </div>
              </div>
              <button
                id="studio-liquid-glass-switch"
                type="button"
                className={theme.liquidGlass ? 'btn-primary' : 'btn-secondary'}
                onClick={toggleLiquidGlass}
                style={{ flexShrink: 0 }}
              >
                {theme.liquidGlass ? 'Liquid Glass ON' : 'OFF (Paper)'}
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className={theme.glassPolarity === 'light' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => updateTheme({ glassPolarity: 'light' })}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Sun size={14} /> ライトガラス
              </button>
              <button
                type="button"
                className={theme.glassPolarity === 'dark' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => updateTheme({ glassPolarity: 'dark' })}
                style={{ padding: '6px 14px', fontSize: '0.82rem' }}
              >
                <Moon size={14} /> ダークガラス
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>透過ぼかし (Blur): <strong>{theme.glassBlur}px</strong></span>
                <input
                  type="range"
                  min={10}
                  max={42}
                  value={theme.glassBlur}
                  onChange={(e) => updateTheme({ glassBlur: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>

              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>光学屈折 (Refraction): <strong>{theme.glassRefraction}%</strong></span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={theme.glassRefraction}
                  onChange={(e) => updateTheme({ glassRefraction: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>

              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>エッジ光沢 (Specular): <strong>{theme.glassSpecular}%</strong></span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={theme.glassSpecular}
                  onChange={(e) => updateTheme({ glassSpecular: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>

              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>ガラス濃度: <strong>{Math.round(theme.glassTintOpacity * 100)}%</strong></span>
                <input
                  type="range"
                  min={0.14}
                  max={0.72}
                  step={0.02}
                  value={theme.glassTintOpacity}
                  onChange={(e) => updateTheme({ glassTintOpacity: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>
            </div>
          </div>

          {/* Color Palette, Custom Hue, Typography, Corner Radius & Density */}
          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Palette size={16} style={{ color: 'var(--accent)' }} />
              カラー・フォント・角丸デザイン加工
            </strong>

            <div className="swatch-grid">
              {PALETTES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`swatch-chip ${theme.palette === p.id && theme.customHue === null ? 'active' : ''}`}
                  onClick={() => updateTheme({ palette: p.id, customHue: null })}
                >
                  <span className="swatch-dot" style={{ background: p.dot }} />
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>
                  カスタムアクセント色相:{' '}
                  <strong>{theme.customHue !== null ? `${theme.customHue}°` : 'プリセット'}</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={theme.customHue ?? 20}
                  onChange={(e) => updateTheme({ customHue: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>

              <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>カード角丸 (Radius): <strong>{theme.cornerRadius}px</strong></span>
                <input
                  type="range"
                  min={8}
                  max={32}
                  value={theme.cornerRadius}
                  onChange={(e) => updateTheme({ cornerRadius: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`swatch-chip ${theme.fontPairing === f.id ? 'active' : ''}`}
                  onClick={() => updateTheme({ fontPairing: f.id })}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>余白・密度</span>
              <div className="segmented-control">
                {(
                  [
                    { id: 'airy', label: 'ゆったり' },
                    { id: 'balanced', label: '標準' },
                    { id: 'compact', label: 'コンパクト' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`segmented-item ${theme.density === d.id ? 'active' : ''}`}
                    onClick={() => updateTheme({ density: d.id })}
                    style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                  >
                    {theme.density === d.id && <span className="segmented-pill-bg" />}
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Background Engine & Motion Graphics Controls */}
          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Layers size={16} style={{ color: 'var(--accent)' }} />
              背景＆モーショングラフィックエンジン
            </strong>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
              {BG_ENGINES.map(({ id, label, desc, Icon }) => {
                const active = theme.backgroundEngine === id;
                return (
                  <button
                    key={id}
                    id={`bg-engine-${id}`}
                    type="button"
                    className="surface-subtle"
                    onClick={() => updateTheme({ backgroundEngine: id })}
                    style={{
                      padding: 10,
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      borderColor: active ? 'var(--accent)' : undefined,
                      boxShadow: active ? '0 0 0 2px var(--accent-soft)' : undefined,
                    }}
                  >
                    <strong style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Icon size={14} style={{ color: active ? 'var(--accent)' : 'var(--text-secondary)' }} />
                      {label}
                    </strong>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>{desc}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
              <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>背景ぼかし: <strong>{theme.backgroundBlur}px</strong></span>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={theme.backgroundBlur}
                  onChange={(e) => updateTheme({ backgroundBlur: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>

              <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>モーション速度: <strong>{theme.auroraSpeed.toFixed(1)}x</strong></span>
                <input
                  type="range"
                  min={0.2}
                  max={2.4}
                  step={0.1}
                  value={theme.auroraSpeed}
                  onChange={(e) => updateTheme({ auroraSpeed: Number(e.target.value) })}
                  className="atelier-range"
                />
              </label>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: '0.82rem' }}>
                <ImagePlus size={14} /> 自分の背景画像をアップロード
                <input type="file" accept="image/*" onChange={handleWallpaperUpload} style={{ display: 'none' }} />
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: 3D Lab + Aspect Ratio Gauge + Custom CSS Sandbox */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-gap)' }}>
          <Model3DWorkshop />

          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Sliders size={16} style={{ color: 'var(--accent)' }} />
              画面比率モーフィングモニター
            </strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="pill-badge accent">現在のモード: {regime}</span>
              <span className="pill-badge">
                {width} × {height}px（比率 {aspectRatio}）
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              ウィンドウ幅や端末回転で比率が変わると、左サイドレール・上部フローティングカプセル・下部iOSタブバーへ滑らかに変形します。
            </p>
          </div>

          <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Code2 size={16} style={{ color: 'var(--accent)' }} />
              カスタムCSS（上級カスタマイズ）
            </strong>
            <textarea
              className="field-textarea"
              rows={4}
              placeholder="/* 例: .surface-card { letter-spacing: 0.02em; } */"
              value={theme.customCss}
              onChange={(e) => updateTheme({ customCss: e.target.value })}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
