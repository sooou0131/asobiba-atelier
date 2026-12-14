import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  CloudSun,
  HardDrive,
  History,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { AppInstallHub } from './AppInstallHub';
import { ConflictModal } from './ConflictModal';

export const SyncWorkspace: React.FC = () => {
  const {
    user,
    googleClientId,
    setGoogleClientId,
    connectDemoGoogle,
    connectGoogleOAuth,
    disconnectGoogle,
    syncNow,
    syncStatus,
    effectiveOnline,
    simulateOffline,
    setSimulateOffline,
    outbox,
    history,
    lastSyncedAt,
    weather,
    refreshWeather,
    triggerConflictSimulation,
    posts,
    allMediaItems,
  } = useApp();

  const [clientIdInput, setClientIdInput] = useState(googleClientId);
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const localFeatureList = [
    { name: 'Twitter風ブログ投稿・Markdown・リアクション', ready: 'ローカル動作中 (IndexedDB)' },
    { name: '複数枚フォトモザイク・メディア一気見・ライトボックス', ready: 'ローカル動作中 (IndexedDB)' },
    { name: 'カスタムアイコン作成・3Dモデリング・リキッドグラス', ready: 'ローカル動作中 (WebGL / Canvas)' },
    { name: '画像・.glbモデル添付 / JSON・HTML書き出し', ready: 'ローカル動作中 (オフライン対応)' },
  ];

  const onlineFeatureList = [
    {
      name: 'Googleアカウント認証 & Drive AppData同期',
      state: effectiveOnline ? (user ? '同期可能' : '未連携') : 'オフライン待機中',
      ok: effectiveOnline && Boolean(user),
    },
    {
      name: 'オンライン天気カード (Open-Meteo)',
      state: effectiveOnline ? 'ライブ取得可能' : weather ? 'オフラインキャッシュ表示中' : '要オンライン',
      ok: effectiveOnline,
    },
    {
      name: 'GitHub Pages公開 / 端末間リアルタイム競合チェック',
      state: effectiveOnline ? 'オンライン利用可能' : '同期待ちキューへ蓄積',
      ok: effectiveOnline,
    },
  ];

  return (
    <section aria-label="ローカル・オンライン同期センターとアプリ化ハブ">
      <div className="section-header-row">
        <div className="section-title-group">
          <h1 className="section-title">ローカル ⇄ オンライン同期 & アプリ化</h1>
          <p className="section-subtitle">
            オフライン完結のデータとGoogleクラウド同期データを明確に分け、つながった瞬間に自動マージします
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <button
            id="offline-simulator-btn"
            type="button"
            className={simulateOffline ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setSimulateOffline(!simulateOffline)}
          >
            {simulateOffline ? <CloudOff size={15} /> : <Wifi size={15} />}
            {simulateOffline ? '疑似オフラインON（テスト中）' : '疑似オフラインを試す'}
          </button>

          <button
            id="sync-now-btn"
            type="button"
            className="btn-primary"
            onClick={() => void syncNow()}
            disabled={syncStatus === 'syncing'}
          >
            <RefreshCw size={15} />
            {syncStatus === 'syncing' ? '同期中...' : '今すぐ双方向同期'}
          </button>
        </div>
      </div>

      {/* Status Strip */}
      <div
        className="surface-card"
        style={{
          padding: 14,
          marginBottom: 'var(--space-gap)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span className={`pill-badge ${effectiveOnline ? 'teal' : 'accent'}`}>
            {effectiveOnline ? <Wifi size={12} /> : <CloudOff size={12} />}
            {effectiveOnline ? 'オンライン接続中' : 'オフラインモード'}
          </span>
          <span id="outbox-count-badge" className="pill-badge" data-testid="outbox-count-badge">
            未同期キュー: {outbox.length}件
          </span>
          <span className="pill-badge">
            ローカル保存: ポスト {posts.filter((p) => !p.deletedAt).length} / 画像 {allMediaItems.length}枚
          </span>
        </div>

        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          最終同期: {lastSyncedAt ? new Date(lastSyncedAt).toLocaleString('ja-JP') : 'まだ未同期'}
        </span>
      </div>

      {/* Explicit Local vs Online Capability Split */}
      <div className="twitter-shell-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', marginBottom: 'var(--space-gap)' }}>
        <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1rem' }}>
            <HardDrive size={17} style={{ color: 'var(--accent)' }} />
            ローカルで見れる・遊べる機能（オフライン100%完結）
          </strong>
          {localFeatureList.map((item) => (
            <div
              key={item.name}
              className="surface-subtle"
              style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
            >
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{item.name}</span>
              <span className="pill-badge teal" style={{ fontSize: '0.72rem' }}>{item.ready}</span>
            </div>
          ))}
        </div>

        <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1rem' }}>
            <Cloud size={17} style={{ color: 'var(--accent-2)' }} />
            オンライン専用機能（接続時に同期・更新）
          </strong>
          {onlineFeatureList.map((item) => (
            <div
              key={item.name}
              className="surface-subtle"
              style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
            >
              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{item.name}</span>
              <span className={`pill-badge ${item.ok ? 'teal' : 'accent'}`} style={{ fontSize: '0.72rem' }}>
                {item.state}
              </span>
            </div>
          ))}

          {/* Live Online Weather Atmosphere Card */}
          <div
            className="surface-subtle"
            style={{
              padding: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              opacity: effectiveOnline ? 1 : 0.78,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CloudSun size={22} style={{ color: 'var(--accent)' }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>
                  {weather
                    ? `${weather.locationName}: ${weather.temperatureC}℃ ・ ${weather.description}`
                    : 'オンライン天気カード'}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {weather?.fromCache
                    ? 'オフライン中のため前回キャッシュを表示中'
                    : effectiveOnline
                      ? 'Open-Meteo ライブ気象データ'
                      : 'オフライン中（オンライン時に取得）'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 11px', fontSize: '0.76rem' }}
              onClick={() => void refreshWeather()}
            >
              更新
            </button>
          </div>
        </div>
      </div>

      {/* Google Account Connection & Bidirectional Sync Panel */}
      <div className="twitter-shell-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', marginBottom: 'var(--space-gap)' }}>
        <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '1rem' }}>
            <ShieldCheck size={17} style={{ color: 'var(--accent)' }} />
            Googleアカウント連携 & データ保存
          </strong>

          {user ? (
            <div className="surface-subtle" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      style={{ width: 38, height: 38, borderRadius: 999 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 999,
                        background: 'var(--accent)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                      }}
                    >
                      G
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 800 }}>{user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{user.email}</div>
                  </div>
                </div>

                <span className="pill-badge teal">
                  {user.mode === 'google-oauth' ? 'Google Drive 本番' : 'デモGoogleクラウド'}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" className="btn-primary" onClick={() => void syncNow()}>
                  <RefreshCw size={14} /> クラウドと同期する
                </button>
                <button
                  id="simulate-conflict-btn"
                  type="button"
                  className="btn-secondary"
                  onClick={() => void triggerConflictSimulation()}
                >
                  <Sparkles size={14} /> 別端末の編集競合テスト
                </button>
                <button type="button" className="btn-secondary" onClick={disconnectGoogle}>
                  <LogOut size={14} /> 連携解除
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="surface-subtle" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: '0.88rem' }}>ステップ1: いますぐ試せるデモGoogle連携</strong>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  OAuth設定なしですぐに別端末同期や競合解決UIを体験できます。
                </p>
                <button
                  id="connect-demo-google-btn"
                  type="button"
                  className="btn-primary"
                  onClick={() => void connectDemoGoogle()}
                  style={{ alignSelf: 'flex-start' }}
                >
                  デモGoogleアカウントで連携する
                </button>
              </div>

              <div className="surface-subtle" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: '0.88rem' }}>ステップ2: 本番 Google Drive (AppData) OAuth 連携</strong>
                <p style={{ fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
                  Google Cloud Console で承認済みJavaScript生成元に{' '}
                  <code>{currentOrigin}</code> を登録したWebクライアントIDを入力すると、あなたのGoogleドライブ専用領域に暗号保護保存されます。
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="xxxx.apps.googleusercontent.com"
                    value={clientIdInput}
                    onChange={(e) => {
                      setClientIdInput(e.target.value);
                      setGoogleClientId(e.target.value);
                    }}
                    style={{ flex: '1 1 220px' }}
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void connectGoogleOAuth(clientIdInput)}
                  >
                    Googleでログイン
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Outbox Queue & History Log */}
        <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <History size={16} style={{ color: 'var(--accent)' }} />
            同期待ちキュー & 履歴ログ
          </strong>

          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>
            オフライン蓄積キュー ({outbox.length})
          </div>
          {outbox.length === 0 ? (
            <div className="surface-subtle" style={{ padding: 10, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              未送信の変更はありません（すべて同期済み、またはローカル状態）
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 140, overflowY: 'auto' }}>
              {outbox.map((item) => (
                <div
                  key={item.id}
                  className="surface-subtle"
                  style={{ padding: '7px 10px', fontSize: '0.78rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}
                >
                  <span>{item.summary}</span>
                  <span className="pill-badge accent" style={{ fontSize: '0.68rem' }}>待機</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginTop: 4 }}>
            最近の同期履歴
          </div>
          {history.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>まだ同期履歴がありません</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 130, overflowY: 'auto' }}>
              {history.slice(0, 6).map((h) => (
                <div
                  key={h.id}
                  className="surface-subtle"
                  style={{ padding: '7px 10px', fontSize: '0.78rem', display: 'flex', justifyContent: 'space-between' }}
                >
                  <span>{h.note}</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {new Date(h.timestamp).toLocaleTimeString('ja-JP')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AppInstallHub />

      <ConflictModal />
    </section>
  );
};
