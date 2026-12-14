import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Images,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import type { LightboxImageItem } from '../../types';

interface MediaLightboxProps {
  onJumpToPost?: (postId: string) => void;
}

export const MediaLightbox: React.FC<MediaLightboxProps> = ({ onJumpToPost }) => {
  const {
    lightbox,
    closeLightbox,
    setLightboxIndex,
    setLightboxScope,
    allMediaItems,
    posts,
  } = useApp();

  const [zoomed, setZoomed] = useState(false);
  const swipeStartX = useRef<number | null>(null);

  const items: LightboxImageItem[] = useMemo(() => {
    if (lightbox.scope === 'post' && lightbox.postId) {
      const target = posts.find((p) => p.id === lightbox.postId && !p.deletedAt);
      if (target) {
        return target.images.map((img) => ({
          id: `${target.id}:${img.id}`,
          url: img.url,
          caption: img.caption || target.title,
          postId: target.id,
          postTitle: target.title,
          postCreatedAt: target.createdAt,
        }));
      }
    }
    return allMediaItems;
  }, [allMediaItems, lightbox.postId, lightbox.scope, posts]);

  const safeIdx = Math.max(0, Math.min(lightbox.index, Math.max(0, items.length - 1)));
  const current = items[safeIdx] ?? null;

  useEffect(() => {
    setZoomed(false);
  }, [safeIdx, lightbox.open]);

  useEffect(() => {
    if (!lightbox.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight' && items.length > 1) {
        setLightboxIndex((safeIdx + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        setLightboxIndex((safeIdx - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeLightbox, items.length, lightbox.open, safeIdx, setLightboxIndex]);

  if (!lightbox.open || !current) {
    return null;
  }

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = current.url;
    a.download = `sooous-vlog-${safeIdx + 1}.jpg`;
    a.click();
  };

  return (
    <div
      id="media-lightbox-modal"
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="メディア一気見ライトボックス"
      onClick={closeLightbox}
    >
      {/* Top Controls */}
      <div className="lightbox-topbar" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span
            className="pill-badge"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.28)',
            }}
          >
            {safeIdx + 1} / {items.length}
          </span>

          {lightbox.postId && (
            <div
              className="segmented-control"
              style={{
                background: 'rgba(255,255,255,0.12)',
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            >
              <button
                type="button"
                className={`segmented-item ${lightbox.scope === 'post' ? 'active' : ''}`}
                style={{ color: '#fff' }}
                onClick={() => setLightboxScope('post')}
              >
                {lightbox.scope === 'post' && (
                  <span
                    className="segmented-pill-bg"
                    style={{ background: 'rgba(255,255,255,0.24)' }}
                  />
                )}
                このポスト
              </button>
              <button
                id="lightbox-scope-all-btn"
                type="button"
                className={`segmented-item ${lightbox.scope === 'all' ? 'active' : ''}`}
                style={{ color: '#fff' }}
                onClick={() => setLightboxScope('all')}
              >
                {lightbox.scope === 'all' && (
                  <span
                    className="segmented-pill-bg"
                    style={{ background: 'rgba(255,255,255,0.24)' }}
                  />
                )}
                <Images size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                すべて一気見 ({allMediaItems.length})
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {onJumpToPost && (
            <button
              type="button"
              className="btn-secondary"
              style={{
                background: 'rgba(255,255,255,0.16)',
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.28)',
              }}
              onClick={() => {
                const pid = current.postId;
                closeLightbox();
                onJumpToPost(pid);
              }}
            >
              <ExternalLink size={14} /> 元のポスト
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.28)',
            }}
            onClick={() => setZoomed((z) => !z)}
            aria-label="拡大切り替え"
          >
            {zoomed ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          </button>
          <button
            type="button"
            className="btn-icon"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.28)',
            }}
            onClick={handleDownload}
            aria-label="画像を保存"
          >
            <Download size={16} />
          </button>
          <button
            id="lightbox-close-btn"
            type="button"
            className="btn-icon"
            style={{
              background: 'rgba(255,255,255,0.22)',
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.35)',
            }}
            onClick={closeLightbox}
            aria-label="閉じる"
          >
            <X size={17} />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div
        className="lightbox-stage"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          swipeStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStartX.current === null || items.length <= 1) return;
          const dx = e.clientX - swipeStartX.current;
          swipeStartX.current = null;
          if (dx < -55) setLightboxIndex((safeIdx + 1) % items.length);
          else if (dx > 55) setLightboxIndex((safeIdx - 1 + items.length) % items.length);
        }}
      >
        {items.length > 1 && (
          <button
            id="lightbox-prev-btn"
            type="button"
            className="lightbox-nav-btn"
            style={{ left: 14 }}
            onClick={() => setLightboxIndex((safeIdx - 1 + items.length) % items.length)}
            aria-label="前の画像"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <img
          key={current.id}
          src={current.url}
          alt={current.caption || current.postTitle}
          className="lightbox-main-img"
          onClick={() => setZoomed((z) => !z)}
          style={{
            transform: zoomed ? 'scale(1.55)' : 'scale(1)',
            cursor: zoomed ? 'zoom-out' : 'zoom-in',
          }}
        />

        {items.length > 1 && (
          <button
            id="lightbox-next-btn"
            type="button"
            className="lightbox-nav-btn"
            style={{ right: 14 }}
            onClick={() => setLightboxIndex((safeIdx + 1) % items.length)}
            aria-label="次の画像"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Caption */}
      <div
        style={{
          textAlign: 'center',
          padding: '4px 20px',
          fontSize: '0.86rem',
          color: 'rgba(255,255,255,0.88)',
        }}
      >
        <strong>{current.postTitle}</strong>
        {current.caption && current.caption !== current.postTitle ? ` — ${current.caption}` : ''}
      </div>

      {/* Bottom Thumbnail Filmstrip */}
      {items.length > 1 && (
        <div className="lightbox-filmstrip" onClick={(e) => e.stopPropagation()}>
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`lightbox-thumb ${idx === safeIdx ? 'active' : ''}`}
              onClick={() => setLightboxIndex(idx)}
              aria-label={`画像 ${idx + 1}`}
            >
              <img src={item.url} alt={item.caption || item.postTitle} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
