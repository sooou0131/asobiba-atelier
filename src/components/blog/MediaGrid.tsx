import React from 'react';
import type { PostImage } from '../../types';

interface MediaGridProps {
  images: PostImage[];
  onImageClick: (index: number) => void;
}

export const MediaGrid: React.FC<MediaGridProps> = ({ images, onImageClick }) => {
  if (!images || images.length === 0) return null;

  const display = images.slice(0, 4);
  const extraCount = images.length - 4;
  const countClass =
    display.length === 1
      ? 'media-mosaic-1'
      : display.length === 2
        ? 'media-mosaic-2'
        : display.length === 3
          ? 'media-mosaic-3'
          : 'media-mosaic-4';

  return (
    <div className={`media-mosaic ${countClass}`} onClick={(e) => e.stopPropagation()}>
      {display.map((img, idx) => (
        <button
          key={img.id}
          type="button"
          className={`media-tile media-tile-${idx}`}
          onClick={() => onImageClick(idx)}
          aria-label={img.caption || `画像 ${idx + 1} を拡大表示`}
        >
          <img
            src={img.url}
            alt={img.caption || `投稿画像 ${idx + 1}`}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          {idx === 3 && extraCount > 0 && (
            <span className="media-more-overlay">+{extraCount}</span>
          )}
        </button>
      ))}
    </div>
  );
};
