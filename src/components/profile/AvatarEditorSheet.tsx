import React, { useEffect, useState } from 'react';
import { Check, ImagePlus, Sparkles } from 'lucide-react';
import type { AvatarFrameStyle } from '../../types';
import { COVER_ILLUSTRATIONS, STUDIO_IMAGE_PRESETS } from '../../data/seedData';
import defaultAvatarIcon from '../../assets/icon-192.png';
import { saveBlobData } from '../../storage/localDb';
import { useApp } from '../../store/AppContext';
import { fileToDataUrl } from '../../sync/onlineServices';
import { IOSSheet } from '../glass/IOSSheet';

const FRAME_CHOICES: Array<{ id: AvatarFrameStyle; label: string }> = [
  { id: 'circle', label: '丸型' },
  { id: 'squircle', label: 'iOS角丸' },
  { id: 'accent-ring', label: 'アクセント枠' },
  { id: 'glass-ring', label: 'グラス枠' },
];

function generateStudioAvatarDataUrl(
  variant: 'monogram-tangerine' | 'monogram-cobalt' | 'sunburst' | 'wave' | 'lantern'
): string {
  if (typeof document === 'undefined') return defaultAvatarIcon;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return defaultAvatarIcon;

  if (variant === 'monogram-tangerine' || variant === 'monogram-cobalt') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    if (variant === 'monogram-tangerine') {
      grad.addColorStop(0, '#f27d42');
      grad.addColorStop(1, '#f5b841');
    } else {
      grad.addColorStop(0, '#2667ff');
      grad.addColorStop(1, '#2a9d8f');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(198, 56, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 132px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 128, 136);
  } else if (variant === 'sunburst') {
    const grad = ctx.createRadialGradient(90, 80, 12, 128, 128, 160);
    grad.addColorStop(0, '#fff4df');
    grad.addColorStop(0.55, '#f29e68');
    grad.addColorStop(1, '#e76f51');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 10;
    [42, 74, 106].forEach((r) => {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (variant === 'wave') {
    ctx.fillStyle = '#f5f9fa';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.arc(182, 74, 34, 0, Math.PI * 2);
    ctx.fill();

    [136, 172, 206].forEach((baseY, idx) => {
      ctx.fillStyle = idx === 0 ? '#5bc0be' : idx === 1 ? '#2a9d8f' : '#1b6d65';
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= 256; x += 16) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.03 + idx) * 14);
      }
      ctx.lineTo(256, 256);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#162836');
    grad.addColorStop(1, '#264653');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#f5b841';
    ctx.beginPath();
    ctx.arc(154, 90, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#192d3b';
    ctx.beginPath();
    ctx.arc(172, 82, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas.toDataURL('image/png');
}

function renderCroppedAvatarDataUrl(
  sourceUrl: string,
  zoom: number,
  offsetX: number,
  offsetY: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceUrl);
        return;
      }
      const scale = Math.max(size / img.width, size / img.height) * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (size - drawW) / 2 + (offsetX / 100) * (size * 0.45);
      const dy = (size - drawH) / 2 + (offsetY / 100) * (size * 0.45);
      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(sourceUrl);
    img.src = sourceUrl;
  });
}

