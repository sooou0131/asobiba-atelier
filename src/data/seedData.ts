import type {
  BlogPost,
  CalendarEvent,
  StudyLog,
  Subject,
  ThemeConfig,
  ThemePreset,
} from '../types';
import coverStudyDesk from '../assets/illustrations/study-desk.jpg';
import coverGlassPrism from '../assets/illustrations/glass-prism.jpg';
import coverNightMusic from '../assets/illustrations/night-music.jpg';

export const COVER_ILLUSTRATIONS = {
  studyDesk: coverStudyDesk,
  glassPrism: coverGlassPrism,
  nightMusic: coverNightMusic,
};

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateISO(base: Date, deltaDays: number): string {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + deltaDays);
  return formatDateISO(copy);
}

const NOW = new Date();
const TODAY = formatDateISO(NOW);
const NOW_ISO = NOW.toISOString();

export const DEFAULT_THEME: ThemeConfig = {
  id: 'theme-active',
  name: '陽だまりペーパー × 3Dプリズム',
  liquidGlass: false,
  glassPolarity: 'light',
  glassBlur: 24,
  glassRefraction: 58,
  glassSpecular: 78,
  glassTintOpacity: 0.38,
  palette: 'tangerine-citrus',
  customHue: null,
  customSaturation: 82,
  fontPairing: 'maru',
  cornerRadius: 22,
  density: 'balanced',
  backgroundEngine: 'prism-playground',
  backgroundBlur: 0,
  backgroundDim: 0.04,
  auroraSpeed: 1.0,
  auroraTurbulence: 1.15,
  wallpaperBlobId: null,
  wallpaperDataUrl: null,
  soundEffectsEnabled: true,
  customCss: '',
  scene3d: {
    finish: 'liquid-glass',
    lighting: 'studio-day',
    rotationSpeed: 0.75,
    floatAmplitude: 1.0,
    mouseParallax: true,
    showStars: false,
    customGlbBlobId: null,
    customGlbName: null,
    primitives: [
      {
        id: 'prim-knot',
        label: 'ガラスの結び目',
        kind: 'torusknot',
        color: '#f27d42',
        position: [1.85, 0.35, -0.5],
        scale: 0.95,
        speed: 0.8,
      },
      {
        id: 'prim-crystal',
        label: 'シトラス結晶',
        kind: 'icosahedron',
        color: '#2c9f8f',
        position: [-2.05, 0.55, -1.1],
        scale: 0.85,
        speed: 1.1,
      },
      {
        id: 'prim-ring',
        label: '浮遊リング',
        kind: 'torus',
        color: '#f5b841',
        position: [0.4, -0.85, -1.5],
        scale: 0.9,
        speed: 0.95,
      },
      {
        id: 'prim-orb',
        label: 'まろやか球体',
        kind: 'sphere',
        color: '#e76f51',
        position: [-0.95, -0.75, 0.2],
        scale: 0.52,
        speed: 1.25,
      },
    ],
  },
  updatedAt: NOW_ISO,
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'preset-playful-paper',
    name: '陽だまりアトリエ',
    tagline: '温かみのある和紙調カードと浮遊プリズム',
    badge: '標準 Paper',
    config: {
      name: '陽だまりアトリエ',
      liquidGlass: false,
      glassPolarity: 'light',
      palette: 'tangerine-citrus',
      customHue: null,
      fontPairing: 'maru',
      cornerRadius: 22,
      backgroundEngine: 'prism-playground',
      backgroundBlur: 0,
      backgroundDim: 0.04,
      scene3d: {
        ...DEFAULT_THEME.scene3d,
        finish: 'liquid-glass',
        lighting: 'studio-day',
      },
    },
  },
  {
    id: 'preset-apple-liquid-glass',
    name: 'Apple風 Liquid Glass',
    tagline: '光学屈折・スペキュラ光沢・オーロラ透過のiOS体験',
    badge: 'Glass ON',
    config: {
      name: 'Apple風 Liquid Glass',
      liquidGlass: true,
      glassPolarity: 'light',
      glassBlur: 26,
      glassRefraction: 72,
      glassSpecular: 88,
      glassTintOpacity: 0.36,
      palette: 'cobalt-sketch',
      customHue: null,
      fontPairing: 'modern',
      cornerRadius: 26,
      backgroundEngine: 'liquid-aurora',
      backgroundBlur: 2,
      backgroundDim: 0.06,
      auroraSpeed: 1.15,
      auroraTurbulence: 1.35,
    },
  },
  {
    id: 'preset-study-island',
    name: 'ミニチュア勉強島 3D',
    tagline: '浮かぶ机・ランプ・湯気の3Dジオラマ＋抹茶紙面',
    badge: '3Dジオラマ',
    config: {
      name: 'ミニチュア勉強島 3D',
      liquidGlass: false,
      glassPolarity: 'light',
      palette: 'matcha-cream',
      customHue: null,
      fontPairing: 'editorial',
      cornerRadius: 20,
      backgroundEngine: 'study-island',
      backgroundBlur: 0,
      backgroundDim: 0.04,
      scene3d: {
        ...DEFAULT_THEME.scene3d,
        finish: 'matte-clay',
        lighting: 'golden-hour',
      },
    },
  },
  {
    id: 'preset-twilight-glass',
    name: 'トワイライト・ダーク',
    tagline: '夜の港灯りイメージの深いブルーグリーン×スモークガラス',
    badge: 'Dark Glass',
    config: {
      name: 'トワイライト・ダーク',
      liquidGlass: true,
      glassPolarity: 'dark',
      glassBlur: 28,
      glassRefraction: 65,
      glassSpecular: 84,
      glassTintOpacity: 0.44,
      palette: 'midnight-amber',
      customHue: null,
      fontPairing: 'modern',
      cornerRadius: 24,
      backgroundEngine: 'kinetic-ribbons',
      backgroundBlur: 4,
      backgroundDim: 0.14,
      scene3d: {
        ...DEFAULT_THEME.scene3d,
        lighting: 'twilight-harbor',
        showStars: true,
      },
    },
  },
  {
    id: 'preset-sakura-sketch',
    name: 'さくら手帳ミニマル',
    tagline: '思考を邪魔しない穏やかな紙と手書き風バランス',
    badge: 'Calm',
    config: {
      name: 'さくら手帳ミニマル',
      liquidGlass: false,
      glassPolarity: 'light',
      palette: 'sakura-ink',
      customHue: null,
      fontPairing: 'maru',
      cornerRadius: 18,
      backgroundEngine: 'calm-paper',
      backgroundBlur: 0,
      backgroundDim: 0,
    },
  },
];

