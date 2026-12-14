import type { AuthorProfile, BlogPost, ThemeConfig, ThemePreset } from '../types';
import defaultAvatarIcon from '../assets/icon-192.png';
import coverStudyDesk from '../assets/illustrations/study-desk.jpg';
import coverGlassPrism from '../assets/illustrations/glass-prism.jpg';
import coverNightMusic from '../assets/illustrations/night-music.jpg';
import coverCafeTerrace from '../assets/illustrations/cafe-terrace.jpg';
import coverStudioClay from '../assets/illustrations/studio-clay.jpg';

export const COVER_ILLUSTRATIONS = {
  studyDesk: coverStudyDesk,
  glassPrism: coverGlassPrism,
  nightMusic: coverNightMusic,
  cafeTerrace: coverCafeTerrace,
  studioClay: coverStudioClay,
};

export const STUDIO_IMAGE_PRESETS = [
  { id: 'img-prism', label: 'ガラスプリズム', url: coverGlassPrism },
  { id: 'img-desk', label: '海辺のデスク', url: coverStudyDesk },
  { id: 'img-night', label: '夜の港ランプ', url: coverNightMusic },
  { id: 'img-cafe', label: 'テラスの珈琲', url: coverCafeTerrace },
  { id: 'img-clay', label: 'クレイと光', url: coverStudioClay },
];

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

