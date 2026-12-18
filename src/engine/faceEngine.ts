import type { BodyPartKey, CharacterId, MoodKey } from '../types/landing';

export interface CharacterRig {
  disc: { x: number; y: number; r: number };
  nose: { x: number; y: number; r: number };
  cheeks: [{ x: number; y: number }, { x: number; y: number }];
  face: { x: number; y: number; rx: number; ry: number };
  leftEye: { x: number; y: number };
  rightEye: { x: number; y: number };
  eyeRadii: { rx: number; ry: number };
  mouth: { x: number; y: number };
  mouthRadii: { rx: number; ry: number };
  hairLine: number;
  eyeLine: number;
  headBottom: number;
  torsoBottom: number;
  armCenterOffset: number;
  armTop: number;
  armBottom: number;
  footStart: number;
  footEnd: number;
}

export const RIG: CharacterRig = {
  disc: { x: 0.5, y: 0.57, r: 0.39 },
  nose: { x: 0.5, y: 0.286, r: 0.042 },
  cheeks: [
    { x: 0.435, y: 0.311 },
    { x: 0.565, y: 0.311 },
  ],
  face: { x: 0.5, y: 0.258, rx: 0.145, ry: 0.145 },
  leftEye: { x: 0.445, y: 0.255 },
  rightEye: { x: 0.555, y: 0.255 },
  eyeRadii: { rx: 0.042, ry: 0.028 },
  mouth: { x: 0.5, y: 0.335 },
  mouthRadii: { rx: 0.055, ry: 0.025 },
  hairLine: 0.165,
  eyeLine: 0.3,
  headBottom: 0.395,
  torsoBottom: 0.735,
  armCenterOffset: 0.114,
  armTop: 0.56,
  armBottom: 0.77,
  footStart: 0.75,
  footEnd: 0.98,
};

export interface CharacterDescriptor {
  id: CharacterId;
  name: string;
  subtitle: string;
  centerXFrac: number;
  hasPoseSprites: boolean;
  singleImageSrc?: string;
  expressionVideoSrc?: string;
}

export const CHARACTER_ROSTER: CharacterDescriptor[] = [
  {
    id: 'akasha',
    name: 'AKASHA',
    subtitle: 'Karakter utama',
    centerXFrac: 0.185,
    hasPoseSprites: true,
  },
  {
    id: 'akandra',
    name: 'Akandra',
    subtitle: 'Kakak seangkatan',
    centerXFrac: 0.5,
    hasPoseSprites: false,
    singleImageSrc: '/assets/aistudio/Membuat_karakter_adik_baru_edcb8b05_14c93a55.jpg',
    expressionVideoSrc: '/assets/aistudio/Creating_facial_expressions_with__bda86e16_a0a1dcc6.mp4',
  },
  {
    id: 'avindra',
    name: 'Avindra',
    subtitle: 'Adik kecil',
    centerXFrac: 0.815,
    hasPoseSprites: false,
    singleImageSrc: '/assets/aistudio/Membuat_badan_lebih_pendek_bayi_90a1989e_53b0a109.jpg',
    expressionVideoSrc: '/assets/aistudio/Membuat_ekspresi_wajah_tanpa_gerak_ae2e6adc_576d1025.mp4',
  },
];

export const DISC_COLOR = '#76ABAE';

export type CharacterPoseId =
  | 'base'
  | 'happy'
  | 'shock'
  | 'smirk'
  | 'grin'
  | 'laugh'
  | 'closed';

export const CHARACTER_SPRITES: Record<CharacterPoseId, string> = {
  base: '/assets/character/base.png',
  happy: '/assets/character/happy.png',
  shock: '/assets/character/shock.png',
  smirk: '/assets/character/smirk.png',
  grin: '/assets/character/grin.png',
  laugh: '/assets/character/laugh.png',
  closed: '/assets/character/closed.png',
};

export const MOOD_TO_POSE: Record<MoodKey, CharacterPoseId> = {
  base: 'base',
  l_left: 'smirk',
  l_right: 'happy',
  x_cross: 'closed',
  x_tongue: 'grin',
  x_shock: 'shock',
  x_laugh: 'laugh',
  x_skeptic: 'smirk',
  x_whistle: 'happy',
  x_smug: 'smirk',
  x_dizzy: 'closed',
  g_grimace: 'grin',
  g_ouch: 'shock',
  g_squish: 'closed',
};

export const BODY_PART_LABELS: Record<BodyPartKey, string> = {
  kepala: 'Kepala',
  badan: 'Badan',
  tangan: 'Tangan',
  kaki: 'Kaki',
};

export function detectBodyPart(u: number, v: number, rig: CharacterRig = RIG): BodyPartKey {
  if (v < rig.headBottom) return 'kepala';
  if (
    Math.abs(u - 0.5) > rig.armCenterOffset &&
    v >= rig.armTop &&
    v < rig.armBottom
  ) {
    return 'tangan';
  }
  if (v < rig.torsoBottom) return 'badan';
  return 'kaki';
}

export const MOOD_LABELS: Record<MoodKey, { en: string; id: string }> = {
  base: { en: 'chill', id: 'santai' },
  l_left: { en: 'glancing left', id: 'melirik ke kiri' },
  l_right: { en: 'cheerful', id: 'tersenyum ramah' },
  x_cross: { en: 'squinting', id: 'merem silau!' },
  x_tongue: { en: 'cheeky grin', id: 'nyengir jahil' },
  x_shock: { en: 'startled', id: 'kaget!' },
  x_laugh: { en: 'tickled', id: 'ngakak kegelian!' },
  x_skeptic: { en: 'cool smirk', id: 'pasang gaya pede' },
  x_whistle: { en: 'high five', id: 'senang diajak tos!' },
  x_smug: { en: 'smug', id: 'senyum miring' },
  x_dizzy: { en: 'dizzy', id: 'pusing tujuh keliling' },
  g_grimace: { en: 'cheek pinch', id: 'pipi dicubit!' },
  g_ouch: { en: 'OW', id: 'ADUH!' },
  g_squish: { en: 'squished', id: 'gemas merem!' },
};