export const SEED_SUBJECTS: Subject[] = [
  { id: 'sub-math', name: '数学・論理', color: '#E76F51', iconKey: 'math', weeklyGoalMinutes: 300, updatedAt: NOW_ISO },
  { id: 'sub-eng', name: '英語リーディング', color: '#2A9D8F', iconKey: 'globe', weeklyGoalMinutes: 240, updatedAt: NOW_ISO },
  { id: 'sub-code', name: '開発・3D実験', color: '#2667FF', iconKey: 'code', weeklyGoalMinutes: 360, updatedAt: NOW_ISO },
  { id: 'sub-phys', name: '物理・演習', color: '#E99628', iconKey: 'atom', weeklyGoalMinutes: 180, updatedAt: NOW_ISO },
  { id: 'sub-read', name: '読書・記事執筆', color: '#D14D72', iconKey: 'pen', weeklyGoalMinutes: 180, updatedAt: NOW_ISO },
];

export const SEED_POSTS: BlogPost[] = [
  {
    id: 'post-welcome-liquid-glass',
    title: '触れられる日記帳をめざして：リキッドグラスと3Dの実験室',
    subtitle: 'Web・スマホPWA・PCアプリがひとつのリズムで呼吸する設計メモ (sooou`s vlog)',
    bodyMarkdown: `# 触れられる日記帳をめざして

ノートを開く瞬間のワクワク感を、そのままブラウザとデスクトップに閉じ込めました。

## このスタジオで遊べること

- **Apple風リキッドグラス ON/OFF**: コントロールセンターやスタジオからワンタップで切り替え。光沢ハイライトと透過ガラスが動き出します。
- **3Dモデリング & モーショングラフィック**: 背景の浮遊プリズムや勉強島ジオラマはクリックすると弾み、\`.glb\` モデルも読み込めます。
- **画面比率モーフィング**: 横長PC → 正方形タブレット → 縦長スマホへウィンドウ幅を変えると、ナビゲーションが左レールから上部カプセル、下部タブバーへ滑らかに変身します。

> 勉強は「記録が楽しい」だけで、次の日の自分へのハードルが半分になる。

\`\`\`ts
// 今日の小さな実験：オフラインでもIndexedDBに保存し、
// オンライン復帰時にGoogle Drive AppDataへ差分マージする。
const rhythm = ['学ぶ', '書く', '整える', '遊ぶ'];
\`\`\`

### 今日のメモチェックリスト
- [x] ローカル完結でサクサク動く下書き環境を用意する
- [x] カレンダーから勉強時間をワンタップ記録する
- [ ] お気に入りの3Dパーツをスタジオで追加してみる`,
    coverUrl: coverGlassPrism,
    tags: ['UIデザイン', 'リキッドグラス', '3D実験'],
    mood: 'ひらめき',
    reactions: { sparkle: 14, focus: 6, coffee: 5, music: 4 },
    bookmarked: true,
    status: 'published',
    readingMinutes: 3,
    createdAt: offsetDateISO(NOW, -2) + 'T09:15:00.000Z',
    updatedAt: offsetDateISO(NOW, -1) + 'T18:20:00.000Z',
    revision: 2,
  },
  {
    id: 'post-study-rhythm-desk',
    title: '午前90分のポモドーロと、窓際の抹茶タイム',
    subtitle: '数学と物理の演習を「点」ではなく「12週間のうねり」で見る工夫',
    bodyMarkdown: `# 午前90分のポモドーロと、窓際の抹茶タイム

長い時間机に向かうよりも、**最初の15分で手を動かす**ほうがずっと大事だと気づいた週。

## 今週意識した3つのルール

1. **タイマーはダイナミックアイランドにお任せ**: カレンダーから開始すると画面上のピルが伸び縮みして、時間を意識しすぎず集中できます。
2. **「今日は25分だけ」を許す**: 0分の翌日は再開が重いけれど、25分だけでもヒートマップに灯がともります。
3. **終わりに2行だけ感想をブログに残す**: 解けなかった原因が数日後のヒントになります。

### 参考にした式のメモ
微積分の面積計算では、グラフの対称性を最初に確認すると計算ミスが激減しました。明日はベクトル内積の図形的な意味を図に描き起こしてみます。`,
    coverUrl: coverStudyDesk,
    tags: ['勉強記録', 'ポモドーロ', '習慣化'],
    mood: 'ひと息',
    reactions: { sparkle: 9, focus: 12, coffee: 11, music: 2 },
    bookmarked: false,
    status: 'published',
    readingMinutes: 2,
    createdAt: offsetDateISO(NOW, -4) + 'T14:30:00.000Z',
    updatedAt: offsetDateISO(NOW, -4) + 'T15:10:00.000Z',
    revision: 1,
  },
  {
    id: 'post-night-ambient-draft',
    title: '【ローカル下書き】夜の港の環境音とShaderの揺らぎ',
    subtitle: 'オンライン同期前のメモ：GLSLオーロラの乱流パラメータ調整中',
    bodyMarkdown: `# 夜の港の環境音とShaderの揺らぎ（下書き）

この記事は **ローカル下書き** ステータスです。オフライン状態でも編集・反応・画像添付まで完全に手元で完結します。

## 試したいアイデアメモ
- トワイライト・ダークガラス時に、波のような穏やかなSin波ノイズを重ねる
- 勉強タイマーと連動するWeb Audio APIの環境音（雨粒・やわらかいパッド音）
- \`.ics\` 書き出しでスマホの標準カレンダーにも予定を共有できるようにする

まだ書きかけなので、同期センターから公開/同期テストにも使えます。`,
    coverUrl: coverNightMusic,
    tags: ['モーショングラフィック', '下書き', 'WebAudio'],
    mood: 'リズム',
    reactions: { sparkle: 5, focus: 3, coffee: 4, music: 9 },
    bookmarked: true,
    status: 'local-draft',
    readingMinutes: 2,
    createdAt: TODAY + 'T07:05:00.000Z',
    updatedAt: TODAY + 'T07:20:00.000Z',
    revision: 1,
  },
];

