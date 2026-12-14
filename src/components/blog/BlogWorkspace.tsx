import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Cloud,
  Download,
  Edit3,
  HardDrive,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { BlogPost, StickerKey } from '../../types';
import { useApp } from '../../store/AppContext';
import { useLongPress } from '../../hooks/useLongPress';
import { useViewportRegime } from '../../hooks/useViewportRegime';
import { buildStandalonePostHtml } from '../../sync/onlineServices';
import { StickerIcon } from '../common/AppIcons';
import { IOSSheet } from '../glass/IOSSheet';
import { BlogEditor } from './BlogEditor';
import { MarkdownRenderer } from './MarkdownRenderer';

const STICKER_META: Array<{ key: StickerKey; label: string; color: string }> = [
  { key: 'sparkle', label: 'ひらめき', color: '#E99628' },
  { key: 'focus', label: '集中', color: '#E76F51' },
  { key: 'coffee', label: 'ひと息', color: '#2A9D8F' },
  { key: 'music', label: 'リズム', color: '#2667FF' },
];

function spawnConfettiBurst(clientX: number, clientY: number, color: string): void {
  if (typeof document === 'undefined') return;
  const palette = [color, '#F5B841', '#2A9D8F', '#E76F51'];
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement('span');
    dot.className = 'confetti-dot';
    dot.style.left = `${clientX}px`;
    dot.style.top = `${clientY}px`;
    dot.style.background = palette[i % palette.length];
    const tx = (Math.random() - 0.5) * 90;
    const ty = -24 - Math.random() * 54;
    dot.style.setProperty('--tx', `${tx.toFixed(0)}px`);
    dot.style.setProperty('--ty', `${ty.toFixed(0)}px`);
    document.body.appendChild(dot);
    window.setTimeout(() => dot.remove(), 680);
  }
}

interface BlogCardItemProps {
  post: BlogPost;
  selected?: boolean;
  onOpen: (post: BlogPost) => void;
  onEdit: (post: BlogPost) => void;
  onReact: (postId: string, key: StickerKey, e: React.MouseEvent) => void;
}

