import React, { useState } from 'react';
import { FileEdit, ImagePlus, Send, Sparkles, X } from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../../data/seedData';
import { saveBlobData } from '../../storage/localDb';
import { useApp } from '../../store/AppContext';
import { fileToDataUrl } from '../../sync/onlineServices';
import type { PostImage } from '../../types';

interface QuickComposerProps {
  onOpenFullEditor: () => void;
}

export const QuickComposer: React.FC<QuickComposerProps> = ({ onOpenFullEditor }) => {
  const { authorProfile, savePost, setAvatarEditorOpen, pushToast } = useApp();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsInput, setTagsInput] = useState('日常vlog');
  const [images, setImages] = useState<PostImage[]>([]);
  const [status, setStatus] = useState<'published' | 'local-draft'>('published');
  const [showPresetPicker, setShowPresetPicker] = useState(false);

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const added: PostImage[] = [];
    for (const file of files) {
      const dataUrl = await fileToDataUrl(file);
      const blobId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobData({
        id: blobId,
        name: file.name,
        mimeType: file.type,
        dataUrl,
        createdAt: new Date().toISOString(),
      });
      added.push({
        id: blobId,
        url: dataUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
        blobId,
      });
    }
    setImages((prev) => [...prev, ...added]);
    pushToast(`${added.length}枚の画像を添付しました`, 'success');
    e.target.value = '';
  };

  const handleAddPreset = (url: string, label: string) => {
    setImages((prev) => [
      ...prev,
      { id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, url, caption: label },
    ]);
  };

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim() && images.length === 0) {
      pushToast('テキストか画像を入力してください', 'warning');
      return;
    }
    const cleanTitle = title.trim() || body.trim().split('\n')[0].slice(0, 38) || 'フォトログ';
    const cleanBody = body.trim() || cleanTitle;
    const tags = tagsInput
      .split(/[,、\s]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);

    const nowIso = new Date().toISOString();
    savePost({
      id: `post-${Date.now().toString(36)}`,
      title: cleanTitle,
      subtitle: `${authorProfile.handle} のタイムラインメモ`,
      bodyMarkdown: cleanBody,
      images,
      tags: tags.length > 0 ? tags : ['vlog'],
      mood: 'ひらめき',
      reactions: { sparkle: 0, focus: 0, coffee: 0, music: 0 },
      replies: [],
      bookmarked: false,
      status,
      readingMinutes: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      revision: 0,
    });

    setTitle('');
    setBody('');
    setImages([]);
    setShowPresetPicker(false);
  };

  return (
    <form
      className="surface-card"
      onSubmit={handlePostSubmit}
      style={{
        padding: 'var(--space-card)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'flex-start',
      }}
    >
      <button
        type="button"
        onClick={() => setAvatarEditorOpen(true)}
        title="アイコンを変更"
        style={{ flexShrink: 0, padding: 0 }}
      >
        <img
          src={authorProfile.avatarUrl}
          alt={authorProfile.displayName}
          className={`avatar-img avatar-frame-${authorProfile.avatarFrame}`}
          style={{ width: 44, height: 44 }}
        />
      </button>

      <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input
          id="quick-compose-title"
          type="text"
          className="field-input"
          placeholder="いま何してる？（タイトル・見出し）"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ fontWeight: 800 }}
        />
        <textarea
          id="quick-compose-body"
          className="field-textarea"
          rows={2}
          placeholder="本文・気づき・Markdownメモを書く..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />

        {/* Selected image thumbnails */}
        {images.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {images.map((im) => (
              <div
                key={im.id}
                style={{
                  position: 'relative',
                  width: 74,
                  height: 74,
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <img
                  src={im.url}
                  alt={im.caption || '添付画像'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((x) => x.id !== im.id))}
                  aria-label="画像を削除"
                  style={{
                    position: 'absolute',
                    top: 3,
                    right: 3,
                    width: 20,
                    height: 20,
                    borderRadius: 999,
                    background: 'rgba(15, 20, 28, 0.78)',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Preset Studio Image Picker */}
        {showPresetPicker && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STUDIO_IMAGE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="swatch-chip"
                onClick={() => handleAddPreset(p.url, p.label)}
              >
                + {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Action Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <label className="btn-secondary" style={{ padding: '6px 11px', fontSize: '0.78rem', cursor: 'pointer' }}>
              <ImagePlus size={14} /> 複数画像を追加
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultiFileUpload}
                style={{ display: 'none' }}
              />
            </label>

            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={() => setShowPresetPicker((s) => !s)}
            >
              <Sparkles size={13} /> スタジオ画像
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 11px', fontSize: '0.78rem' }}
              onClick={onOpenFullEditor}
            >
              <FileEdit size={13} /> 詳細エディタ
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <input
              type="text"
              className="field-input"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="タグ"
              style={{ width: 92, padding: '6px 10px', fontSize: '0.78rem' }}
              aria-label="タグ"
            />
            <select
              className="field-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'published' | 'local-draft')}
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.78rem' }}
              aria-label="公開ステータス"
            >
              <option value="published">公開</option>
              <option value="local-draft">下書き</option>
            </select>
            <button id="quick-compose-submit" type="submit" className="btn-primary" style={{ padding: '7px 15px', fontSize: '0.82rem' }}>
              <Send size={14} /> ポストする
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
