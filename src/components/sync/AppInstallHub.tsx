import React from 'react';
import { Download, FolderSync, Laptop, Smartphone, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../store/AppContext';

export const AppInstallHub: React.FC = () => {
  const {
    canInstallPWA,
    isStandalonePWA,
    installPWA,
    exportSnapshotJson,
    importSnapshotJson,
    pushToast,
  } = useApp();

  const isElectron = Boolean(window.asobibaDesktop?.isDesktop);

  const handleDownloadJsonVault = () => {
    const snap = exportSnapshotJson();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asobiba-atelier-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('全データのJSONバックアップを書き出しました', 'success');
  };

  const handleImportJsonVault = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.posts) || !Array.isArray(parsed.studyLogs)) {
        throw new Error('形式が不正です');
      }
      await importSnapshotJson(parsed);
    } catch {
      pushToast('JSONバックアップの読み込みに失敗しました', 'warning');
    }
  };

  const handleDesktopVaultSave = async () => {
    if (!window.asobibaDesktop) return;
    const res = await window.asobibaDesktop.saveVaultBackup(JSON.stringify(exportSnapshotJson(), null, 2));
    if (res.ok) {
      pushToast(`PCローカルVaultに保存しました (${res.path ?? ''})`, 'success');
    }
  };

  const handleDesktopVaultLoad = async () => {
    if (!window.asobibaDesktop) return;
    const res = await window.asobibaDesktop.loadLatestVaultBackup();
    if (res.ok && res.content) {
      await importSnapshotJson(JSON.parse(res.content));
    } else {
      pushToast('PCローカルVaultのバックアップが見つかりませんでした', 'warning');
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-gap)' }}>
      {/* Smartphone Chrome PWA */}
      <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Smartphone size={17} style={{ color: 'var(--accent)' }} />
            スマホでアプリ化 (Chrome PWA)
          </strong>
          {isStandalonePWA && (
            <span className="pill-badge teal">
              <CheckCircle2 size={12} /> アプリ起動中
            </span>
          )}
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          Workbox Service Worker とマニフェストを内蔵。通信オフでもアイコンからアプリとして起動します。
        </p>

        {canInstallPWA ? (
          <button type="button" className="btn-primary" onClick={() => void installPWA()}>
            <Download size={15} /> Chromeアプリとしてインストール
          </button>
        ) : (
          <div className="surface-subtle" style={{ padding: 10, fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <strong>スマホChrome / Safari 手順</strong>
            <span>1. Android Chrome右上の <strong>⋮ メニュー →「アプリをインストール」</strong></span>
            <span>2. iPhone Safari共有ボタン <strong>↑ →「ホーム画面に追加」</strong></span>
          </div>
        )}
      </div>

      {/* PC Desktop Electron App */}
      <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Laptop size={17} style={{ color: 'var(--accent-2)' }} />
            PCデスクトップアプリ (Electron)
          </strong>
          {isElectron && <span className="pill-badge teal">デスクトップ版実行中</span>}
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          macOS / Windows / Linux 用のネイティブウィンドウ＆リキッドグラス透過（Vibrancy）に対応しています。
        </p>

        {isElectron ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn-primary" onClick={handleDesktopVaultSave}>
              PCフォルダへ自動バックアップ
            </button>
            <button type="button" className="btn-secondary" onClick={handleDesktopVaultLoad}>
              最新バックアップ復元
            </button>
          </div>
        ) : (
          <div className="surface-subtle" style={{ padding: 10, fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span>ローカル起動: <code>npm run electron:dev</code></span>
            <span>インストーラ作成: <code>npm run desktop:pack</code></span>
            <span>GitHub Actionsで Win / Mac / Linux 版を自動ビルド可能</span>
          </div>
        )}
      </div>

      {/* Offline JSON Snapshot Vault */}
      <div className="surface-card" style={{ padding: 'var(--space-card)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <FolderSync size={17} style={{ color: 'var(--accent)' }} />
          ローカルJSONバックアップ
        </strong>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          ブログ記事・勉強記録・予定・3D/UIテーマをすべて1つのJSONファイルに書き出し・復元できます。
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={handleDownloadJsonVault}>
            <Download size={14} /> JSON書出し
          </button>
          <label className="btn-secondary" style={{ cursor: 'pointer' }}>
            JSON読み込み
            <input type="file" accept=".json,application/json" onChange={handleImportJsonVault} style={{ display: 'none' }} />
          </label>
        </div>
      </div>
    </div>
  );
};
