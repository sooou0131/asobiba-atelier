import React, { useState } from 'react';
import { ExternalLink, Grid3X3, Images, Rows3 } from 'lucide-react';
import { useApp } from '../../store/AppContext';

interface MediaGalleryTabProps {
  onOpenPost: (postId: string) => void;
}

export const MediaGalleryTab: React.FC<MediaGalleryTabProps> = ({ onOpenPost }) => {
  const { allMediaItems, openLightbox } = useApp();
  const [layoutMode, setLayoutMode] = useState<'grid' | 'stream'>('grid');

  return (
    <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Images size={18} style={{ color: 'var(--accent)' }} />
          <strong style={{ fontSize: '1.02rem' }}>すべてのメディアを一気見</strong>
          <span className="pill-badge accent">{allMediaItems.length}枚</span>
        </div>

        <div className="segmented-control">
          <button
            id="media-mode-grid"
            type="button"
            className={`segmented-item ${layoutMode === 'grid' ? 'active' : ''}`}
            onClick={() => setLayoutMode('grid')}
          >
            {layoutMode === 'grid' && <span className="segmented-pill-bg" />}
            <Grid3X3 size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            タイル一覧
          </button>
          <button
            id="media-mode-stream"
            type="button"
            className={`segmented-item ${layoutMode === 'stream' ? 'active' : ''}`}
            onClick={() => setLayoutMode('stream')}
          >
            {layoutMode === 'stream' && <span className="segmented-pill-bg" />}
            <Rows3 size={13} style={{ marginRight: 4, verticalAlign: 'middle' }} />
            一気見ストリーム
          </button>
        </div>
      </div>

      {allMediaItems.length === 0 ? (
        <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
          まだ画像が投稿されていません。タイムラインから写真を複数枚貼って投稿できます。
        </div>
      ) : layoutMode === 'grid' ? (
        <div className="media-wall-grid">
          {allMediaItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className="media-wall-card"
              onClick={() => openLightbox('all', idx, item.postId)}
            >
              <img src={item.url} alt={item.caption || item.postTitle} loading="lazy" />
              <span className="media-wall-caption">{item.caption || item.postTitle}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="media-stream-list">
          {allMediaItems.map((item, idx) => (
            <article key={item.id} className="surface-subtle media-stream-card">
              <img
                src={item.url}
                alt={item.caption || item.postTitle}
                onClick={() => openLightbox('all', idx, item.postId)}
              />
              <div
                style={{
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{item.postTitle}</div>
                  {item.caption && item.caption !== item.postTitle && (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{item.caption}</div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                  onClick={() => onOpenPost(item.postId)}
                >
                  <ExternalLink size={13} /> ポストを見る
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
