import type { GoogleUserProfile, SyncSnapshot } from '../types';

const DRIVE_FILE_NAME = 'asobiba-atelier-sync-v1.json';
const DRIVE_SCOPE =
  'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';

let gsiLoadPromise: Promise<void> | null = null;
let cachedAccessToken: string | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No browser window'));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Google Identity script load failed')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gsi = '1';
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Googleログインスクリプトの読み込みに失敗しました（オンライン接続を確認してください）'));
    };
    document.head.appendChild(script);
  });
  return gsiLoadPromise;
}

export async function signInWithGoogleOAuth(clientId: string): Promise<{
  token: string;
  profile: GoogleUserProfile;
}> {
  if (!clientId.trim()) {
    throw new Error('Google OAuth クライアントIDを入力してください');
  }
  await loadGoogleIdentityScript();
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google OAuth SDK が利用できません');
  }

  const token = await new Promise<string>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Google認証がキャンセルされました'));
          return;
        }
        resolve(resp.access_token);
      },
    });
    client.requestAccessToken({ prompt: cachedAccessToken ? '' : 'consent' });
  });

  cachedAccessToken = token;

  const userResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!userResp.ok) {
    throw new Error('Googleアカウント情報の取得に失敗しました');
  }
  const info = (await userResp.json()) as {
    sub: string;
    name?: string;
    email?: string;
    picture?: string;
  };

  return {
    token,
    profile: {
      id: info.sub,
      name: info.name ?? 'Google User',
      email: info.email ?? '',
      avatarUrl: info.picture,
      mode: 'google-oauth',
      connectedAt: new Date().toISOString(),
    },
  };
}

export function getCachedGoogleToken(): string | null {
  return cachedAccessToken;
}

export function signOutGoogleOAuth(): void {
  if (cachedAccessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(cachedAccessToken, () => {});
  }
  cachedAccessToken = null;
}

async function findDriveSyncFileId(token: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and 'appDataFolder' in parents and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)&pageSize=5`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    throw new Error(`Google Drive 検索エラー (${resp.status})`);
  }
  const data = (await resp.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function readGoogleDriveSnapshot(token: string): Promise<SyncSnapshot | null> {
  const fileId = await findDriveSyncFileId(token);
  if (!fileId) return null;

  const resp = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    throw new Error(`Google Drive 読み込みエラー (${resp.status})`);
  }
  return (await resp.json()) as SyncSnapshot;
}

export async function writeGoogleDriveSnapshot(
  token: string,
  snapshot: SyncSnapshot
): Promise<void> {
  const existingId = await findDriveSyncFileId(token);
  const boundary = `asobiba_boundary_${Date.now()}`;
  const metadata = existingId
    ? { name: DRIVE_FILE_NAME }
    : { name: DRIVE_FILE_NAME, parents: ['appDataFolder'] };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(snapshot)}\r\n` +
    `--${boundary}--`;

  const endpoint = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

  const resp = await fetch(endpoint, {
    method: existingId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!resp.ok) {
    throw new Error(`Google Drive 保存エラー (${resp.status})`);
  }
}
