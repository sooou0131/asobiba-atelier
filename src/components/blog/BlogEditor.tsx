import React, { useState } from 'react';
import { CalendarPlus, ImagePlus, Save, Send } from 'lucide-react';
import type { BlogPost } from '../../types';
import { useApp } from '../../store/AppContext';
import { COVER_ILLUSTRATIONS, formatDateISO } from '../../data/seedData';
import { saveBlobData } from '../../storage/localDb';
import { fileToDataUrl } from '../../sync/onlineServices';
import { IOSSheet } from '../glass/IOSSheet';
import { MarkdownRenderer } from './MarkdownRenderer';

const PRESET_COVERS = [
  { label: '勉強デスク', url: COVER_ILLUSTRATIONS.studyDesk },
  { label: 'ガラスプリズム', url: COVER_ILLUSTRATIONS.glassPrism },
  { label: '夜の港ランプ', url: COVER_ILLUSTRATIONS.nightMusic },
];

const MOOD_CHOICES = ['ひらめき', '集中', 'ひと息', 'リズム', 'おだやか'];

interface BlogEditorProps {
  open: boolean;
  initialPost: BlogPost | null;
  onClose: () => void;
}

export const BlogEditor: React.FC<BlogEditorProps> = ({ open, initialPost, onClose }) => {
  const { savePost, studyLogs, subjects, pushToast } = useApp();

  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialPost?.subtitle ?? '');
  const [bodyMarkdown, setBodyMarkdown] = useState(
    initialPost?.bodyMarkdown ?? '## 今日のメモ\n\n思ったことや勉強して気づいたことを自由に書きましょう。\n'
  );
  const [coverUrl, setCoverUrl] = useState(initialPost?.coverUrl ?? COVER_ILLUSTRATIONS.studyDesk);
  const [tagsInput, setTagsInput] = useState(initialPost?.tags.join(', ') ?? '日常メモ, 学び');
  const [mood, setMood] = useState(initialPost?.mood ?? 'ひらめき');
  const [previewMode, setPreviewMode] = useState<'split' | 'edit' | 'preview'>('split');

  React.useEffect(() => {
    if (open) {
      setTitle(initialPost?.title ?? '');
      setSubtitle(initialPost?.subtitle ?? '');
      setBodyMarkdown(
        initialPost?.bodyMarkdown ??
          '## 今日のメモ\n\n思ったことや勉強して気づいたことを自由に書きましょう。\n'
      );
      setCoverUrl(initialPost?.coverUrl ?? COVER_ILLUSTRATIONS.studyDesk);
      setTagsInput(initialPost?.tags.join(', ') ?? '日常メモ, 学び');
      setMood(initialPost?.mood ?? 'ひらめき');
    }
  }, [open, initialPost]);

  const insertSnippet = (snippet: string) => {
    setBodyMarkdown((prev) => `${prev.trimEnd()}\n\n${snippet}\n`);
  };

  const insertTodayStudySummary = () => {
    const today = formatDateISO(new Date());
    const todayLogs = studyLogs.filter((l) => !l.deletedAt && l.date === today);
    const totalMins = todayLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
    const lines = todayLogs.map((l) => {
      const sub = subjects.find((s) => s.id === l.subjectId);
      return `- **${sub?.name ?? '自習'}**: ${l.durationMinutes}分（${l.note || '集中'}）`;
    });
    const block =
      `## 今日の勉強サマリー (${today})\n` +
      `合計 **${totalMins}分** 学習しました。\n` +
      (lines.length > 0 ? lines.join('\n') : '- まだ記録がありません（カレンダーから追加できます）');
    insertSnippet(block);
    pushToast('今日の勉強記録をMarkdownに差し込みました', 'info');
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const blobId = `cover-${Date.now()}`;
    await saveBlobData({
      id: blobId,
      name: file.name,
      mimeType: file.type,
      dataUrl,
      createdAt: new Date().toISOString(),
    });
    setCoverUrl(dataUrl);
    pushToast('カバー画像をローカル保存しました', 'success');
  };

  const handleSave = (status: 'local-draft' | 'published') => {
    const cleanTitle = title.trim() || '無題のノート';
    const tags = tagsInput
      .split(/[,、\s]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);

    const nowIso = new Date().toISOString();
    savePost({
      id: initialPost?.id ?? `post-${Date.now().toString(36)}`,
      title: cleanTitle,
      subtitle: subtitle.trim() || 'sooou`s vlog からのノート',
      bodyMarkdown,
      coverUrl,
      tags: tags.length > 0 ? tags : ['日記'],
      mood,
      reactions: initialPost?.reactions ?? { sparkle: 1, focus: 0, coffee: 0, music: 0 },
      bookmarked: initialPost?.bookmarked ?? false,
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
      title={initialPost ? '記事を編集する' : '新しいブログ記事を書く'}
      maxWidth={920}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
          <input
            id="blog-editor-title"
            type="text"
            className="field-input"
            placeholder="記事タイトル（例：今日の勉強の発見と3D実験）"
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

        {/* Cover & Mood */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {PRESET_COVERS.map((c) => (
            <button
              key={c.url}
              type="button"
              className={coverUrl === c.url ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setCoverUrl(c.url)}
              style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            >
              {c.label}
            </button>
          ))}
          <label className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.78rem', cursor: 'pointer' }}>
            <ImagePlus size={14} /> 画像を添付
            <input type="file" accept="image/*" onChange={handleCoverUpload} style={{ display: 'none' }} />
          </label>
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
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '5px 11px', fontSize: '0.76rem', color: 'var(--accent-2)' }}
              onClick={insertTodayStudySummary}
            >
              <CalendarPlus size={14} /> 今日の勉強記録を差し込む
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
              rows={11}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', lineHeight: 1.65 }}
            />
          )}

          {previewMode !== 'edit' && (
            <div
              className="surface-subtle"
              style={{ padding: 14, maxHeight: 310, overflowY: 'auto' }}
            >
              <MarkdownRenderer markdown={bodyMarkdown} />
            </div>
          )}
        </div>

        {/* Save Buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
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
        </div>
      </div>
    </IOSSheet>
  );
};
