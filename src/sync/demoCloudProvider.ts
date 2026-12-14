import type { GoogleUserProfile, SyncSnapshot } from '../types';

const DEMO_CLOUD_STORAGE_KEY = 'asobiba_demo_google_cloud_snapshot_v1';

export function createDemoGoogleProfile(): GoogleUserProfile {
  return {
    id: 'demo-google-user-01',
    name: 'sooou (Demo Google)',
    email: 'sooou.demo@gmail.com',
    mode: 'demo-account',
    connectedAt: new Date().toISOString(),
  };
}

export function readDemoCloudSnapshot(): SyncSnapshot | null {
  try {
    const raw = localStorage.getItem(DEMO_CLOUD_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SyncSnapshot;
  } catch {
    return null;
  }
}

export function writeDemoCloudSnapshot(snapshot: SyncSnapshot): void {
  localStorage.setItem(DEMO_CLOUD_STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearDemoCloudSnapshot(): void {
  localStorage.removeItem(DEMO_CLOUD_STORAGE_KEY);
}

/**
 * Simulates another device updating the first blog post in the cloud,
 * allowing users to test 3-way conflict detection & resolution offline->online!
 */
export function simulateRemoteDeviceEdit(currentLocal: SyncSnapshot): SyncSnapshot {
  const existing = readDemoCloudSnapshot() ?? currentLocal;
  const targetPost = existing.posts[0];
  const nowFuture = new Date(Date.now() + 2500).toISOString();

  const updatedPosts = targetPost
    ? existing.posts.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              subtitle: '【別端末(iPad)から更新】オンライン復帰時の競合解決テスト用データ',
              bodyMarkdown:
                p.bodyMarkdown +
                '\n\n> [iPad] 別端末側で追記されたテスト段落です。ローカル編集と競合すると解決モーダルが表示されます。',
              updatedAt: nowFuture,
              revision: p.revision + 1,
            }
          : p
      )
    : existing.posts;

  const mutated: SyncSnapshot = {
    ...existing,
    exportedAt: nowFuture,
    deviceId: 'remote-ipad-pro',
    posts: updatedPosts,
  };
  writeDemoCloudSnapshot(mutated);
  return mutated;
}