export const AvatarEditorSheet: React.FC = () => {
  const {
    avatarEditorOpen,
    setAvatarEditorOpen,
    authorProfile,
    updateAuthorProfile,
    pushToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(authorProfile.displayName);
  const [handle, setHandle] = useState(authorProfile.handle);
  const [bio, setBio] = useState(authorProfile.bio);
  const [avatarUrl, setAvatarUrl] = useState(authorProfile.avatarUrl);
  const [rawUploadUrl, setRawUploadUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [avatarFrame, setAvatarFrame] = useState<AvatarFrameStyle>(authorProfile.avatarFrame);
  const [bannerUrl, setBannerUrl] = useState(authorProfile.bannerUrl || COVER_ILLUSTRATIONS.cafeTerrace);

  useEffect(() => {
    if (!avatarEditorOpen) return;
    setDisplayName(authorProfile.displayName);
    setHandle(authorProfile.handle);
    setBio(authorProfile.bio);
    setAvatarUrl(authorProfile.avatarUrl);
    setRawUploadUrl(null);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
    setAvatarFrame(authorProfile.avatarFrame);
    setBannerUrl(authorProfile.bannerUrl || COVER_ILLUSTRATIONS.cafeTerrace);
  }, [avatarEditorOpen, authorProfile]);

  useEffect(() => {
    if (!rawUploadUrl) return;
    let active = true;
    void renderCroppedAvatarDataUrl(rawUploadUrl, zoom, panX, panY).then((cropped) => {
      if (active) setAvatarUrl(cropped);
    });
    return () => {
      active = false;
    };
  }, [rawUploadUrl, zoom, panX, panY]);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setRawUploadUrl(dataUrl);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
    pushToast('写真を読み込みました。スライダーで切り抜きを調整できます', 'info');
  };

  const handleBannerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const blobId = `banner-${Date.now()}`;
    await saveBlobData({
      id: blobId,
      name: file.name,
      mimeType: file.type,
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    setBannerUrl(dataUrl);
    pushToast('バナー画像を読み込みました', 'success');
  };

  const handleApply = async () => {
    let savedBlobId = authorProfile.avatarBlobId ?? null;
    if (avatarUrl.startsWith('data:image')) {
      savedBlobId = `avatar-${Date.now()}`;
      await saveBlobData({
        id: savedBlobId,
        name: 'custom-avatar.png',
        mimeType: 'image/png',
        dataUrl: avatarUrl,
        createdAt: new Date().toISOString(),
      });
    }

    const cleanHandle = handle.trim().startsWith('@')
      ? handle.trim()
      : `@${handle.trim() || 'sooou'}`;

    updateAuthorProfile({
      displayName: displayName.trim() || 'sooou`s vlog',
      handle: cleanHandle,
      bio: bio.trim(),
      avatarUrl,
      avatarBlobId: savedBlobId,
      avatarFrame,
      bannerUrl,
    });
    setAvatarEditorOpen(false);
  };

  const STUDIO_AVATAR_CHOICES: Array<{
    id: string;
    label: string;
    build: () => string;
  }> = [
    { id: 'av-default', label: '標準プリズム', build: () => defaultAvatarIcon },
    {
      id: 'av-mono-orange',
      label: '文字 S (オレンジ)',
      build: () => generateStudioAvatarDataUrl('monogram-tangerine'),
    },
    {
      id: 'av-mono-cobalt',
      label: '文字 S (コバルト)',
      build: () => generateStudioAvatarDataUrl('monogram-cobalt'),
    },
    {
      id: 'av-sunburst',
      label: 'リング光彩',
      build: () => generateStudioAvatarDataUrl('sunburst'),
    },
    {
      id: 'av-wave',
      label: '海辺ウェーブ',
      build: () => generateStudioAvatarDataUrl('wave'),
    },
    {
      id: 'av-lantern',
      label: '夜の月灯り',
      build: () => generateStudioAvatarDataUrl('lantern'),
    },
  ];

  return (
    <IOSSheet
      open={avatarEditorOpen}
      onClose={() => setAvatarEditorOpen(false)}
      title="アイコン＆プロフィール編集"
      maxWidth={640}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={() => setAvatarEditorOpen(false)}>
            キャンセル
          </button>
          <button id="save-avatar-profile-btn" type="button" className="btn-primary" onClick={() => void handleApply()}>
            <Check size={15} /> アイコンとプロフィールを保存
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Live Preview */}
        <div
          className="surface-subtle"
          style={{
            padding: 16,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <img
            src={avatarUrl}
            alt="新しいアイコンプレビュー"
            className={`avatar-img avatar-frame-${avatarFrame}`}
            style={{ width: 88, height: 88 }}
          />
          <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontWeight: 900, fontSize: '1rem' }}>{displayName || 'sooou`s vlog'}</div>
            <label className="btn-primary" style={{ alignSelf: 'flex-start', cursor: 'pointer', fontSize: '0.82rem' }}>
              <ImagePlus size={14} /> 自分の画像をアップロード
              <input type="file" accept="image/*" onChange={handleAvatarFile} style={{ display: 'none' }} />
            </label>
          </div>
        </div>

        {/* Crop Zoom & Pan controls when custom photo uploaded */}
        {rawUploadUrl && (
          <div className="surface-subtle" style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span>ズーム: <strong>{zoom.toFixed(2)}x</strong></span>
              <input
                type="range"
                min={1}
                max={2.6}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="atelier-range"
              />
            </label>
            <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span>横位置: <strong>{panX}%</strong></span>
              <input
                type="range"
                min={-60}
                max={60}
                value={panX}
                onChange={(e) => setPanX(Number(e.target.value))}
                className="atelier-range"
              />
            </label>
            <label style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span>縦位置: <strong>{panY}%</strong></span>
              <input
                type="range"
                min={-60}
                max={60}
                value={panY}
                onChange={(e) => setPanY(Number(e.target.value))}
                className="atelier-range"
              />
            </label>
          </div>
        )}

        {/* Built-in Studio Avatar Icons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} style={{ color: 'var(--accent)' }} />
            スタジオ生成アイコンから選ぶ
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {STUDIO_AVATAR_CHOICES.map((ch) => (
              <button
                key={ch.id}
                id={`preset-avatar-${ch.id}`}
                type="button"
                className="swatch-chip"
                onClick={() => {
                  setRawUploadUrl(null);
                  setAvatarUrl(ch.build());
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>

        {/* Frame Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ fontSize: '0.84rem' }}>アイコンの形・フレーム</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {FRAME_CHOICES.map((f) => (
              <button
                key={f.id}
                id={`avatar-frame-${f.id}`}
                type="button"
                className={`swatch-chip ${avatarFrame === f.id ? 'active' : ''}`}
                onClick={() => setAvatarFrame(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Name, Handle, Bio */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', flexDirection: 'column', gap: 4 }}>
            表示名
            <input
              id="profile-display-name-input"
              type="text"
              className="field-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', flexDirection: 'column', gap: 4 }}>
            ハンドル (@ID)
            <input
              id="profile-handle-input"
              type="text"
              className="field-input"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
            />
          </label>
        </div>

        <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', flexDirection: 'column', gap: 4 }}>
          自己紹介
          <textarea
            className="field-textarea"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </label>

        {/* Banner Image Selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong style={{ fontSize: '0.84rem' }}>プロフィールバナー画像</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STUDIO_IMAGE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`swatch-chip ${bannerUrl === p.url ? 'active' : ''}`}
                onClick={() => setBannerUrl(p.url)}
              >
                {p.label}
              </button>
            ))}
            <label className="btn-secondary" style={{ padding: '6px 11px', fontSize: '0.78rem', cursor: 'pointer' }}>
              <ImagePlus size={13} /> バナーアップロード
              <input type="file" accept="image/*" onChange={handleBannerFile} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
      </div>
    </IOSSheet>
  );
};