const BlogCardItem: React.FC<BlogCardItemProps> = ({
  post,
  selected,
  onOpen,
  onEdit,
  onReact,
}) => {
  const { togglePostBookmark, deletePost, setContextMenu, pushToast } = useApp();
  const [lifted, setLifted] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const openMenu = (x: number, y: number) => {
    setLifted(true);
    window.setTimeout(() => setLifted(false), 380);
    setContextMenu({
      x,
      y,
      title: post.title,
      actions: [
        { id: 'read', label: '記事を読む', iconKey: 'read', onSelect: () => onOpen(post) },
        { id: 'edit', label: '編集する', iconKey: 'edit', onSelect: () => onEdit(post) },
        {
          id: 'bookmark',
          label: post.bookmarked ? 'ブックマーク解除' : 'ブックマーク',
          iconKey: 'bookmark',
          onSelect: () => togglePostBookmark(post.id),
        },
        {
          id: 'export-html',
          label: 'HTMLページ書き出し',
          iconKey: 'export',
          onSelect: () => {
            const html = buildStandalonePostHtml(post);
            const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${post.id}.html`;
            a.click();
            URL.revokeObjectURL(url);
            pushToast('公開用HTMLファイルを書き出しました', 'success');
          },
        },
        {
          id: 'delete',
          label: '削除する',
          iconKey: 'delete',
          destructive: true,
          onSelect: () => deletePost(post.id),
        },
      ],
    });
  };

  const { handlers, wasTriggered } = useLongPress({
    onTrigger: openMenu,
  });

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className={`surface-card interactive blog-card ${lifted ? 'long-press-lifted' : ''}`}
      style={{
        borderColor: selected ? 'var(--accent)' : undefined,
        boxShadow: selected ? '0 0 0 2px var(--accent-soft)' : undefined,
      }}
      {...handlers}
      onClick={() => {
        if (!wasTriggered()) onOpen(post);
      }}
    >
      <div className="blog-card-cover">
        {!imgFailed && (
          <img
            src={post.coverUrl}
            alt={post.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        )}
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            display: 'flex',
            gap: 6,
          }}
        >
          <span
            className={`pill-badge ${post.status === 'local-draft' ? 'accent' : 'teal'}`}
            style={{ background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(8px)' }}
          >
            {post.status === 'local-draft' ? (
              <>
                <HardDrive size={11} /> ローカル下書き
              </>
            ) : (
              <>
                <Cloud size={11} /> 公開・同期
              </>
            )}
          </span>
        </div>

        <button
          type="button"
          aria-label="ブックマーク"
          onClick={(e) => {
            e.stopPropagation();
            togglePostBookmark(post.id);
          }}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 32,
            height: 32,
            borderRadius: 999,
            background: post.bookmarked ? 'var(--accent)' : 'rgba(20,24,30,0.52)',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Bookmark size={14} fill={post.bookmarked ? '#fff' : 'none'} />
        </button>
      </div>

      <div className="blog-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <span className="pill-badge">{post.mood}</span>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            読了目安 {post.readingMinutes}分
          </span>
        </div>

        <h3 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{post.title}</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{post.subtitle}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {post.tags.map((t) => (
            <span key={t} style={{ fontSize: '0.73rem', color: 'var(--accent-strong)', fontWeight: 700 }}>
              #{t}
            </span>
          ))}
        </div>

        <div className="sticker-row" onClick={(e) => e.stopPropagation()}>
          {STICKER_META.map((st) => (
            <button
              key={st.key}
              type="button"
              className="sticker-btn"
              onClick={(e) => onReact(post.id, st.key, e)}
              title={st.label}
            >
              <StickerIcon sticker={st.key} size={13} />
              <span>{post.reactions[st.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.article>
  );
};

export const BlogWorkspace: React.FC = () => {
  const {
    posts,
    reactToPost,
    deletePost,
    togglePostBookmark,
    effectiveOnline,
    pushToast,
  } = useApp();

  const { regime } = useViewportRegime();
  const [query, setQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'all' | 'local-draft' | 'published' | 'bookmarked'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [readingPostId, setReadingPostId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const visiblePosts = useMemo(() => {
    return posts
      .filter((p) => !p.deletedAt)
      .filter((p) => {
        if (filterScope === 'local-draft') return p.status === 'local-draft';
        if (filterScope === 'published') return p.status === 'published';
        if (filterScope === 'bookmarked') return p.bookmarked;
        return true;
      })
      .filter((p) => (selectedTag ? p.tags.includes(selectedTag) : true))
      .filter((p) => {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.bodyMarkdown.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      });
  }, [posts, filterScope, selectedTag, query]);

  const readingPost = useMemo(
    () => posts.find((p) => p.id === readingPostId && !p.deletedAt) ?? null,
    [posts, readingPostId]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    posts.filter((p) => !p.deletedAt).forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).slice(0, 10);
  }, [posts]);

  const handleReact = (postId: string, key: StickerKey, e: React.MouseEvent) => {
    const meta = STICKER_META.find((s) => s.key === key);
    spawnConfettiBurst(e.clientX, e.clientY, meta?.color ?? '#E76F51');
    reactToPost(postId, key);
  };

  const handleExportHtml = (post: BlogPost) => {
    const html = buildStandalonePostHtml(post);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${post.id}.html`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(
      effectiveOnline
        ? '公開用HTMLを書き出しました（そのままGitHub Pages等へ共有できます）'
        : 'オフラインでHTMLファイルをローカル書き出ししました',
      'success'
    );
  };

  const heroPost = visiblePosts[0] ?? null;
  const restPosts = visiblePosts.slice(1);
  const useUltrawideSplit = regime === 'ultrawide' && Boolean(readingPost);

  React.useEffect(() => {
    setHeroImgFailed(false);
  }, [heroPost?.coverUrl]);

  const renderReaderContent = (post: BlogPost) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <img
        src={post.coverUrl}
        alt={post.title}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        style={{ width: '100%', maxHeight: 240, objectFit: 'cover', borderRadius: 18 }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="pill-badge">{post.mood}</span>
          <span className="pill-badge teal">
            {post.status === 'local-draft' ? 'ローカル下書き' : '公開・同期済み'}
          </span>
          {post.tags.map((t) => (
            <span key={t} className="pill-badge">
              #{t}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => togglePostBookmark(post.id)}
          >
            <Bookmark size={14} /> {post.bookmarked ? '保存済み' : '保存'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleExportHtml(post)}
          >
            <Download size={14} /> HTML書き出し
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setEditingPost(post);
              setReadingPostId(null);
              setEditorOpen(true);
            }}
          >
            <Edit3 size={14} /> 編集
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="削除"
            onClick={() => {
              deletePost(post.id);
              setReadingPostId(null);
            }}
            style={{ color: '#dc2626' }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <MarkdownRenderer markdown={post.bodyMarkdown} />

      <div className="sticker-row" style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
        {STICKER_META.map((st) => (
          <button
            key={st.key}
            type="button"
            className="sticker-btn"
            onClick={(e) => handleReact(post.id, st.key, e)}
          >
            <StickerIcon sticker={st.key} size={13} />
            <span>{st.label}</span>
            <span>{post.reactions[st.key] ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <section aria-label="ブログとクリエイティブノート">
      <div className="section-header-row">
        <div className="section-title-group">
          <h1 className="section-title">sooou`s vlog ブログ & ノート</h1>
          <p className="section-subtitle">
            ローカルでサクサク書いて、リアクションや勉強ログを楽しく彩る（長押し・右クリックでメニュー）
          </p>
        </div>

        <button
          id="new-blog-post-btn"
          type="button"
          className="btn-primary"
          onClick={() => {
            setEditingPost(null);
            setEditorOpen(true);
          }}
        >
          <Plus size={16} /> 記事を書く
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="surface-card"
        style={{
          padding: 12,
          marginBottom: 'var(--space-gap)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            id="blog-search-input"
            type="search"
            className="field-input"
            placeholder="キーワード・タグで検索..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 34 }}
          />
        </div>

        <div className="segmented-control">
          {(
            [
              { id: 'all', label: 'すべて' },
              { id: 'local-draft', label: 'ローカル下書き' },
              { id: 'published', label: '公開・同期' },
              { id: 'bookmarked', label: '保存済み' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`segmented-item ${filterScope === item.id ? 'active' : ''}`}
              onClick={() => setFilterScope(item.id)}
            >
              {filterScope === item.id && <span className="segmented-pill-bg" />}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tag filter chips */}
      {allTags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 'var(--space-gap)' }}>
          <button
            type="button"
            className={`swatch-chip ${selectedTag === null ? 'active' : ''}`}
            onClick={() => setSelectedTag(null)}
          >
            # すべて
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`swatch-chip ${selectedTag === tag ? 'active' : ''}`}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      <div className={useUltrawideSplit ? 'blog-ultrawide-split' : undefined}>
        <div>
          {/* Featured Hero Card */}
          {heroPost ? (
            <motion.article
              layout
              className="surface-card interactive blog-hero-card"
              onClick={() => setReadingPostId(heroPost.id)}
            >
              <div className="blog-hero-media">
                {!heroImgFailed && (
                  <img
                    src={heroPost.coverUrl}
                    alt={heroPost.title}
                    onError={() => setHeroImgFailed(true)}
                  />
                )}
              </div>
              <div className="blog-hero-content">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span className="pill-badge accent">
                      <Sparkles size={12} /> ピックアップノート
                    </span>
                    <span className="pill-badge">{heroPost.mood}</span>
                    <span className="pill-badge teal">
                      {heroPost.status === 'local-draft' ? 'ローカル保存' : '同期・公開対象'}
                    </span>
                  </div>

                  <h2 style={{ fontSize: 'clamp(1.22rem, 2vw, 1.56rem)', fontWeight: 900 }}>
                    {heroPost.title}
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                    {heroPost.subtitle}
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {heroPost.tags.map((t) => (
                      <span key={t} style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-strong)' }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    paddingTop: 8,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {STICKER_META.map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        className="sticker-btn"
                        onClick={(e) => handleReact(heroPost.id, st.key, e)}
                        title={st.label}
                      >
                        <StickerIcon sticker={st.key} size={13} />
                        <span>{heroPost.reactions[st.key] ?? 0}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setEditingPost(heroPost);
                      setEditorOpen(true);
                    }}
                  >
                    <Edit3 size={14} /> 編集
                  </button>
                </div>
              </div>
            </motion.article>
          ) : (
            <div className="surface-card" style={{ padding: 32, textAlign: 'center' }}>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
                条件に一致する記事が見つかりませんでした。
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setQuery('');
                  setSelectedTag(null);
                  setFilterScope('all');
                }}
              >
                すべて表示
              </button>
            </div>
          )}

          {/* Masonry Cards */}
          {restPosts.length > 0 && (
            <div className="cards-masonry-grid">
              {restPosts.map((post) => (
                <BlogCardItem
                  key={post.id}
                  post={post}
                  selected={readingPost?.id === post.id}
                  onOpen={(p) => setReadingPostId(p.id)}
                  onEdit={(p) => {
                    setEditingPost(p);
                    setEditorOpen(true);
                  }}
                  onReact={handleReact}
                />
              ))}
            </div>
          )}
        </div>

        {/* Ultrawide Dual-Pane Sticky Reader */}
        {useUltrawideSplit && readingPost && (
          <motion.aside
            layout
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            className="surface-card blog-split-reader"
            aria-label="記事リーダーペイン"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 900 }}>{readingPost.title}</h2>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setReadingPostId(null)}
                aria-label="リーダーを閉じる"
                style={{ width: 32, height: 32, flexShrink: 0 }}
              >
                <X size={15} />
              </button>
            </div>
            {renderReaderContent(readingPost)}
          </motion.aside>
        )}
      </div>

      {/* Article Reader Sheet for non-ultrawide viewports */}
      <IOSSheet
        open={!useUltrawideSplit && Boolean(readingPost)}
        onClose={() => setReadingPostId(null)}
        title={readingPost?.title}
        maxWidth={820}
      >
        {readingPost && renderReaderContent(readingPost)}
      </IOSSheet>

      {/* Markdown Editor Sheet */}
      <BlogEditor
        open={editorOpen}
        initialPost={editingPost}
        onClose={() => {
          setEditorOpen(false);
          setEditingPost(null);
        }}
      />
    </section>
  );
};