export const RELEASE_FACES: MoodKey[] = [
  'x_tongue',
  'x_laugh',
  'x_skeptic',
  'x_whistle',
  'x_smug',
  'x_cross',
];

export type SpriteSource = HTMLImageElement | HTMLCanvasElement;

export interface CutoutBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

function cleanWhiteBgFrame(
  source: CanvasImageSource,
  nw: number,
  nh: number
): {
  canvas: HTMLCanvasElement;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  const tmp = document.createElement('canvas');
  tmp.width = nw;
  tmp.height = nh;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!tctx) {
    return { canvas: tmp, minX: 0, maxX: nw - 1, minY: 0, maxY: nh - 1 };
  }

  tctx.drawImage(source, 0, 0, nw, nh);
  const imageData = tctx.getImageData(0, 0, nw, nh);
  const data = imageData.data;
  const total = nw * nh;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx: number, y: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    if (y >= nh * 0.91) {
      return minC > 138 && sat < 24;
    }
    return minC > 202 && sat < 28;
  };

  const tryPush = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= nw || y >= nh) return;
    const idx = y * nw + x;
    if (bg[idx]) return;
    if (isBgPixel(idx, y)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < nw; x++) {
    tryPush(x, 0);
    tryPush(x, nh - 1);
  }
  for (let y = 1; y < nh - 1; y++) {
    tryPush(0, y);
    tryPush(nw - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % nw;
    const y = (idx - x) / nw;
    tryPush(x + 1, y);
    tryPush(x - 1, y);
    tryPush(x, y + 1);
    tryPush(x, y - 1);
  }

  for (let i = 0; i < total; i++) {
    if (bg[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < nh - 1; y++) {
    for (let x = 1; x < nw - 1; x++) {
      const idx = y * nw + x;
      if (bg[idx]) continue;
      if (!bg[idx - 1] && !bg[idx + 1] && !bg[idx - nw] && !bg[idx + nw]) continue;
      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 175 && sat < 34) {
        const a = Math.max(0, Math.min(1, (245 - lum) / 68));
        const inv = 1 - a;
        const denom = Math.max(a, 0.25);
        data[o] = Math.max(0, Math.min(255, Math.round((r - inv * 255) / denom)));
        data[o + 1] = Math.max(0, Math.min(255, Math.round((g - inv * 255) / denom)));
        data[o + 2] = Math.max(0, Math.min(255, Math.round((b - inv * 255) / denom)));
        data[o + 3] = Math.round(a * 255);
      }
    }
  }

  tctx.putImageData(imageData, 0, 0);

  let minX = nw;
  let maxX = 0;
  let minY = nh;
  let maxY = 0;
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      if (data[(y * nw + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = nw - 1;
    maxY = nh - 1;
  }

  return { canvas: tmp, minX, maxX, minY, maxY };
}

function drawCutoutIntoSquare(
  cleaned: HTMLCanvasElement,
  minX: number,
  minY: number,
  cropW: number,
  cropH: number,
  targetTopFrac: number,
  targetBotFrac: number,
  squareSize = 800
): { canvas: HTMLCanvasElement; box: CutoutBox } {
  const dh = (targetBotFrac - targetTopFrac) * squareSize;
  const scale = dh / Math.max(1, cropH);
  const dw = cropW * scale;
  const dx = (squareSize - dw) * 0.5;
  const dy = targetTopFrac * squareSize;

  const out = document.createElement('canvas');
  out.width = squareSize;
  out.height = squareSize;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(cleaned, minX, minY, cropW, cropH, dx, dy, dw, dh);
  }

  return {
    canvas: out,
    box: {
      x: dx / squareSize,
      y: dy / squareSize,
      w: dw / squareSize,
      h: dh / squareSize,
    },
  };
}

export function prepareCutoutSquare(
  img: HTMLImageElement,
  targetTopFrac: number,
  targetBotFrac: number,
  squareSize = 800
): { canvas: HTMLCanvasElement; box: CutoutBox } {
  const nw = Math.max(1, img.naturalWidth || img.width || 768);
  const nh = Math.max(1, img.naturalHeight || img.height || 1376);
  const cleaned = cleanWhiteBgFrame(img, nw, nh);
  return drawCutoutIntoSquare(
    cleaned.canvas,
    cleaned.minX,
    cleaned.minY,
    cleaned.maxX - cleaned.minX + 1,
    cleaned.maxY - cleaned.minY + 1,
    targetTopFrac,
    targetBotFrac,
    squareSize
  );
}

export const VIDEO_EXPRESSION_TIMESTAMPS: Record<
  'akandra' | 'avindra',
  Record<MoodKey, number>
> = {
  akandra: {
    base: 5.15,
    l_left: 3.15,
    l_right: 5.15,
    x_whistle: 5.15,
    x_shock: 0.15,
    g_ouch: 0.15,
    x_smug: 1.15,
    x_skeptic: 1.15,
    x_tongue: 1.15,
    g_grimace: 2.15,
    x_laugh: 4.15,
    x_cross: 7.1,
    g_squish: 7.1,
    x_dizzy: 7.1,
  },
  avindra: {
    base: 6.25,
    l_left: 5.35,
    l_right: 0.25,
    x_whistle: 6.25,
    x_laugh: 1.15,
    x_tongue: 1.15,
    x_shock: 2.15,
    g_ouch: 2.15,
    x_smug: 3.15,
    x_skeptic: 3.15,
    g_grimace: 4.25,
    x_cross: 7.25,
    g_squish: 7.25,
    x_dizzy: 7.25,
  },
};

export async function extractVideoExpressionSprites(
  videoSrc: string,
  moodTimestamps: Record<MoodKey, number>,
  targetTopFrac: number,
  targetBotFrac: number,
  squareSize = 800
): Promise<{ images: Map<MoodKey, SpriteSource>; box: CutoutBox } | null> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  video.src = videoSrc;

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('video metadata timeout'));
        }
      }, 8000);
      const onReady = () => {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          if (!settled) {
            settled = true;
            window.clearTimeout(timer);
            resolve();
          }
        }
      };
      const onErr = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          reject(new Error('video load failed'));
        }
      };
      video.addEventListener('loadeddata', onReady, { once: true });
      video.addEventListener('canplay', onReady, { once: true });
      video.addEventListener('error', onErr, { once: true });
      video.load();
      onReady();
    });

    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 1280;
    const uniqueTimes = [...new Set(Object.values(moodTimestamps))];
    const rawFrames = new Map<
      number,
      { canvas: HTMLCanvasElement; minX: number; maxX: number; minY: number; maxY: number }
    >();

    for (const time of uniqueTimes) {
      const clampedTime = Math.max(0.05, Math.min((video.duration || 8) - 0.08, time));
      await new Promise<void>((resolve) => {
        let done = false;
        const timeout = window.setTimeout(() => {
          if (!done) {
            done = true;
            resolve();
          }
        }, 1800);
        const onSeeked = () => {
          if (!done) {
            done = true;
            window.clearTimeout(timeout);
            resolve();
          }
        };
        video.addEventListener('seeked', onSeeked, { once: true });
        video.currentTime = clampedTime;
      });
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      rawFrames.set(time, cleanWhiteBgFrame(video, vw, vh));
    }

    let uMinX = vw;
    let uMaxX = 0;
    let uMinY = vh;
    let uMaxY = 0;
    for (const f of rawFrames.values()) {
      if (f.minX < uMinX) uMinX = f.minX;
      if (f.maxX > uMaxX) uMaxX = f.maxX;
      if (f.minY < uMinY) uMinY = f.minY;
      if (f.maxY > uMaxY) uMaxY = f.maxY;
    }
    const cropW = Math.max(1, uMaxX - uMinX + 1);
    const cropH = Math.max(1, uMaxY - uMinY + 1);

    const squareByTime = new Map<number, HTMLCanvasElement>();
    let sharedBox: CutoutBox = {
      x: 0.25,
      y: targetTopFrac,
      w: 0.5,
      h: targetBotFrac - targetTopFrac,
    };

    for (const [time, frame] of rawFrames.entries()) {
      const sq = drawCutoutIntoSquare(
        frame.canvas,
        uMinX,
        uMinY,
        cropW,
        cropH,
        targetTopFrac,
        targetBotFrac,
        squareSize
      );
      squareByTime.set(time, sq.canvas);
      sharedBox = sq.box;
    }

    const images = new Map<MoodKey, SpriteSource>();
    for (const [mood, time] of Object.entries(moodTimestamps) as [MoodKey, number][]) {
      const canvas = squareByTime.get(time);
      if (canvas) images.set(mood, canvas);
    }

    return images.size > 0 ? { images, box: sharedBox } : null;
  } catch {
    return null;
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export function buildCharacterRig(
  preset: 'akandra' | 'avindra',
  box: CutoutBox
): CharacterRig {
  const toU = (bx: number) => box.x + bx * box.w;
  const toV = (by: number) => box.y + by * box.h;

  if (preset === 'akandra') {
    return {
      disc: { x: 0.5, y: 0.57, r: 0.39 },
      nose: { x: toU(0.5), y: toV(0.308), r: 0.044 },
      cheeks: [
        { x: toU(0.34), y: toV(0.325) },
        { x: toU(0.66), y: toV(0.325) },
      ],
      face: { x: toU(0.5), y: toV(0.285), rx: 0.30 * box.w, ry: 0.165 * box.h },
      leftEye: { x: toU(0.395), y: toV(0.268) },
      rightEye: { x: toU(0.605), y: toV(0.268) },
      eyeRadii: { rx: 0.115 * box.w, ry: 0.042 * box.h },
      mouth: { x: toU(0.5), y: toV(0.36) },
      mouthRadii: { rx: 0.12 * box.w, ry: 0.032 * box.h },
      hairLine: toV(0.185),
      eyeLine: toV(0.305),
      headBottom: toV(0.42),
      torsoBottom: toV(0.765),
      armCenterOffset: 0.25 * box.w,
      armTop: toV(0.55),
      armBottom: toV(0.78),
      footStart: toV(0.78),
      footEnd: toV(0.99),
    };
  }

  return {
    disc: { x: 0.5, y: 0.65, r: 0.32 },
    nose: { x: toU(0.5), y: toV(0.34), r: 0.042 },
    cheeks: [
      { x: toU(0.33), y: toV(0.355) },
      { x: toU(0.67), y: toV(0.355) },
    ],
    face: { x: toU(0.5), y: toV(0.305), rx: 0.33 * box.w, ry: 0.175 * box.h },
    leftEye: { x: toU(0.382), y: toV(0.295) },
    rightEye: { x: toU(0.618), y: toV(0.295) },
    eyeRadii: { rx: 0.122 * box.w, ry: 0.046 * box.h },
    mouth: { x: toU(0.5), y: toV(0.388) },
    mouthRadii: { rx: 0.115 * box.w, ry: 0.032 * box.h },
    hairLine: toV(0.195),
    eyeLine: toV(0.335),
    headBottom: toV(0.445),
    torsoBottom: toV(0.765),
    armCenterOffset: 0.24 * box.w,
    armTop: toV(0.54),
    armBottom: toV(0.79),
    footStart: toV(0.79),
    footEnd: toV(0.99),
  };
}

interface ExprState {
  eyeSquint: number;
  eyeWiden: number;
  mouthCurve: number;
  mouthOpen: number;
  headLean: number;
  dizzy: number;
}

function getTargetExpr(mood: MoodKey): ExprState {
  switch (mood) {
    case 'l_left':
      return { eyeSquint: 0.05, eyeWiden: 0, mouthCurve: 0.22, mouthOpen: 0, headLean: -0.02, dizzy: 0 };
    case 'l_right':
      return { eyeSquint: 0.06, eyeWiden: 0, mouthCurve: 0.38, mouthOpen: 0.1, headLean: 0.02, dizzy: 0 };
    case 'x_cross':
      return { eyeSquint: 0.92, eyeWiden: 0, mouthCurve: -0.15, mouthOpen: 0, headLean: 0, dizzy: 0 };
    case 'x_tongue':
      return { eyeSquint: 0.24, eyeWiden: 0.08, mouthCurve: 0.85, mouthOpen: 0.45, headLean: 0.008, dizzy: 0 };
    case 'x_shock':
      return { eyeSquint: 0, eyeWiden: 0.95, mouthCurve: -0.22, mouthOpen: 0.85, headLean: 0, dizzy: 0 };
    case 'x_laugh':
      return { eyeSquint: 0.82, eyeWiden: 0, mouthCurve: 0.95, mouthOpen: 0.65, headLean: 0, dizzy: 0 };
    case 'x_skeptic':
      return { eyeSquint: 0.32, eyeWiden: 0, mouthCurve: 0.28, mouthOpen: 0, headLean: -0.014, dizzy: 0 };
    case 'x_whistle':
      return { eyeSquint: 0.16, eyeWiden: 0.22, mouthCurve: 0.68, mouthOpen: 0.22, headLean: 0.014, dizzy: 0 };
    case 'x_smug':
      return { eyeSquint: 0.28, eyeWiden: 0, mouthCurve: 0.48, mouthOpen: 0, headLean: 0.01, dizzy: 0 };
    case 'x_dizzy':
      return { eyeSquint: 0.72, eyeWiden: 0, mouthCurve: -0.35, mouthOpen: 0.35, headLean: 0, dizzy: 1 };
    case 'g_grimace':
      return { eyeSquint: 0.52, eyeWiden: 0, mouthCurve: -0.55, mouthOpen: 0.26, headLean: 0, dizzy: 0 };
    case 'g_ouch':
      return { eyeSquint: 0.35, eyeWiden: 0.48, mouthCurve: -0.72, mouthOpen: 0.75, headLean: 0, dizzy: 0 };
    case 'g_squish':
      return { eyeSquint: 0.96, eyeWiden: 0, mouthCurve: 0.18, mouthOpen: 0, headLean: 0, dizzy: 0 };
    case 'base':
    default:
      return { eyeSquint: 0, eyeWiden: 0, mouthCurve: 0.04, mouthOpen: 0, headLean: 0, dizzy: 0 };
  }
}

const GRID = 128;
const SLOTS = 4;
const SIGMA = 0.072;
const SPRING = 260;
const DAMPING = 11;
const FADE = 0.09;

const faceVert = `#version 300 es
in vec2 aUv;
uniform vec2 uView;
uniform vec3 uStage;
uniform float uFootStart;
uniform float uFootEnd;
uniform float uHeadLean;
uniform vec4 uGrab[${SLOTS}];
out vec2 vUv;
out float vStretch;
void main() {
  vec2 p = uStage.xy + aUv * uStage.z;
  float s = 0.0;
  float footAnchor = smoothstep(uFootStart, uFootEnd, aUv.y);
  float upperFactor = 1.0 - smoothstep(0.18, 0.72, aUv.y);
  p.x += uHeadLean * uStage.z * upperFactor;
  for (int i = 0; i < ${SLOTS}; i++) {
    vec2 d = aUv - uGrab[i].xy;
    float len = length(uGrab[i].zw) / uStage.z;
    float sig = ${SIGMA} * (1.0 + 0.35 * len);
    float w = exp(-dot(d, d) / (2.0 * sig * sig));
    vec2 offset = uGrab[i].zw * w * (1.0 - footAnchor * 0.7);
    p += offset;
    s += w * len;
  }
  vUv = aUv;
  vStretch = s;
  vec2 c = p / uView * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const faceFrag = `#version 300 es
precision highp float;
in vec2 vUv;
in float vStretch;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;
uniform vec4 uDisc;
uniform float uFlush;
uniform vec4 uCheeks;
uniform vec4 uFace;
uniform vec3 uNose;
uniform float uSingleSprite;
uniform vec4 uEyes;
uniform vec2 uEyeRadii;
uniform vec2 uMouth;
uniform vec2 uMouthRadii;
uniform vec4 uExpr;
uniform vec2 uLook;
uniform float uDizzyPhase;
out vec4 outColor;

float blob(vec2 p, vec2 c, float r) {
  vec2 d = p - c;
  return exp(-dot(d, d) / (2.0 * r * r));
}

vec2 warpEye(vec2 uv, vec2 center, vec2 radii, float squint, float widen, vec2 look, float dizzy) {
  vec2 d = (uv - center) / radii;
  float r2 = dot(d, d);
  if (r2 > 2.6) return uv;
  float mask = exp(-r2 * 1.15);
  vec2 res = uv;
  // Look shift inside iris/pupil area
  float inner = exp(-r2 * 2.6);
  res -= look * radii * 0.24 * inner;
  // Dizzy wobble
  if (dizzy > 0.01) {
    res.x += sin(uDizzyPhase + d.y * 2.8) * radii.x * 0.14 * dizzy * mask;
    res.y += cos(uDizzyPhase * 1.2 + d.x * 2.8) * radii.y * 0.14 * dizzy * mask;
  }
  // Vertical squint (pulls skin/lids inward toward eye center)
  float dy = uv.y - center.y;
  res.y += dy * (squint * 1.85 - widen * 0.28) * mask;
  // Radial widen/squash
  float dx = uv.x - center.x;
  res.x -= dx * widen * 0.18 * mask;
  return res;
}

vec2 warpMouth(vec2 uv, vec2 center, vec2 radii, float curve, float openAmt) {
  vec2 d = (uv - center) / radii;
  float r2 = dot(d, d);
  if (r2 > 2.8) return uv;
  float mask = exp(-r2 * 1.1);
  vec2 res = uv;
  // Curve corners upward for smile or downward for ouch/grimace
  float cornerWeight = clamp(d.x * d.x, 0.0, 1.3);
  res.y += curve * cornerWeight * radii.y * 0.55 * mask;
  // Open mouth vertically
  float dy = uv.y - center.y;
  res.y -= dy * openAmt * 0.42 * mask;
  // Subtle widen on smile
  res.x -= (uv.x - center.x) * curve * 0.12 * mask;
  return res;
}

void main() {
  vec2 uv = vUv;
  if (uSingleSprite > 0.5) {
    float dizzyAmt = step(0.001, abs(uDizzyPhase));
    vec2 eyeL = warpEye(vUv, uEyes.xy, uEyeRadii, uExpr.x, uExpr.y, uLook, dizzyAmt);
    vec2 eyeR = warpEye(eyeL, uEyes.zw, uEyeRadii, uExpr.x, uExpr.y, uLook, dizzyAmt);
    uv = warpMouth(eyeR, uMouth, uMouthRadii, uExpr.z, uExpr.w);
  }

  vec4 c = uSingleSprite > 0.5 ? texture(uA, uv) : mix(texture(uA, uv), texture(uB, uv), uMix);

  vec3 rgb = c.a > 0.0 ? c.rgb / c.a : vec3(0.0);
  float skin = smoothstep(0.04, 0.16, rgb.r - rgb.b);
  float blush = blob(vUv, uCheeks.xy, 0.055) + blob(vUv, uCheeks.zw, 0.055) + 0.8 * blob(vUv, uNose.xy, uNose.z);
  vec2 e = (vUv - uFace.xy) / uFace.zw;
  float face = 1.0 - smoothstep(0.55, 1.05, length(e));
  float exprBlush = uSingleSprite > 0.5 ? clamp(uExpr.z * 0.25, 0.0, 0.25) : 0.0;
  float m = blush * smoothstep(0.0, 0.5, uFlush + exprBlush) + face * smoothstep(0.4, 1.0, uFlush) * 0.9;
  m += clamp(vStretch * 0.7, 0.0, 0.45);
  m = clamp(m, 0.0, 1.0) * skin;
  rgb *= mix(vec3(1.0), vec3(1.08, 0.56, 0.54), m);

  outColor = vec4(rgb * c.a, c.a);
}`;

const discVert = `#version 300 es
in vec2 aUv;
uniform vec2 uView;
uniform vec3 uStage;
uniform vec3 uDisc;
out vec2 vP;
void main() {
  vP = (aUv * 2.0 - 1.0) * (uDisc.z + 0.01);
  vec2 p = uStage.xy + (uDisc.xy + vP) * uStage.z;
  vec2 c = p / uView * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const discFrag = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec3 uDisc;
uniform float uAa;
uniform vec3 uColor;
out vec4 outColor;
void main() {
  float a = 1.0 - smoothstep(uDisc.z - uAa, uDisc.z + uAa, length(vP));
  outColor = vec4(uColor * a, a);
}`;

function compileProgram(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const prog = gl.createProgram();
  if (!prog) throw new Error('program');
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) throw new Error('shader');
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
    }
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
  }
  return prog;
}

function getUniforms<T extends string>(
  gl: WebGL2RenderingContext,
  prog: WebGLProgram,
  names: readonly T[]
): Record<T, WebGLUniformLocation | null> {
  return Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<
    T,
    WebGLUniformLocation | null
  >;
}

interface GrabSlot {
  pointer: number | null;
  ax: number;
  ay: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  live: boolean;
}

export interface StageRect {
  x: number;
  y: number;
  size: number;
}

export interface CharacterInitConfig {
  id: CharacterId;
  rig: CharacterRig;
  images: Map<MoodKey, SpriteSource>;
  singleSprite: boolean;
}

interface CharacterActor {
  id: CharacterId;
  rig: CharacterRig;
  singleSprite: boolean;
  images: Map<MoodKey, SpriteSource>;
  textures: Map<MoodKey, WebGLTexture>;
  uploadedSources: Map<SpriteSource, WebGLTexture>;
  texA: MoodKey;
  texB: MoodKey;
  mix: number;
  mood: MoodKey;
  expr: ExprState;
  look: { x: number; y: number };
  targetLook: { x: number; y: number };
  alpha: Uint8ClampedArray;
  slots: GrabSlot[];
  stage: StageRect;
  flush: number;
  lastHeld: number;
  dizzyTime: number;
}

export class FaceEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private actors = new Map<CharacterId, CharacterActor>();
  private actorOrder: CharacterId[] = [];
  private discColor: [number, number, number];
  private faceProg: WebGLProgram;
  private discProg: WebGLProgram;
  private fu: Record<
    | 'uView'
    | 'uStage'
    | 'uFootStart'
    | 'uFootEnd'
    | 'uHeadLean'
    | 'uGrab'
    | 'uA'
    | 'uB'
    | 'uMix'
    | 'uDisc'
    | 'uFlush'
    | 'uCheeks'
    | 'uFace'
    | 'uNose'
    | 'uSingleSprite'
    | 'uEyes'
    | 'uEyeRadii'
    | 'uMouth'
    | 'uMouthRadii'
    | 'uExpr'
    | 'uLook'
    | 'uDizzyPhase',
    WebGLUniformLocation | null
  >;
  private du: Record<'uView' | 'uStage' | 'uDisc' | 'uAa' | 'uColor', WebGLUniformLocation | null>;
  private faceVao: WebGLVertexArrayObject | null;
  private discVao: WebGLVertexArrayObject | null;
  private indexCount: number;
  private alphaSize = 256;
  private view = { w: 1, h: 1, dpr: 1 };
  private raf = 0;
  private last = 0;
  private warmTimer: number | null = null;
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    configs: CharacterInitConfig[],
    discColor: string
  ) {
    this.canvas = canvas;

    const gl = canvas.getContext('webgl2', {
      premultipliedAlpha: true,
      antialias: true,
      alpha: true,
    });
    if (!gl) throw new Error('webgl2 unavailable');
    this.gl = gl;

    const rgb = [1, 3, 5].map((i) => parseInt(discColor.slice(i, i + 2), 16) / 255);
    this.discColor = [rgb[0], rgb[1], rgb[2]];

    this.faceProg = compileProgram(gl, faceVert, faceFrag);
    this.discProg = compileProgram(gl, discVert, discFrag);
    this.fu = getUniforms(gl, this.faceProg, [
      'uView',
      'uStage',
      'uFootStart',
      'uFootEnd',
      'uHeadLean',
      'uGrab',
      'uA',
      'uB',
      'uMix',
      'uDisc',
      'uFlush',
      'uCheeks',
      'uFace',
      'uNose',
      'uSingleSprite',
      'uEyes',
      'uEyeRadii',
      'uMouth',
      'uMouthRadii',
      'uExpr',
      'uLook',
      'uDizzyPhase',
    ]);
    this.du = getUniforms(gl, this.discProg, ['uView', 'uStage', 'uDisc', 'uAa', 'uColor']);

    const n = GRID + 1;
    const uv = new Float32Array(n * n * 2);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        uv[(y * n + x) * 2] = x / GRID;
        uv[(y * n + x) * 2 + 1] = y / GRID;
      }
    }

    const idx = new Uint16Array(GRID * GRID * 6);
    let k = 0;
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const a = y * n + x;
        idx.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], k);
        k += 6;
      }
    }
    this.indexCount = idx.length;
    this.faceVao = this.createVao(this.faceProg, uv, idx);
    this.discVao = this.createVao(this.discProg, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), null);

    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = alphaCanvas.height = this.alphaSize;
    const ctx = alphaCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('2d context unavailable');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    for (const cfg of configs) {
      const baseSrc = cfg.images.get('base');
      if (!baseSrc) throw new Error(`base image missing for ${cfg.id}`);
      ctx.clearRect(0, 0, this.alphaSize, this.alphaSize);
      ctx.drawImage(baseSrc, 0, 0, this.alphaSize, this.alphaSize);
      const alpha = new Uint8ClampedArray(ctx.getImageData(0, 0, this.alphaSize, this.alphaSize).data);

      const actor: CharacterActor = {
        id: cfg.id,
        rig: cfg.rig,
        singleSprite: cfg.singleSprite,
        images: cfg.images,
        textures: new Map(),
        uploadedSources: new Map(),
        texA: 'base',
        texB: 'base',
        mix: 1,
        mood: 'base',
        expr: { ...getTargetExpr('base') },
        look: { x: 0, y: 0 },
        targetLook: { x: 0, y: 0 },
        alpha,
        slots: Array.from({ length: SLOTS }, () => ({
          pointer: null,
          ax: 0,
          ay: 0,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          tx: 0,
          ty: 0,
          live: false,
        })),
        stage: { x: 0, y: 0, size: 1 },
        flush: 0,
        lastHeld: 0,
        dizzyTime: 0,
      };
      this.actors.set(cfg.id, actor);
      this.actorOrder.push(cfg.id);
      this.getTexture(actor, 'base');
    }
  }

  private createVao(
    prog: WebGLProgram,
    data: Float32Array,
    idx: Uint16Array | null
  ): WebGLVertexArrayObject | null {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    if (idx) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return vao;
  }

  private getTexture(actor: CharacterActor, key: MoodKey): WebGLTexture {
    const lookupKey: MoodKey = actor.singleSprite ? 'base' : key;
    const cached = actor.textures.get(lookupKey);
    if (cached) return cached;
    const gl = this.gl;
    const src = actor.images.get(lookupKey) ?? actor.images.get('base');
    if (!src) throw new Error('image missing');
    const sharedTex = actor.uploadedSources.get(src);
    if (sharedTex) {
      actor.textures.set(lookupKey, sharedTex);
      return sharedTex;
    }
    const tex = gl.createTexture();
    if (!tex) throw new Error('texture');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    actor.uploadedSources.set(src, tex);
    actor.textures.set(lookupKey, tex);
    return tex;
  }

  public upgradeActorSprites(
    charId: CharacterId,
    newImages: Map<MoodKey, SpriteSource>,
    newRig?: CharacterRig
  ): void {
    if (this.destroyed) return;
    const actor = this.actors.get(charId);
    if (!actor) return;
    const gl = this.gl;

    for (const tex of actor.uploadedSources.values()) {
      gl.deleteTexture(tex);
    }
    actor.textures.clear();
    actor.uploadedSources.clear();
    actor.images = newImages;
    actor.singleSprite = false;
    if (newRig) actor.rig = newRig;

    const baseSrc = newImages.get('base');
    if (baseSrc) {
      const alphaCanvas = document.createElement('canvas');
      alphaCanvas.width = alphaCanvas.height = this.alphaSize;
      const ctx = alphaCanvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.clearRect(0, 0, this.alphaSize, this.alphaSize);
        ctx.drawImage(baseSrc, 0, 0, this.alphaSize, this.alphaSize);
        actor.alpha = new Uint8ClampedArray(
          ctx.getImageData(0, 0, this.alphaSize, this.alphaSize).data
        );
      }
    }

    actor.texA = actor.mood;
    actor.texB = actor.mood;
    actor.mix = 1;
    this.getTexture(actor, actor.mood);
    this.warm();
  }

  public warm(): void {
    const tasks: Array<{ actor: CharacterActor; key: MoodKey }> = [];
    for (const actor of this.actors.values()) {
      if (actor.singleSprite) continue;
      for (const k of actor.images.keys()) {
        if (!actor.textures.has(k)) tasks.push({ actor, key: k });
      }
    }
    const next = () => {
      if (this.destroyed) return;
      const item = tasks.shift();
      if (!item) return;
      this.getTexture(item.actor, item.key);
      this.warmTimer = window.setTimeout(next, 30);
    };
    next();
  }

  public resize(w: number, h: number, dpr: number): void {
    this.view = { w: Math.max(1, w), h: Math.max(1, h), dpr };
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
  }

  public setStages(stages: Record<CharacterId, StageRect>): void {
    for (const id of this.actorOrder) {
      const actor = this.actors.get(id);
      const st = stages[id];
      if (actor && st) actor.stage = st;
    }
  }

  public getRig(charId: CharacterId): CharacterRig {
    return this.actors.get(charId)?.rig ?? RIG;
  }

  public setFace(charId: CharacterId, key: MoodKey): void {
    const actor = this.actors.get(charId);
    if (!actor) return;
    actor.mood = key;
    if (!actor.singleSprite && key !== actor.texB) {
      if (actor.mix >= 0.5) actor.texA = actor.texB;
      actor.texB = key;
      actor.mix = 0;
    }
  }

  public setLook(charId: CharacterId, lx: number, ly: number): void {
    const actor = this.actors.get(charId);
    if (!actor) return;
    actor.targetLook.x = Math.max(-1, Math.min(1, lx));
    actor.targetLook.y = Math.max(-1, Math.min(1, ly));
  }

  private displace(actor: CharacterActor, u: number, v: number): [number, number] {
    let dx = 0;
    let dy = 0;
    for (const s of actor.slots) {
      if (!s.live) continue;
      const len = Math.hypot(s.ox, s.oy) / Math.max(1, actor.stage.size);
      const sig = SIGMA * (1 + 0.35 * len);
      const w = Math.exp(-((u - s.ax) ** 2 + (v - s.ay) ** 2) / (2 * sig * sig));
      dx += s.ox * w;
      dy += s.oy * w;
    }
    return [dx, dy];
  }

  public pick(px: number, py: number): { charId: CharacterId; u: number; v: number } | null {
    // Prefer actor whose stage center is closest to cursor if overlapping boxes
    const candidates = [...this.actorOrder]
      .map((id) => {
        const actor = this.actors.get(id)!;
        const cx = actor.stage.x + actor.stage.size * 0.5;
        return { actor, dist: Math.abs(px - cx) };
      })
      .sort((a, b) => a.dist - b.dist);

    for (const { actor } of candidates) {
      const { x, y, size } = actor.stage;
      if (size <= 0) continue;
      let u = (px - x) / size;
      let v = (py - y) / size;
      for (let i = 0; i < 5; i++) {
        const [dx, dy] = this.displace(actor, u, v);
        u = (px - dx - x) / size;
        v = (py - dy - y) / size;
      }
      if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
      const ax = Math.min(this.alphaSize - 1, Math.max(0, Math.floor(u * this.alphaSize)));
      const ay = Math.min(this.alphaSize - 1, Math.max(0, Math.floor(v * this.alphaSize)));
      const a = actor.alpha[(ay * this.alphaSize + ax) * 4 + 3];
      if (a > 80) {
        return { charId: actor.id, u, v };
      }
    }
    return null;
  }

  public grab(charId: CharacterId, pointer: number, u: number, v: number, px: number, py: number): void {
    const actor = this.actors.get(charId);
    if (!actor) return;
    const free =
      actor.slots.find((s) => !s.live) ??
      actor.slots
        .filter((s) => s.pointer === null)
        .sort((a, b) => Math.hypot(a.ox, a.oy) - Math.hypot(b.ox, b.oy))[0];
    if (!free) return;
    Object.assign(free, { pointer, ax: u, ay: v, ox: 0, oy: 0, vx: 0, vy: 0, live: true });
    this.drag(pointer, px, py);
  }

  public drag(pointer: number, px: number, py: number): CharacterId | null {
    for (const actor of this.actors.values()) {
      const s = actor.slots.find((slot) => slot.pointer === pointer);
      if (!s) continue;
      const { x, y, size } = actor.stage;
      const cx = Math.min(Math.max(px, 4), this.view.w - 4);
      const cy = Math.min(Math.max(py, 4), this.view.h - 4);
      const tx = cx - (x + s.ax * size);
      const ty = cy - (y + s.ay * size);
      const len = Math.hypot(tx, ty);
      const max = size * 1.1;
      const k = len > 0 ? (max * Math.tanh(len / max)) / len : 0;
      s.tx = tx * k;
      s.ty = ty * k;
      return actor.id;
    }
    return null;
  }

  public release(pointer: number): CharacterId | null {
    for (const actor of this.actors.values()) {
      const s = actor.slots.find((slot) => slot.pointer === pointer);
      if (s) {
        s.pointer = null;
        return actor.id;
      }
    }
    return null;
  }

  public poke(charId: CharacterId, u: number, v: number): void {
    const actor = this.actors.get(charId);
    if (!actor) return;
    const s = actor.slots.find((slot) => !slot.live);
    if (!s) return;
    const size = actor.stage.size;
    Object.assign(s, {
      pointer: null,
      ax: u,
      ay: v,
      ox: 0,
      oy: 0,
      vx: (0.5 - u) * size * 2.2,
      vy: size * 0.9,
      live: true,
    });
  }

  public relax(charId?: CharacterId): void {
    const list = charId ? [this.actors.get(charId)].filter(Boolean) : [...this.actors.values()];
    for (const actor of list) {
      if (!actor) continue;
      actor.flush = 0;
      this.setFace(actor.id, 'base');
      for (const s of actor.slots) {
        s.pointer = null;
      }
    }
  }

  public getFlush(charId: CharacterId): number {
    return this.actors.get(charId)?.flush ?? 0;
  }

  public isHeld(charId: CharacterId): boolean {
    return this.actors.get(charId)?.slots.some((s) => s.pointer !== null) ?? false;
  }

  public get anyHeld(): boolean {
    for (const actor of this.actors.values()) {
      if (actor.slots.some((s) => s.pointer !== null)) return true;
    }
    return false;
  }

  private getActorStretch(actor: CharacterActor): number {
    const size = Math.max(1, actor.stage.size);
    return Math.max(
      0,
      ...actor.slots.map((s) => (s.live ? Math.hypot(s.ox, s.oy) / size : 0))
    );
  }

  public start(): void {
    if (this.raf || this.destroyed) return;
    const tick = (t: number) => {
      if (this.destroyed) return;
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min((t - (this.last || t)) / 1000, 1 / 30);
      this.last = t;
      this.step(dt, t);
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }

  public stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
  }

  private step(dt: number, now: number): void {
    for (const actor of this.actors.values()) {
      for (const s of actor.slots) {
        if (!s.live) continue;
        if (s.pointer !== null) {
          const nx = s.ox + (s.tx - s.ox) * Math.min(1, dt * 38);
          const ny = s.oy + (s.ty - s.oy) * Math.min(1, dt * 38);
          s.vx = dt > 0 ? (nx - s.ox) / dt : 0;
          s.vy = dt > 0 ? (ny - s.oy) / dt : 0;
          s.ox = nx;
          s.oy = ny;
          continue;
        }
        const h = dt / 3;
        for (let i = 0; i < 3; i++) {
          s.vx += (-SPRING * s.ox - DAMPING * s.vx) * h;
          s.vy += (-SPRING * s.oy - DAMPING * s.vy) * h;
          s.ox += s.vx * h;
          s.oy += s.vy * h;
        }
        if (Math.hypot(s.ox, s.oy) < 0.25 && Math.hypot(s.vx, s.vy) < 6) s.live = false;
      }

      const actorHeld = actor.slots.some((s) => s.pointer !== null);
      if (actorHeld) {
        actor.lastHeld = now;
        actor.flush = Math.min(
          1,
          actor.flush + dt * 0.3 * Math.min(1, this.getActorStretch(actor) / 0.4 + 0.15)
        );
      } else if (now - actor.lastHeld > 1600) {
        actor.flush = Math.max(0, actor.flush - dt * 0.07);
      }

      if (actor.mix < 1) {
        actor.mix = Math.min(1, actor.mix + dt / FADE);
        if (actor.mix >= 1) actor.texA = actor.texB;
      }

      const target = getTargetExpr(actor.mood);
      const blend = Math.min(1, dt * 14);
      actor.expr.eyeSquint += (target.eyeSquint - actor.expr.eyeSquint) * blend;
      actor.expr.eyeWiden += (target.eyeWiden - actor.expr.eyeWiden) * blend;
      actor.expr.mouthCurve += (target.mouthCurve - actor.expr.mouthCurve) * blend;
      actor.expr.mouthOpen += (target.mouthOpen - actor.expr.mouthOpen) * blend;
      actor.expr.headLean += (target.headLean - actor.expr.headLean) * blend;
      actor.expr.dizzy += (target.dizzy - actor.expr.dizzy) * blend;
      actor.look.x += (actor.targetLook.x - actor.look.x) * Math.min(1, dt * 10);
      actor.look.y += (actor.targetLook.y - actor.look.y) * Math.min(1, dt * 10);
      if (actor.expr.dizzy > 0.02) actor.dizzyTime += dt * 7;
      else actor.dizzyTime = 0;
    }
  }

  private draw(): void {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    const { w, h, dpr } = this.view;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // 1. Draw all teal backdrop discs first
    gl.useProgram(this.discProg);
    gl.uniform2f(this.du.uView, w, h);
    gl.uniform3f(this.du.uColor, ...this.discColor);
    gl.bindVertexArray(this.discVao);
    for (const id of this.actorOrder) {
      const actor = this.actors.get(id)!;
      const { x, y, size } = actor.stage;
      const { disc } = actor.rig;
      gl.uniform3f(this.du.uStage, x, y, size);
      gl.uniform3f(this.du.uDisc, disc.x, disc.y, disc.r);
      gl.uniform1f(this.du.uAa, 1 / Math.max(1, size * dpr));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // 2. Draw all characters cleanly above discs
    gl.useProgram(this.faceProg);
    gl.uniform2f(this.fu.uView, w, h);
    gl.bindVertexArray(this.faceVao);

    for (const id of this.actorOrder) {
      const actor = this.actors.get(id)!;
      const { x, y, size } = actor.stage;
      const rig = actor.rig;
      gl.uniform3f(this.fu.uStage, x, y, size);
      gl.uniform1f(this.fu.uFootStart, rig.footStart);
      gl.uniform1f(this.fu.uFootEnd, rig.footEnd);
      gl.uniform1f(
        this.fu.uHeadLean,
        actor.singleSprite ? actor.expr.headLean + actor.look.x * 0.012 : actor.expr.headLean * 0.5
      );

      const g = new Float32Array(SLOTS * 4);
      actor.slots.forEach((s, i) => {
        if (s.live) g.set([s.ax, s.ay, s.ox, s.oy], i * 4);
      });
      gl.uniform4fv(this.fu.uGrab, g);
      gl.uniform4f(this.fu.uDisc, rig.disc.x, rig.disc.y, rig.disc.r, 1 / Math.max(1, size * dpr));
      gl.uniform1f(this.fu.uFlush, actor.flush);
      gl.uniform4f(
        this.fu.uCheeks,
        rig.cheeks[0].x,
        rig.cheeks[0].y,
        rig.cheeks[1].x,
        rig.cheeks[1].y
      );
      gl.uniform4f(this.fu.uFace, rig.face.x, rig.face.y, rig.face.rx, rig.face.ry);
      gl.uniform3f(this.fu.uNose, rig.nose.x, rig.nose.y, rig.nose.r);

      gl.uniform1f(this.fu.uSingleSprite, actor.singleSprite ? 1.0 : 0.0);
      gl.uniform4f(
        this.fu.uEyes,
        rig.leftEye.x,
        rig.leftEye.y,
        rig.rightEye.x,
        rig.rightEye.y
      );
      gl.uniform2f(this.fu.uEyeRadii, rig.eyeRadii.rx, rig.eyeRadii.ry);
      gl.uniform2f(this.fu.uMouth, rig.mouth.x, rig.mouth.y);
      gl.uniform2f(this.fu.uMouthRadii, rig.mouthRadii.rx, rig.mouthRadii.ry);
      gl.uniform4f(
        this.fu.uExpr,
        actor.expr.eyeSquint,
        actor.expr.eyeWiden,
        actor.expr.mouthCurve,
        actor.expr.mouthOpen
      );
      gl.uniform2f(this.fu.uLook, actor.look.x, actor.look.y);
      gl.uniform1f(this.fu.uDizzyPhase, actor.dizzyTime);

      gl.uniform1f(this.fu.uMix, actor.mix);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(actor, actor.texA));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.getTexture(actor, actor.texB));
      gl.uniform1i(this.fu.uA, 0);
      gl.uniform1i(this.fu.uB, 1);
      gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.stop();
    if (this.warmTimer !== null) {
      window.clearTimeout(this.warmTimer);
    }
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