export const SEED_STUDY_LOGS: StudyLog[] = [
  {
    id: 'log-today-1',
    date: TODAY,
    subjectId: 'sub-code',
    durationMinutes: 50,
    focusScore: 5,
    moodLabel: 'ひらめき',
    note: 'Three.jsとリキッドグラスの光学テストを実装',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-today-2',
    date: TODAY,
    subjectId: 'sub-eng',
    durationMinutes: 30,
    focusScore: 4,
    moodLabel: 'ひと息',
    note: '英語テック記事を2本精読＋単語カード整理',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m1',
    date: offsetDateISO(NOW, -1),
    subjectId: 'sub-math',
    durationMinutes: 65,
    focusScore: 4,
    moodLabel: '集中',
    note: '空間ベクトルの演習問題を10題解き切った',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m2',
    date: offsetDateISO(NOW, -2),
    subjectId: 'sub-phys',
    durationMinutes: 45,
    focusScore: 4,
    moodLabel: '探求',
    note: '波動と干渉のシミュレーション式を復習',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m3',
    date: offsetDateISO(NOW, -3),
    subjectId: 'sub-read',
    durationMinutes: 40,
    focusScore: 5,
    moodLabel: '執筆',
    note: 'デザインエッセイ読了・ブログ構成スケッチ',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m4',
    date: offsetDateISO(NOW, -4),
    subjectId: 'sub-math',
    durationMinutes: 75,
    focusScore: 5,
    moodLabel: '集中',
    note: '微積分の面積計算ドリル集中セット',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m5',
    date: offsetDateISO(NOW, -5),
    subjectId: 'sub-code',
    durationMinutes: 80,
    focusScore: 5,
    moodLabel: '開発',
    note: 'GLSLフラグメントシェーダでオーロラ表現を試作',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m6',
    date: offsetDateISO(NOW, -6),
    subjectId: 'sub-eng',
    durationMinutes: 35,
    focusScore: 3,
    moodLabel: 'おだやか',
    note: '音声教材でリスニング35分',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m8',
    date: offsetDateISO(NOW, -8),
    subjectId: 'sub-phys',
    durationMinutes: 55,
    focusScore: 4,
    moodLabel: 'ひらめき',
    note: '電磁気の基本法則まとめノート作成',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m9',
    date: offsetDateISO(NOW, -9),
    subjectId: 'sub-math',
    durationMinutes: 60,
    focusScore: 4,
    moodLabel: '集中',
    note: '確率漸化式のパターン整理',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m11',
    date: offsetDateISO(NOW, -11),
    subjectId: 'sub-code',
    durationMinutes: 90,
    focusScore: 5,
    moodLabel: '達成',
    note: 'IndexedDBのオフラインキュー設計',
    source: 'timer',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'log-m13',
    date: offsetDateISO(NOW, -13),
    subjectId: 'sub-read',
    durationMinutes: 30,
    focusScore: 4,
    moodLabel: 'ひと息',
    note: '読書メモをMarkdownにまとめる',
    source: 'manual',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
];

export const SEED_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-today-1',
    date: TODAY,
    startTime: '09:30',
    endTime: '11:00',
    title: '朝の数学＆英語集中ブロック',
    category: 'study',
    color: '#E76F51',
    completed: true,
    notes: 'ポモドーロ2セットでリズムを作る',
    checklist: [
      { id: 'c1', text: '公式の導出を紙に書いて確認', done: true },
      { id: 'c2', text: '英単語20個音読', done: true },
    ],
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'evt-today-2',
    date: TODAY,
    startTime: '16:00',
    endTime: '17:15',
    title: 'ブログ記事に今日の実験スクショをまとめる',
    category: 'creative',
    color: '#2667FF',
    completed: false,
    notes: 'リキッドグラス比較メモを書き上げる',
    checklist: [
      { id: 'c3', text: '勉強記録ブロックを記事に埋め込む', done: false },
      { id: 'c4', text: 'タグを3つ付ける', done: false },
    ],
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'evt-tomorrow-1',
    date: offsetDateISO(NOW, 1),
    startTime: '10:00',
    endTime: '11:30',
    title: '物理演習：波動・ドップラー効果',
    category: 'study',
    color: '#E99628',
    completed: false,
    notes: '図を描きながら理解を言語化',
    checklist: [],
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
  {
    id: 'evt-plus2-1',
    date: offsetDateISO(NOW, 2),
    startTime: '19:30',
    endTime: '20:30',
    title: '散歩＆アイデア音声メモ整理',
    category: 'rest',
    color: '#2A9D8F',
    completed: false,
    notes: 'スマホPWAからサッと記録する',
    checklist: [],
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
    revision: 1,
  },
];
