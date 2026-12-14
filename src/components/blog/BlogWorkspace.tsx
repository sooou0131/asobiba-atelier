import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Camera,
  Cloud,
  Download,
  Edit3,
  HardDrive,
  Hash,
  Images,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Plus,
  Search,
  Send,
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
import { MediaGalleryTab } from './MediaGalleryTab';
import { MediaGrid } from './MediaGrid';
import { QuickComposer } from './QuickComposer';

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

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
}

interface FeedPostCardProps {
  post: BlogPost;
  selected?: boolean;
  onOpen: (post: BlogPost) => void;
  onEdit: (post: BlogPost) => void;
  onReact: (postId: string, key: StickerKey, e: React.MouseEvent) => void;
}

const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post,
  selected,
  onOpen,
  onEdit,
  onReact,
}) => {
  const {
    authorProfile,
    setAvatarEditorOpen,
    togglePostBookmark,
    togglePinPost,
    deletePost,
    setContextMenu,
    openLightbox,
    pushToast,
  } = useApp();
  const [lifted, setLifted] = useState(false);

  const openMenu = (x: number, y: number) => {
    setLifted(true);
    window.setTimeout(() => setLifted(false), 380);
    setContextMenu({
      x,
      y,
      title: post.title,
      actions: [
        { id: 'read', label: 'スレッドを開く', iconKey: 'read', onSelect: () => onOpen(post) },
        { id: 'edit', label: '編集する', iconKey: 'edit', onSelect: () => onEdit(post) },
        {
          id: 'pin',
          label: post.pinned ? '固定を解除' : 'プロフィールに固定',
          iconKey: 'pin',
          onSelect: () => togglePinPost(post.id),
        },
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

  const { handlers, wasTriggered } = useLongPress({ onTrigger: openMenu });
  const plainExcerpt = post.bodyMarkdown
    .replace(/^#+\s*/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/```[\s\S]*?```/g, '')
    .trim();

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`surface-card interactive twitter-post-card ${lifted ? 'long-press-lifted' : ''}`}
      style={{
        borderColor: selected ? 'var(--accent)' : undefined,
        boxShadow: selected ? '0 0 0 2px var(--accent-soft)' : undefined,
      }}
      {...handlers}
      onClick={() => {
        if (!wasTriggered()) onOpen(post);
      }}
    >
      {/* Left Avatar Gutter */}
      <div className="twitter-post-gutter" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => setAvatarEditorOpen(true)}
          title="アイコンを変更"
          style={{ padding: 0 }}
        >
          <img
            src={authorProfile.avatarUrl}
            alt={authorProfile.displayName}
            className={`avatar-img avatar-frame-${authorProfile.avatarFrame}`}
            style={{ width: 42, height: 42 }}
          />
        </button>
      </div>

      {/* Right Content Column */}
      <div className="twitter-post-main">
        {post.pinned && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 800, color: 'var(--text-muted)' }}>
            <Pin size={12} /> 固定されたポスト
          </div>
        )}

        <div className="twitter-post-header">
          <div className="twitter-author-row">
            <span className="twitter-author-name">{authorProfile.displayName}</span>
            <span className="twitter-author-handle">{authorProfile.handle}</span>
            <span className="twitter-post-time">· {formatRelativeDate(post.createdAt)}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={(e) => e.stopPropagation()}>
            <span className={`pill-badge ${post.status === 'local-draft' ? 'accent' : 'teal'}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
              {post.status === 'local-draft' ? (
                <>
                  <HardDrive size={10} /> 下書き
                </>
              ) : (
                <>
                  <Cloud size={10} /> 同期
                </>
              )}
            </span>
            <button
              type="button"
              className="btn-icon"
              style={{ width: 28, height: 28 }}
              aria-label="メニューを開く"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                openMenu(rect.left, rect.bottom + 4);
              }}
            >
              <MoreHorizontal size={14} />
            </button>
          </div>
        </div>

        <h3 className="twitter-post-title">{post.title}</h3>

        <p className="twitter-post-excerpt">
          {plainExcerpt.length > 180 ? `${plainExcerpt.slice(0, 180)}...` : plainExcerpt}
        </p>

        {/* Twitter Multi-Image Mosaic */}
        <MediaGrid
          images={post.images}
          onImageClick={(idx) => openLightbox('post', idx, post.id)}
        />

        {post.tags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {post.tags.map((t) => (
              <span key={t} style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-strong)' }}>
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* Twitter Action Row */}
        <div className="twitter-action-bar" onClick={(e) => e.stopPropagation()}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="sticker-btn"
              onClick={() => onOpen(post)}
              title="スレッドを開く"
            >
              <MessageCircle size={13} />
              <span>{post.replies.length}</span>
            </button>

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

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="sticker-btn"
              aria-label="ブックマーク"
              onClick={() => togglePostBookmark(post.id)}
              style={{
                color: post.bookmarked ? 'var(--accent)' : undefined,
                borderColor: post.bookmarked ? 'var(--accent)' : undefined,
              }}
            >
              <Bookmark size={13} fill={post.bookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="sticker-btn"
              onClick={() => onEdit(post)}
              aria-label="編集"
            >
              <Edit3 size={13} />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

export const BlogWorkspace: React.FC = () => {
  const {
    posts,
    allMediaItems,
    authorProfile,
    setAvatarEditorOpen,
    composeOpen,
    setComposeOpen,
    reactToPost,
    deletePost,
    togglePostBookmark,
    addReplyToPost,
    openLightbox,
    effectiveOnline,
    pushToast,
  } = useApp();

  const { regime } = useViewportRegime();
  const [feedTab, setFeedTab] = useState<'posts' | 'media' | 'drafts' | 'bookmarked'>('posts');
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [readingPostId, setReadingPostId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const visiblePosts = useMemo(() => {
    return posts
      .filter((p) => !p.deletedAt)
      .filter((p) => {
        if (feedTab === 'drafts') return p.status === 'local-draft';
        if (feedTab === 'bookmarked') return p.bookmarked;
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
  }, [posts, feedTab, selectedTag, query]);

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

  const isWideSideRail = regime === 'ultrawide' || regime === 'desktop';

  const renderDetailThread = (post: BlogPost) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img
          src={authorProfile.avatarUrl}
          alt={authorProfile.displayName}
          className={`avatar-img avatar-frame-${authorProfile.avatarFrame}`}
          style={{ width: 40, height: 40 }}
        />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 900, fontSize: '0.94rem' }}>{authorProfile.displayName}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {authorProfile.handle} · {new Date(post.createdAt).toLocaleString('ja-JP')}
          </div>
        </div>
      </div>

      <MediaGrid
        images={post.images}
        onImageClick={(idx) => openLightbox('post', idx, post.id)}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span className="pill-badge">{post.mood}</span>
          <span className="pill-badge teal">
            {post.status === 'local-draft' ? 'ローカル下書き' : '公開・同期済み'}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '6px 11px', fontSize: '0.78rem' }}
            onClick={() => togglePostBookmark(post.id)}
          >
            <Bookmark size={13} /> {post.bookmarked ? '保存済み' : '保存'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '6px 11px', fontSize: '0.78rem' }}
            onClick={() => handleExportHtml(post)}
          >
            <Download size={13} /> HTML
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '6px 12px', fontSize: '0.78rem' }}
            onClick={() => {
              setEditingPost(post);
              setReadingPostId(null);
              setComposeOpen(true);
            }}
          >
            <Edit3 size={13} /> 編集
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="削除"
            onClick={() => {
              deletePost(post.id);
              setReadingPostId(null);
            }}
            style={{ width: 32, height: 32, color: '#dc2626' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <MarkdownRenderer markdown={post.bodyMarkdown} />

      <div className="sticker-row" style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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

      {/* Thread Replies */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong style={{ fontSize: '0.86rem' }}>スレッド返信 ({post.replies.length})</strong>

        {post.replies.map((rep) => (
          <div key={rep.id} className="surface-subtle" style={{ padding: '9px 12px', fontSize: '0.86rem' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 2 }}>
              {authorProfile.handle} · {new Date(rep.createdAt).toLocaleString('ja-JP')}
            </div>
            <div>{rep.body}</div>
          </div>
        ))}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!replyDraft.trim()) return;
            addReplyToPost(post.id, replyDraft);
            setReplyDraft('');
          }}
          style={{ display: 'flex', gap: 8 }}
        >
          <input
            id="thread-reply-input"
            type="text"
            className="field-input"
            placeholder="スレッドに追記・返信する..."
            value={replyDraft}
            onChange={(e) => setReplyDraft(e.target.value)}
          />
          <button id="thread-reply-submit" type="submit" className="btn-primary" style={{ flexShrink: 0, padding: '8px 14px' }}>
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <section aria-label="Twitter風ブログタイムライン">
      <div className="twitter-shell-grid">
        {/* Center Twitter Timeline Column */}
        <div className="twitter-center-col">
          {/* Twitter Profile Banner & Clickable Custom Avatar Header */}
          <div className="surface-card twitter-profile-card">
            <div className="twitter-banner">
              <img
                src={authorProfile.bannerUrl}
                alt="プロフィールバナー"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>

            <div className="twitter-profile-body">
              <div className="twitter-profile-top-row">
                <button
                  id="profile-avatar-edit-btn"
                  type="button"
                  className="twitter-profile-avatar-btn"
                  onClick={() => setAvatarEditorOpen(true)}
                  aria-label="アイコンとプロフィールを変更"
                >
                  <img
                    src={authorProfile.avatarUrl}
                    alt={authorProfile.displayName}
                    className={`avatar-img avatar-frame-${authorProfile.avatarFrame}`}
                    style={{ width: 78, height: 78, border: '3px solid var(--bg-canvas)' }}
                  />
                  <span className="twitter-avatar-edit-badge">
                    <Camera size={13} />
                  </span>
                </button>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '7px 13px', fontSize: '0.8rem' }}
                    onClick={() => setAvatarEditorOpen(true)}
                  >
                    アイコン・プロフィール編集
                  </button>
                  <button
                    id="new-blog-post-btn"
                    type="button"
                    className="btn-primary"
                    style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                    onClick={() => {
                      setEditingPost(null);
                      setComposeOpen(true);
                    }}
                  >
                    <Plus size={15} /> 詳細エディタ
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: '1.28rem', fontWeight: 900 }}>{authorProfile.displayName}</h1>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                    {authorProfile.handle}
                  </span>
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  {authorProfile.bio}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 4, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <span><strong style={{ color: 'var(--text-primary)' }}>{posts.filter((p) => !p.deletedAt).length}</strong> ポスト</span>
                  <button
                    type="button"
                    onClick={() => openLightbox('all', 0, null)}
                    style={{ color: 'var(--accent-strong)', fontWeight: 700 }}
                  >
                    <strong>{allMediaItems.length}</strong> 枚の画像を一気見
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Twitter Feed Tabs */}
          <div className="surface-card twitter-sticky-tabs glass-capsule">
            {(
              [
                { id: 'posts', label: 'ポスト' },
                { id: 'media', label: `メディア (${allMediaItems.length})` },
                { id: 'drafts', label: '下書き' },
                { id: 'bookmarked', label: 'ブックマーク' },
              ] as const
            ).map((tab) => {
              const active = feedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`feed-tab-${tab.id}`}
                  type="button"
                  className={`twitter-tab-btn ${active ? 'active' : ''}`}
                  onClick={() => setFeedTab(tab.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="twitter-feed-tab-pill"
                      className="segmented-pill-bg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 1 }}>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Inline Quick Composer (shown in Posts / Drafts view) */}
          {feedTab !== 'media' && (
            <QuickComposer
              onOpenFullEditor={() => {
                setEditingPost(null);
                setComposeOpen(true);
              }}
            />
          )}

          {/* Media Wall vs Timeline Stream */}
          {feedTab === 'media' ? (
            <MediaGalleryTab
              onOpenPost={(pid) => {
                setFeedTab('posts');
                setReadingPostId(pid);
              }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-gap)' }}>
              {visiblePosts.length === 0 ? (
                <div className="surface-card" style={{ padding: 30, textAlign: 'center' }}>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>
                    表示できるポストが見つかりませんでした。
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      setQuery('');
                      setSelectedTag(null);
                      setFeedTab('posts');
                    }}
                  >
                    すべてのポストを表示
                  </button>
                </div>
              ) : (
                visiblePosts.map((post) => (
                  <FeedPostCard
                    key={post.id}
                    post={post}
                    selected={readingPost?.id === post.id}
                    onOpen={(p) => setReadingPostId(p.id)}
                    onEdit={(p) => {
                      setEditingPost(p);
                      setComposeOpen(true);
                    }}
                    onReact={handleReact}
                  />
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Sidebar (Search + Quick All-Media 6-Tile + Tags OR Post Detail Thread Pane) */}
        <aside
          className="twitter-right-rail"
          aria-label={isWideSideRail && readingPost ? 'ポスト詳細ペイン' : '検索とメディアギャラリー'}
        >
          {isWideSideRail && readingPost ? (
            <motion.div
              layout
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              className="surface-card"
              style={{ padding: 20, maxHeight: 'calc(100dvh - 108px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 900 }}>{readingPost.title}</h2>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => setReadingPostId(null)}
                  aria-label="詳細を閉じる"
                  style={{ width: 32, height: 32, flexShrink: 0 }}
                >
                  <X size={15} />
                </button>
              </div>
              {renderDetailThread(readingPost)}
            </motion.div>
          ) : (
            <>
              {/* Search Card */}
              <div className="surface-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ position: 'relative' }}>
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
                    placeholder="ポスト・タグを検索..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    style={{ paddingLeft: 34 }}
                  />
                </div>
              </div>

              {/* 6-tile Quick All-Images Preview */}
              <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.94rem' }}>
                    <Images size={16} style={{ color: 'var(--accent)' }} />
                    メディア一気見
                  </strong>
                  <button
                    id="sidebar-view-all-media-btn"
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() => openLightbox('all', 0, null)}
                  >
                    すべて拡大 ({allMediaItems.length})
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {allMediaItems.slice(0, 6).map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      style={{
                        aspectRatio: '1',
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid var(--border-subtle)',
                      }}
                      onClick={() => openLightbox('all', idx, item.postId)}
                    >
                      <img
                        src={item.url}
                        alt={item.caption || item.postTitle}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags Filter Card */}
              {allTags.length > 0 && (
                <div className="surface-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.94rem' }}>
                    <Hash size={15} style={{ color: 'var(--accent)' }} />
                    トピックタグ
                  </strong>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      className={`swatch-chip ${selectedTag === null ? 'active' : ''}`}
                      onClick={() => setSelectedTag(null)}
                    >
                      すべて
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
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      {/* Post Detail Sheet on Square / Portrait viewports */}
      <IOSSheet
        open={!isWideSideRail && Boolean(readingPost)}
        onClose={() => setReadingPostId(null)}
        title={readingPost?.title}
        maxWidth={780}
      >
        {readingPost && renderDetailThread(readingPost)}
      </IOSSheet>

      {/* Full Markdown Editor Sheet */}
      <BlogEditor
        open={composeOpen}
        initialPost={editingPost}
        onClose={() => {
          setComposeOpen(false);
          setEditingPost(null);
        }}
      />
    </section>
  );
};