export const DEFAULT_AUTHOR_PROFILE: AuthorProfile = {
  displayName: 'sooou`s vlog',
  handle: '@sooou',
  bio: '写真・3D・UI実験と日々の小さなメモをタイムライン感覚で綴るパーソナルアトリエ。アイコンや背景ガラスも自分好みにカスタマイズできます。',
  avatarUrl: defaultAvatarIcon,
  avatarBlobId: null,
  avatarFrame: 'glass-ring',
  bannerUrl: coverCafeTerrace,
  updatedAt: NOW_ISO,
};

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
    tagline: '温かみのある和紙調タイムラインと浮遊プリズム',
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
    tagline: '光学透過・スペキュラ光沢・オーロラ透過のiOS体験',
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
    name: 'ミニチュア浮島 3D',
    tagline: '浮かぶ机・ランプ・湯気の3Dジオラマ＋抹茶紙面',
    badge: '3Dジオラマ',
    config: {
      name: 'ミニチュア浮島 3D',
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

export const SEED_POSTS: BlogPost[] = [
  {
    id: 'post-welcome-twitter-vlog',
    title: 'タイムライン形式で気軽に残す、写真と3Dの実験メモ',
    subtitle: 'リキッドグラス・複数枚フォトグリッド・カスタムアイコンを備えた新しい sooou`s vlog',
    bodyMarkdown: `Twitter のようにスッと書いて写真をまとめて見返せるように、ブログ体験を作り直しました。

## 新しくできるようになったこと

- **複数枚フォトモザイク & メディア一気見**: 1つのポストに複数枚の画像を貼れて、「メディア」タブやライトボックスから全ポストの写真・イラストを一気に眺められます。
- **自分だけのアイコン作成**: プロフィール欄やヘッダーのアイコンをクリックすると、写真のズーム切り抜きやスタジオ製アイコン・フレーム変更がすぐ試せます。
- **Apple風 Liquid Glass ON/OFF**: 右上のスイッチひとつで、透過ガラスと光沢エッジのiOS風操作感に切り替えられます。

> 思いついた瞬間の写真をそのまま並べるだけでも、いいアルバムになる。`,
    images: [
      { id: 'img-1a', url: coverGlassPrism, caption: 'ガラスプリズムと光沢の試作' },
      { id: 'img-1b', url: coverStudioClay, caption: 'テラコッタとガラスの立体構成' },
      { id: 'img-1c', url: coverCafeTerrace, caption: '海辺のテラスで構想スケッチ' },
    ],
    tags: ['UIデザイン', 'リキッドグラス', '写真まとめ'],
    mood: 'ひらめき',
    reactions: { sparkle: 18, focus: 7, coffee: 9, music: 4 },
    replies: [
      {
        id: 'rep-1',
        body: '複数枚レイアウトの角丸バランスとライトボックスの一気見モード、すごく気持ちいい。',
        createdAt: offsetDateISO(NOW, -1) + 'T19:00:00.000Z',
      },
    ],
    bookmarked: true,
    pinned: true,
    status: 'published',
    readingMinutes: 2,
    createdAt: offsetDateISO(NOW, -1) + 'T10:15:00.000Z',
    updatedAt: offsetDateISO(NOW, -1) + 'T18:20:00.000Z',
    revision: 2,
  },
  {
    id: 'post-terrace-morning-notes',
    title: '海が見えるテラスの朝珈琲と、ノートを開いた日の記録',
    subtitle: '風の音と木漏れ日の影をそのまま残した 2 枚セット',
    bodyMarkdown: `朝の光がいちばん綺麗な時間帯に、コーヒーを淹れながらノートの余白を埋める時間が好きです。

1. **まずは1枚撮ってから一行だけ書く**: 完璧な長文をめざさず、タイムラインに流す感覚で気軽に投稿。
2. **背景3Dプリズムをガラス質感に変更**: スタジオで回転スピードを落とすと、文章を読むときの邪魔にならず心地よい奥行きが出ます。`,
    images: [
      { id: 'img-2a', url: coverCafeTerrace, caption: '朝のテラスとドリップ珈琲' },
      { id: 'img-2b', url: coverStudyDesk, caption: '午後の窓際デスク風景' },
    ],
    tags: ['日常vlog', 'テラス', '写真'],
    mood: 'ひと息',
    reactions: { sparkle: 11, focus: 5, coffee: 15, music: 3 },
    replies: [],
    bookmarked: false,
    status: 'published',
    readingMinutes: 2,
    createdAt: offsetDateISO(NOW, -2) + 'T09:30:00.000Z',
    updatedAt: offsetDateISO(NOW, -2) + 'T11:10:00.000Z',
    revision: 1,
  },
  {
    id: 'post-4grid-visual-atelier',
    title: '質感とライティングの4枚比較ギャラリー',
    subtitle: 'クレイ・セラミック・夜の港・プリズムの配色アーカイブ',
    bodyMarkdown: `同じモチーフでもライティングとマテリアルを変えるだけでまったく別の空気になります。メディアタブから4枚まとめて拡大表示できます。`,
    images: [
      { id: 'img-3a', url: coverStudioClay, caption: 'クレイアーチとクリアプリズム' },
      { id: 'img-3b', url: coverGlassPrism, caption: '透過ガラスと虹色のコースティクス' },
      { id: 'img-3c', url: coverStudyDesk, caption: '日中の自然光デスク' },
      { id: 'img-3d', url: coverNightMusic, caption: '夜の港ランタン照明' },
    ],
    tags: ['3D実験', '配色メモ', 'ギャラリー'],
    mood: '集中',
    reactions: { sparkle: 14, focus: 11, coffee: 6, music: 5 },
    replies: [],
    bookmarked: true,
    status: 'published',
    readingMinutes: 1,
    createdAt: offsetDateISO(NOW, -3) + 'T16:40:00.000Z',
    updatedAt: offsetDateISO(NOW, -3) + 'T17:00:00.000Z',
    revision: 1,
  },
  {
    id: 'post-night-ambient-draft',
    title: '【ローカル下書き】夜の港の環境音とShaderの揺らぎ',
    subtitle: 'オンライン同期前のメモ：GLSLオーロラの乱流パラメータ調整中',
    bodyMarkdown: `# 夜の港の環境音とShaderの揺らぎ（下書き）

この記事は **ローカル下書き** ステータスです。オフライン状態でも編集・複数画像の追加・反応まで手元で完結します。

## 試したいアイデアメモ
- トワイライト・ダークガラス時に、波のような穏やかなSin波ノイズを重ねる
- コントロールセンターから環境音を鳴らしながら記事を書く`,
    images: [
      { id: 'img-4a', url: coverNightMusic, caption: '夜の港ウィンドウと紙のノート' },
    ],
    tags: ['モーショングラフィック', '下書き', 'WebAudio'],
    mood: 'リズム',
    reactions: { sparkle: 5, focus: 3, coffee: 4, music: 9 },
    replies: [],
    bookmarked: false,
    status: 'local-draft',
    readingMinutes: 2,
    createdAt: TODAY + 'T07:05:00.000Z',
    updatedAt: TODAY + 'T07:20:00.000Z',
    revision: 1,
  },
];
