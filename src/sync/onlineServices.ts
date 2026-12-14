import type { BlogPost, WeatherAtmosphere } from '../types';
import { loadBlobData, putMeta, getDb } from '../storage/localDb';

const WEATHER_CODE_MAP: Record<number, string> = {
  0: '快晴・クリアな空',
  1: '晴れ・おだやか',
  2: 'くもり時々晴れ',
  3: 'しっとり曇り空',
  45: 'やわらかな霧',
  51: '小雨・集中タイム日和',
  61: '雨音とデスク日和',
  71: '雪・静かな室内',
  80: 'にわか雨',
  95: '雷雨・室内集中モード',
};

export async function fetchOnlineWeather(
  latitude = 35.6812,
  longitude = 139.7671,
  locationName = '東京 (Open-Meteo)'
): Promise<WeatherAtmosphere> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&timezone=Asia%2FTokyo`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error('天気APIの取得に失敗しました');
  }
  const data = (await resp.json()) as {
    current?: { temperature_2m?: number; weather_code?: number; is_day?: number };
  };
  const code = data.current?.weather_code ?? 0;
  const payload: WeatherAtmosphere = {
    locationName,
    temperatureC: Math.round((data.current?.temperature_2m ?? 18) * 10) / 10,
    weatherCode: code,
    description: WEATHER_CODE_MAP[code] ?? '穏やかな空',
    isDay: (data.current?.is_day ?? 1) === 1,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
  };
  await putMeta('weatherCache', payload);
  return payload;
}

export async function getCachedWeather(): Promise<WeatherAtmosphere | null> {
  const db = await getDb();
  const row = await db.get('meta', 'weatherCache');
  if (!row?.value) return null;
  return { ...(row.value as WeatherAtmosphere), fromCache: true };
}

export function buildStandalonePostHtml(post: BlogPost): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(post.title)} | sooou\`s vlog</title>
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,'Zen Maru Gothic',sans-serif;max-width:740px;margin:48px auto;padding:0 20px;line-height:1.8;background:#fbf8f3;color:#1d222b}
    .tag{display:inline-block;padding:4px 10px;border-radius:999px;background:#f27d4222;color:#b84c14;font-size:12px;font-weight:700;margin-right:6px}
    pre{background:#181e28;color:#f3f6fa;padding:16px;border-radius:12px;overflow:auto}
    blockquote{border-left:3px solid #e76f51;margin:16px 0;padding:8px 16px;background:#f27d4214}
  </style>
</head>
<body>
  <article>
    <p><span class="tag">${esc(post.mood)}</span>${post.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</p>
    <h1>${esc(post.title)}</h1>
    <p style="color:#5c6573">${esc(post.subtitle)}</p>
    <hr style="border:none;border-top:1px solid #e5ddd0;margin:24px 0" />
    <pre style="white-space:pre-wrap;background:transparent;color:inherit;padding:0;font-family:inherit">${esc(post.bodyMarkdown)}</pre>
  </article>
</body>
</html>`;
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('ファイル読み込みエラー'));
    reader.readAsDataURL(file);
  });
}

export async function resolveBlobUrl(blobId?: string | null): Promise<string | null> {
  if (!blobId) return null;
  const blob = await loadBlobData(blobId);
  return blob?.dataUrl ?? null;
}
