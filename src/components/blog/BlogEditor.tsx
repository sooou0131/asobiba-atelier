import React, { useState } from 'react';
import { ImagePlus, Save, Send, X } from 'lucide-react';
import type { BlogPost, PostImage } from '../../types';
import { useApp } from '../../store/AppContext';
import { STUDIO_IMAGE_PRESETS } from '../../data/seedData';
import { saveBlobData } from '../../storage/localDb';
import { fileToDataUrl } from '../../sync/onlineServices';
import { IOSSheet } from '../glass/IOSSheet';
import { MarkdownRenderer } from './MarkdownRenderer';

const MOOD_CHOICES = ['ひらめき', '集中', 'ひと息', 'リズム', 'おだやか'];

interface BlogEditorProps {
  open: boolean;
  initialPost: BlogPost | null;
  onClose: () => void;
}

export const BlogEditor: React.FC<BlogEditorProps> = ({ open, initialPost, onClose }) => {
  const { savePost, authorProfile, pushToast } = useApp();

  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? '');
  const [bodyMarkdown, setBodyMarkdown] = useState(
    initialPost?.bodyMarkdown ?? '## 今日のメモ\n\n思ったことや写真の感想を自由に書きましょう。\n'
  );
  const [images, setImages] = useState<PostImage[]>(initialPost?.images ?? []);
  const [tagsInput, setTagsInput] = useState(initialPost?.tags.join(', ') ?? '日常メモ, 学び');
  const [mood, setMood] = useState(initialPost?.mood ?? 'ひらめき');
  const [previewMode, setPreviewMode] = useState<'split' | 'edit' | 'preview'>('split');

  React.useEffect(() => {
    if (open) {
      setTitle(initialPost?.title ?? '');
      setSubtitle(initialPost?.subtitle ?? '');
      setBodyMarkdown(
        initialPost?.bodyMarkdown ??
          '## 今日のメモ\n\n思ったことや写真の感想を自由に書きましょう。\n'
      );
      setImages(initialPost?.images ?? []);
      setTagsInput(initialPost?.tags.join(', ') ?? '日常メモ, 学び');
      setMood(initialPost?.mood ?? 'ひらめき');
    }
  }, [open, initialPost]);

  const insertSnippet = (snippet: string) => {
    setBodyMarkdown((prev) => `${prev.trimEnd()}\n\n${snippet}\n`);
  };

  const handleMultiImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const uploaded: PostImage[] = [];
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
      uploaded.push({
        id: blobId,
        url: dataUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
        blobId,
      });
    }
    setImages((prev) => [...prev, ...uploaded]);
    pushToast(`${uploaded.length}枚の画像をローカル保存しました`, 'success');
    e.target.value = '';
  };

  const handleSave = (status: 'local-draft' | 'published') => {
    const cleanTitle = title.trim() || '無題のポスト';
    const tags = tagsInput
      .split(/[,、\s]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);

    const nowIso = new Date().toISOString();
    savePost({
      id: initialPost?.id ?? `post-${Date.now().toString(36)}`,
      title: cleanTitle,
      subtitle: subtitle.trim() || `${authorProfile.handle} からのノート`,
      bodyMarkdown,
      images,
      tags: tags.length > 0 ? tags : ['日記'],
      mood,
      reactions: initialPost?.reactions ?? { sparkle: 1, focus: 0, coffee: 0, music: 0 },
      replies: initialPost?.replies ?? [],
      bookmarked: initialPost?.bookmarked ?? false,
      pinned: initialPost?.pinned ?? false,
      status,
      readingMinutes: 1,
      createdAt: initialPost?.createdAt ?? nowIso,
      updatedAt: nowIso,
      revision: initialPost?.revision ?? 0,
    });
    onClose();
  };

  return (
    <IOSSheet
      open={open}
      onClose={onClose}
      title={initialPost ? 'ポストを編集する' : '詳細Markdownエディタで書く'}
      maxWidth={920}
      footer={
        <>
          <button
            id="blog-save-draft"
            type="button"
            className="btn-secondary"
            onClick={() => handleSave('local-draft')}
          >
            <Save size={15} /> ローカル下書きとして保存
          </button>
          <button
            id="blog-save-publish"
            type="button"
            className="btn-primary"
            onClick={() => handleSave('published')}
          >
            <Send size={15} /> 公開・同期キューに保存
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
          <input
            id="blog-editor-title"
            type="text"
            className="field-input"
            placeholder="タイトル（タイムラインの見出し）"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ fontSize: '1.05rem', fontWeight: 800 }}
          />
          <input
            id="blog-editor-subtitle"
            type="text"
            className="field-input"
            placeholder="サブタイトル・ひとこと要約"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </div>

        {/* Multi-image manager */}
        <div className="surface-subtle" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <label className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.78rem', cursor: 'pointer' }}>
              <ImagePlus size={14} /> 複数画像をアップロード
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleMultiImageUpload}
                style={{ display: 'none' }}
              />
            </label>
            {STUDIO_IMAGE_PRESETS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setImages((prev) => [
                    ...prev,
                    { id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, url: c.url, caption: c.label },
                  ])
                }
                style={{ padding: '5px 10px', fontSize: '0.75rem' }}
              >
                + {c.label}
              </button>
            ))}
          </div>

          {images.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  style={{
                    width: 124,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ position: 'relative', height: 76, borderRadius: 10, overflow: 'hidden' }}>
                    <img
                      src={img.url}
                      alt={img.caption || `画像 ${idx + 1}`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((x) => x.id !== img.id))}
                      aria-label="画像を削除"
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        width: 22,
                        height: 22,
                        borderRadius: 999,
                        background: 'rgba(15, 20, 28, 0.8)',
                        color: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="キャプション"
                    value={img.caption ?? ''}
                    onChange={(e) =>
                      setImages((prev) =>
                        prev.map((x) => (x.id === img.id ? { ...x, caption: e.target.value } : x))
                      )
                    }
                    style={{ padding: '4px 7px', fontSize: '0.72rem' }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {MOOD_CHOICES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMood(m)}
              className={`swatch-chip ${mood === m ? 'active' : ''}`}
            >
              {m}
            </button>
          ))}
          <input
            type="text"
            className="field-input"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="タグ (カンマ区切り)"
            style={{ flex: '1 1 180px' }}
          />
        </div>

        {/* Toolbar & View Switch */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button type="button" className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => insertSnippet('## 見出し')}>
              見出し
            </button>
            <button type="button" className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => insertSnippet('- [ ] やること')}>
              チェックリスト
            </button>
            <button type="button" className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => insertSnippet('> ここに大切なメモを書く')}>
              引用
            </button>
            <button type="button" className="btn-secondary" style={{ padding: '5px 10px', fontSize: '0.76rem' }} onClick={() => insertSnippet('```ts\nconst note = "sooou`s vlog";\n```')}>
              コード
            </button>
          </div>

          <div className="segmented-control">
            {(['split', 'edit', 'preview'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                className={`segmented-item ${previewMode === mode ? 'active' : ''}`}
                onClick={() => setPreviewMode(mode)}
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                {previewMode === mode && <span className="segmented-pill-bg" />}
                {mode === 'split' ? '分割' : mode === 'edit' ? '編集' : 'プレビュー'}
              </button>
            ))}
          </div>
        </div>

        {/* Editor + Live Preview */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: previewMode === 'split' ? 'repeat(auto-fit, minmax(260px, 1fr))' : '1fr',
            gap: 12,
          }}
        >
          {previewMode !== 'preview' && (
            <textarea
              id="blog-editor-body"
              className="field-textarea"
              rows={10}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', lineHeight: 1.65 }}
            />
          )}

          {previewMode !== 'edit' && (
            <div
              className="surface-subtle"
              style={{ padding: 14, maxHeight: 300, overflowY: 'auto' }}
            >
              <MarkdownRenderer markdown={bodyMarkdown} />
            </div>
          )}
        </div>
      </div>
    </IOSSheet>
  );
};
