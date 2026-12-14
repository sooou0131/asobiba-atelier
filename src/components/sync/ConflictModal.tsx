import React from 'react';
import { AlertTriangle, Check, Copy, HardDrive, Cloud } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { IOSSheet } from '../glass/IOSSheet';

export const ConflictModal: React.FC = () => {
  const { conflicts, resolveSyncConflict } = useApp();
  const active = conflicts[0] ?? null;

  return (
    <IOSSheet
      open={Boolean(active)}
      onClose={() => {}}
      title="同期の競合が見つかりました"
      maxWidth={680}
    >
      {active && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            className="surface-subtle"
            style={{
              padding: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              borderLeft: '4px solid #f59e0b',
            }}
          >
            <AlertTriangle size={20} style={{ color: '#f59e0b', flexShrink: 0 }} />
            <div style={{ fontSize: '0.86rem' }}>
              <strong>{active.label}</strong> がこの端末とクラウド（別端末）の両方で更新されました。残したいバージョンを選んでください（残り {conflicts.length} 件）。
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
            <div className="surface-subtle" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800 }}>
                <HardDrive size={15} style={{ color: 'var(--accent)' }} />
                この端末（ローカル）
              </div>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                更新: {new Date(active.localUpdatedAt).toLocaleString('ja-JP')}
              </span>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {active.localSummary}
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => resolveSyncConflict(active.id, 'local')}
              >
                <Check size={14} /> ローカルを残す
              </button>
            </div>

            <div className="surface-subtle" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800 }}>
                <Cloud size={15} style={{ color: 'var(--accent-2)' }} />
                クラウド（Google同期側）
              </div>
              <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                更新: {new Date(active.remoteUpdatedAt).toLocaleString('ja-JP')}
              </span>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {active.remoteSummary}
              </p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => resolveSyncConflict(active.id, 'remote')}
              >
                <Cloud size={14} /> クラウドを採用
              </button>
            </div>
          </div>

          {active.entityType !== 'theme' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => resolveSyncConflict(active.id, 'keep-both')}
              style={{ alignSelf: 'center' }}
            >
              <Copy size={14} /> 両方を別アイテムとして残す
            </button>
          )}
        </div>
      )}
    </IOSSheet>
  );
};
