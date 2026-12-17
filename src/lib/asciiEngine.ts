import { SORRYS } from '../data/languages';
import { NATIVE_FONT_STACK } from './scriptFonts';

export const DEFAULT_PORTRAIT_SRC =
  '/assets/aistudio/file_000000000a788208a46247054eb80304_0d94dd1e.png';

export type PaletteId = 'true-color' | 'hibiscus' | 'amber' | 'paper';
export type ScriptMode = 'romanized' | 'native';
export type FramingMode = 'closeup' | 'eyes' | 'full';

export interface EyeCalibration {
  leftEye: { cx: number; cy: number; rx: number; ry: number };
  rightEye: { cx: number; cy: number; rx: number; ry: number };
  chin: { cx: number; cy: number };
}

// Calibrated directly against the uploaded 941x1672 portrait pixels
export const DEFAULT_CALIBRATION: EyeCalibration = {
  leftEye: { cx: 0.340, cy: 0.413, rx: 0.082, ry: 0.020 },
  rightEye: { cx: 0.652, cy: 0.404, rx: 0.080, ry: 0.019 },
  chin: { cx: 0.495, cy: 0.695 },
};

export interface PaletteMeta {
  id: PaletteId;
  label: string;
  isLight: boolean;
  bgHex: string;
  bgU32: number; // ABGR little-endian for Uint32Array ImageData
  swatch: [string, string, string];
}

// Pack RGBA into little-endian Uint32 (ABGR)
export function packABGR(r: number, g: number, b: number, a: number = 255): number {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

export const PALETTES: PaletteMeta[] = [
  {
    id: 'true-color',
    label: 'True Color',
    isLight: false,
    bgHex: '#000000',
    bgU32: packABGR(0, 0, 0),
    swatch: ['#000000', '#E8AE8A', '#F22245'],
  },
  {
    id: 'hibiscus',
    label: 'Hibiscus',
    isLight: false,
    bgHex: '#000000',
    bgU32: packABGR(0, 0, 0),
    swatch: ['#000000', '#CFCAC4', '#F22245'],
  },
  {
    id: 'amber',
    label: 'Amber',
    isLight: false,
    bgHex: '#000000',
    bgU32: packABGR(0, 0, 0),
    swatch: ['#000000', '#C47B2B', '#FFE0A3'],
  },
  {
    id: 'paper',
    label: 'Paper',
    isLight: true,
    bgHex: '#F4F1EA',
    bgU32: packABGR(244, 241, 234),
    swatch: ['#F4F1EA', '#5E4B41', '#C81D3B'],
  },
];

export function getPalette(id: PaletteId): PaletteMeta {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export const FRAMING_OPTIONS: { id: FramingMode; label: string }[] = [
  { id: 'closeup', label: 'Close-Up' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'full', label: 'Full' },
];

export const MONO_FONT = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
export const NATIVE_FONT = NATIVE_FONT_STACK;

export interface CropRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export function getCropRect(framing: FramingMode, isDefaultPortrait: boolean, aspect: number): CropRect {
  if (!isDefaultPortrait) {
    if (framing === 'eyes') return { u0: 0.08, v0: 0.22, u1: 0.92, v1: 0.56 };
    if (framing === 'closeup' && aspect > 1.15) return { u0: 0.0, v0: 0.12, u1: 1.0, v1: 0.78 };
    return { u0: 0.0, v0: 0.0, u1: 1.0, v1: 1.0 };
  }
  if (framing === 'eyes') {
    // Dramatic widescreen crop showcasing hibiscus, tika, bindi & blinking eyes
    return { u0: 0.0, v0: 0.23, u1: 1.0, v1: 0.55 };
  }
  if (framing === 'closeup') {
    // Iconic close-up: full crown, tika, hibiscus, eyes, smile & chin
    return { u0: 0.0, v0: 0.15, u1: 1.0, v1: 0.74 };
  }
  return { u0: 0.0, v0: 0.05, u1: 1.0, v1: 0.98 };
}

export interface LoadedPortrait {
  image: HTMLImageElement;
  naturalW: number;
  naturalH: number;
  isDefault: boolean;
  // Compact uncropped raw RGB buffer for fast grading & real-time gaze sampling
  sampleW: number;
  sampleH: number;
  rawRgb: Uint8ClampedArray;
  sharpRgb: Uint8ClampedArray;
  bgMask: Float32Array;
  rimMask: Float32Array;
}

// Sparse list of non-zero pixels for a single (cellW x cellH) glyph tile: [dx, dy, alpha, ...]
export type GlyphSprite = Uint8Array;

export interface GlyphSet {
  cellW: number;
  cellH: number;
  sprites: GlyphSprite[];
  // For native mode: each language has an ordered array of contiguous sprite IDs slicing its intact phrase
  nativeSlices: number[][];
  // For romanized mode: map char -> sprite ID
  charToSprite: Map<string, number>;
}

export interface AsciiGrid {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  bufW: number;
  bufH: number;
  crop: CropRect;
  palette: PaletteMeta;
  scriptMode: ScriptMode;
  count: number;
  glyphs: GlyphSet;
  // Per-cell flat typed arrays (length = count = cols * rows)
  spriteId: Uint16Array;
  langId: Uint8Array;
  baseX: Int16Array;
  baseY: Int16Array;
  // Normalized uncropped image coordinates (0..1)
  u: Float32Array;
  v: Float32Array;
  // Full per-pixel bilinear-interpolated graded packed RGB (0x00BBGGRR, length = bufW * bufH)
  gradedBufRgb: Uint32Array;
  // Average cell luminance (0..255) for fast visibility checks
  baseLum: Uint8Array;
  // Whether this cell belongs to the bright exterior wall
  isBg: Uint8Array;
  // Edge feather alpha multiplier (0..1) so portrait melts smoothly into pure black/paper
  feather: Float32Array;
  // Per-cell launch delay (for O(1) live-eye landing check) & per-run randomized float-in metadata
  seqDelay: Float32Array;
  runCount: number;
  visibleRunCount: number;
  runStart: Int32Array;
  runLen: Uint16Array;
  runDelay: Float32Array;
  runOffsetX: Float32Array;
  runOffsetY: Float32Array;
  runIsDimWall: Uint8Array;
  sweepSpan: number;
  seqVisibleCount: number;
  seqDur: number;
  seqTotalDur: number;
  twinklePhase: Float32Array;
  // High-res graded sampling grid in full-image space (for live gaze-shifted iris lookups)
  gradedRgb: Uint8Array;
  gradedW: number;
  gradedH: number;
  // Cropped, subject-masked, edge-feathered graded canvas for subtle tonal depth backing
  gradedCanvas: HTMLCanvasElement;
  // Cropped, subject-masked authentic raw-photo canvas revealed locally during poetic close-ups
  realCanvas: HTMLCanvasElement;
  // Soft eyelid skin RGB sampled above each eye (updated with calibration/palette)
  eyelidLeftRgb: [number, number, number];
  eyelidRightRgb: [number, number, number];
  // Authentic raw-photo eyelid skin RGB for natural blinks during the real-image eyes close-up
  realEyelidLeftRgb: [number, number, number];
  realEyelidRightRgb: [number, number, number];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function boxBlur(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const inv = 1 / (radius * 2 + 1);

  for (let y = 0; y < h; y++) {
    let sum = 0;
    const row = y * w;
    for (let k = -radius; k <= radius; k++) {
      sum += src[row + (k < 0 ? 0 : k >= w ? w - 1 : k)];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * inv;
      sum +=
        src[row + (x + radius + 1 >= w ? w - 1 : x + radius + 1)] -
        src[row + (x - radius < 0 ? 0 : x - radius)];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      sum += tmp[(k < 0 ? 0 : k >= h ? h - 1 : k) * w + x];
    }
    for (let y = 0; y < h; y++) {
      dst[y * w + x] = sum * inv;
      sum +=
        tmp[(y + radius + 1 >= h ? h - 1 : y + radius + 1) * w + x] -
        tmp[(y - radius < 0 ? 0 : y - radius) * w + x];
    }
  }
  return dst;
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load portrait image.'));
    img.src = src;
  });
}

export function analyzePortrait(image: HTMLImageElement, isDefault: boolean): LoadedPortrait {
  const naturalW = image.naturalWidth;
  const naturalH = image.naturalHeight;
  const aspect = naturalH / Math.max(1, naturalW);

  // Near-native ultra-HD uncropped buffer (up to 900px wide, runs once on load) for razor-sharp facial detail
  const sampleW = Math.min(Math.max(360, naturalW), 900);
  const sampleH = Math.max(240, Math.round(sampleW * aspect));
  const c = document.createElement('canvas');
  c.width = sampleW;
  c.height = sampleH;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, sampleW, sampleH);
  const rgba = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const total = sampleW * sampleH;
  const rCh = new Float32Array(total);
  const gCh = new Float32Array(total);
  const bCh = new Float32Array(total);
  const rawRgb = new Uint8ClampedArray(total * 3);
  for (let i = 0; i < total; i++) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    rCh[i] = r;
    gCh[i] = g;
    bCh[i] = b;
    rawRgb[i * 3] = r;
    rawRgb[i * 3 + 1] = g;
    rawRgb[i * 3 + 2] = b;
  }

  // Clean multi-scale unsharp mask: fine (r=1) for lashes/bindi/brows + medium (r=6) for smooth nose/lip/cheek contour
  const rFine = boxBlur(rCh, sampleW, sampleH, 1);
  const gFine = boxBlur(gCh, sampleW, sampleH, 1);
  const bFine = boxBlur(bCh, sampleW, sampleH, 1);
  const rMed = boxBlur(rCh, sampleW, sampleH, 6);
  const gMed = boxBlur(gCh, sampleW, sampleH, 6);
  const bMed = boxBlur(bCh, sampleW, sampleH, 6);
  const sharpRgb = new Uint8ClampedArray(total * 3);
  const fineAmt = 1.02;
  const medAmt = 0.42;
  for (let i = 0; i < total; i++) {
    const rv = rCh[i];
    const gv = gCh[i];
    const bv = bCh[i];
    sharpRgb[i * 3] = clampByte(rv + (rv - rFine[i]) * fineAmt + (rv - rMed[i]) * medAmt);
    sharpRgb[i * 3 + 1] = clampByte(gv + (gv - gFine[i]) * fineAmt + (gv - gMed[i]) * medAmt);
    sharpRgb[i * 3 + 2] = clampByte(bv + (bv - bFine[i]) * fineAmt + (bv - bMed[i]) * medAmt);
  }

  // Flood-fill neutral bright exterior wall so it melts cleanly into pure black
  const visited = new Uint8Array(total);
  const rawBg = new Float32Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isWall = (idx: number) => {
    const r = rawRgb[idx * 3];
    const g = rawRgb[idx * 3 + 1];
    const b = rawRgb[idx * 3 + 2];
    const mx = r > g ? (r > b ? r : b) : g > b ? g : b;
    const mn = r < g ? (r < b ? r : b) : g < b ? g : b;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = mx > 0 ? (mx - mn) / mx : 0;
    return luma > 152 && sat < 0.145 && r - b < 24 && Math.abs(r - g) < 22;
  };

  const trySeed = (x: number, y: number) => {
    const idx = y * sampleW + x;
    if (visited[idx]) return;
    if (isWall(idx)) {
      visited[idx] = 1;
      rawBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < sampleW; x++) trySeed(x, 0);
  const sideMax = isDefault ? (sampleH * 0.68) | 0 : sampleH;
  for (let y = 0; y < sideMax; y++) {
    trySeed(0, y);
    trySeed(sampleW - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const x = cur % sampleW;
    const y = (cur - x) / sampleW;
    if (x > 0) trySeed(x - 1, y);
    if (x + 1 < sampleW) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y + 1 < sampleH) trySeed(x, y + 1);
  }

  const bgMask = boxBlur(boxBlur(rawBg, sampleW, sampleH, 9), sampleW, sampleH, 9);
  const subj = new Float32Array(total);
  for (let i = 0; i < total; i++) subj[i] = 1 - bgMask[i];
  const halo = boxBlur(boxBlur(subj, sampleW, sampleH, 30), sampleW, sampleH, 30);
  const rimMask = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    rimMask[i] = clamp01(halo[i] * bgMask[i] * 2.2);
  }

  return {
    image,
    naturalW,
    naturalH,
    isDefault,
    sampleW,
    sampleH,
    rawRgb,
    sharpRgb,
    bgMask,
    rimMask,
  };
}

// Single-readback missing-glyph (tofu) detector (<0.5ms)
let cachedRenderable: boolean[] | null = null;

function isLatinExtended(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c > 0x024f && c < 0x1e00) return false;
    if (c > 0x1eff && c < 0x2000) return false;
    if (c > 0x206f) return false;
  }
  return true;
}

function getRenderableFlags(): boolean[] {
  if (cachedRenderable) return cachedRenderable;
  const cell = 20;
  const w = (4 + SORRYS.length) * cell;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = cell;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    cachedRenderable = SORRYS.map(() => true);
    return cachedRenderable;
  }
  ctx.font = `700 14px ${NATIVE_FONT}`;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('\uFFFF', cell * 0.5, cell * 0.52);
  ctx.fillText('\u25A1', cell * 1.5, cell * 0.52);
  ctx.fillText('\uFFFD', cell * 2.5, cell * 0.52);
  ctx.fillText('\u0378', cell * 3.5, cell * 0.52);

  for (let i = 0; i < SORRYS.length; i++) {
    const t = SORRYS[i].text;
    if (isLatinExtended(t)) continue;
    const ch = Array.from(t.replace(/\s+/g, ''))[0];
    if (ch) ctx.fillText(ch, (4 + i + 0.5) * cell, cell * 0.52);
  }

  const data = ctx.getImageData(0, 0, w, cell).data;
  const fp = (slot: number) => {
    const x0 = slot * cell;
    let sum = 0;
    let hash = 0;
    for (let y = 0; y < cell; y++) {
      let o = (y * w + x0) * 4 + 3;
      for (let x = 0; x < cell; x++, o += 4) {
        const a = data[o];
        if (a > 0) {
          sum += a;
          hash = ((hash << 5) - hash + a + x * 17 + y) | 0;
        }
      }
    }
    return { sum, hash };
  };
  const r0 = fp(0);
  const r1 = fp(1);
  const r2 = fp(2);
  const r3 = fp(3);
  cachedRenderable = SORRYS.map((e, i) => {
    if (isLatinExtended(e.text)) return true;
    const v = fp(4 + i);
    if (v.sum === 0) return false;
    return !(
      (v.sum === r0.sum && v.hash === r0.hash) ||
      (v.sum === r1.sum && v.hash === r1.hash) ||
      (v.sum === r2.sum && v.hash === r2.hash) ||
      (v.sum === r3.sum && v.hash === r3.hash)
    );
  });
  return cachedRenderable;
}

function extractSparseSprite(
  rgba: Uint8ClampedArray,
  strideW: number,
  x0: number,
  cellW: number,
  cellH: number
): GlyphSprite {
  const buf: number[] = [];
  const tiny = cellH <= 7;
  const minA = tiny ? 14 : 22;
  const boostMul = tiny ? 1.38 : 1.25;
  for (let y = 0; y < cellH; y++) {
    const rowO = (y * strideW + x0) * 4 + 3;
    for (let x = 0; x < cellW; x++) {
      const a = rgba[rowO + x * 4];
      if (a > minA) {
        // Boost mid-alpha so thin monospace strokes stay razor-sharp & luminous on black
        const boosted = a < 210 ? Math.min(255, (a * boostMul) | 0) : 255;
        buf.push(x, y, boosted);
      }
    }
  }
  return new Uint8Array(buf);
}

// Cache pre-rasterized sparse glyph sprites by (cellW, cellH, scriptMode)
const glyphCache = new Map<string, GlyphSet>();

// Clears cached glyph sprites and renderability probes after on-demand native script fonts finish loading
export function clearGlyphCache(): void {
  glyphCache.clear();
  cachedRenderable = null;
}

function getGlyphSet(cellW: number, cellH: number, scriptMode: ScriptMode): GlyphSet {
  const key = `${scriptMode}:${cellW}x${cellH}`;
  const cached = glyphCache.get(key);
  if (cached) return cached;

  const sprites: GlyphSprite[] = [];
  const charToSprite = new Map<string, number>();
  const nativeSlices: number[][] = [];

  if (scriptMode === 'romanized') {
    // Collect unique uppercase ASCII/Latin characters across all 117 romanized phrases + separator
    const uniqueChars = new Set<string>([' ', '·']);
    for (const entry of SORRYS) {
      const up = entry.romanized.toUpperCase();
      for (const ch of up) uniqueChars.add(ch);
    }
    const chars = Array.from(uniqueChars);
    const stripW = Math.max(cellW, chars.length * cellW);
    const c = document.createElement('canvas');
    c.width = stripW;
    c.height = cellH;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    // Tight bold monospace glyph filling the cell with a crisp dark hairline border
    const fontSize = Math.max(5, Math.round(cellH * 0.90));
    ctx.font = `700 ${fontSize}px ${MONO_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch !== ' ') {
        ctx.fillText(ch, i * cellW + cellW * 0.5, cellH * 0.53);
      }
    }
    const rgba = ctx.getImageData(0, 0, stripW, cellH).data;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const id = sprites.length;
      if (ch === ' ') {
        // Faint centered micro-dot keeps words readable when zoomed without punching black holes in facial features
        const mx = cellW >> 1;
        const my = cellH >> 1;
        if (cellW >= 6 && cellH >= 8) {
          sprites.push(new Uint8Array([mx - 1, my, 96, mx, my, 120, mx - 1, my - 1, 72, mx, my - 1, 88]));
        } else {
          sprites.push(new Uint8Array([mx, my, 110]));
        }
      } else {
        sprites.push(extractSparseSprite(rgba, stripW, i * cellW, cellW, cellH));
      }
      charToSprite.set(ch, id);
    }
  } else {
    // Native scripts: render each of the 117 phrases INTACT, then slice its raster into cellW-wide grid tiles
    // so Hindi matras, Arabic ligatures, Bengali/Tamil conjuncts & CJK stay 100% unbroken!
    const renderable = getRenderableFlags();
    const fontSize = Math.max(6, Math.round(cellH * 0.88));
    const maxPhraseW = Math.max(180, cellH * 24);
    const c = document.createElement('canvas');
    c.width = maxPhraseW;
    c.height = cellH;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;

    // Single blank separator sprite at index 0
    sprites.push(new Uint8Array(0));
    // Single crisp dot separator sprite at index 1
    const mx = Math.max(0, (cellW >> 1) - (cellW >= 6 ? 1 : 0));
    const my = Math.max(0, (cellH >> 1) - (cellH >= 6 ? 1 : 0));
    if (cellW >= 6 && cellH >= 6) {
      sprites.push(new Uint8Array([mx, my, 185, mx + 1, my, 185, mx, my + 1, 185, mx + 1, my + 1, 185]));
    } else {
      sprites.push(new Uint8Array([mx, my, 195]));
    }

    // Measure & pack all 117 phrases into a mobile-safe 2048px-wide 2D canvas for 1 single getImageData call
    ctx.font = `700 ${fontSize}px ${NATIVE_FONT}`;
    const maxSheetW = 2048;
    const rects: { x: number; y: number; w: number; text: string; rtl: boolean }[] = [];
    let px = 0;
    let py = 0;
    for (let i = 0; i < SORRYS.length; i++) {
      const t = renderable[i] ? SORRYS[i].text : SORRYS[i].romanized;
      const mw = Math.min(maxPhraseW, Math.max(cellW, Math.ceil(ctx.measureText(t).width) + 2));
      const snapped = Math.ceil(mw / cellW) * cellW;
      if (px + snapped > maxSheetW && px > 0) {
        px = 0;
        py += cellH;
      }
      rects.push({ x: px, y: py, w: snapped, text: t, rtl: Boolean(SORRYS[i].rtl) && renderable[i] });
      px += snapped;
    }

    const sheetW = py === 0 ? Math.max(cellW, px) : maxSheetW;
    const sheetH = py + cellH;
    const strip = document.createElement('canvas');
    strip.width = sheetW;
    strip.height = sheetH;
    const sctx = strip.getContext('2d', { willReadFrequently: true })!;
    sctx.font = `700 ${fontSize}px ${NATIVE_FONT}`;
    sctx.fillStyle = '#ffffff';
    sctx.textBaseline = 'middle';

    for (let i = 0; i < rects.length; i++) {
      const rc = rects[i];
      sctx.direction = rc.rtl ? 'rtl' : 'ltr';
      sctx.textAlign = 'center';
      sctx.fillText(rc.text, rc.x + rc.w * 0.5, rc.y + cellH * 0.54, rc.w - 1);
    }
    sctx.direction = 'ltr';

    const rgba = sctx.getImageData(0, 0, sheetW, sheetH).data;
    const minA = cellH <= 7 ? 12 : 15;
    const boostMul = cellH <= 7 ? 1.44 : cellH <= 9 ? 1.40 : 1.30;
    for (let i = 0; i < rects.length; i++) {
      const rc = rects[i];
      const tileCount = rc.w / cellW;
      const sliceIds: number[] = [];
      for (let t = 0; t < tileCount; t++) {
        const buf: number[] = [];
        for (let yy = 0; yy < cellH; yy++) {
          const rowO = ((rc.y + yy) * sheetW + rc.x + t * cellW) * 4 + 3;
          for (let xx = 0; xx < cellW; xx++) {
            const a = rgba[rowO + xx * 4];
            if (a > minA) {
              buf.push(xx, yy, a < 210 ? Math.min(255, (a * boostMul) | 0) : 255);
            }
          }
        }
        const id = sprites.length;
        sprites.push(new Uint8Array(buf));
        sliceIds.push(id);
      }
      // Single crisp dot separator between languages (no 3-cell gaps breaking up facial detail)
      sliceIds.push(1);
      nativeSlices.push(sliceIds);
    }
  }

  if (glyphCache.size >= 6) {
    const oldest = glyphCache.keys().next().value;
    if (oldest !== undefined) glyphCache.delete(oldest);
  }
  const set: GlyphSet = { cellW, cellH, sprites, nativeSlices, charToSprite };
  glyphCache.set(key, set);
  return set;
}

// Anchors deep facial darks (iris 0.07, nostril 0.055, brow 0.125, bindi 0.23, lash 0.25)
// while expanding the tight 0.42..0.72 skin/lip/nose-shadow midtone band for sculptural likeness
function shapeDarkLuma(luma: number, contMul: number, brightMul: number, inEye: boolean): number {
  let t: number;
  if (luma < 0.22) {
    t = 0.022 + (luma / 0.22) * 0.11; // 0.022 .. 0.132
  } else if (luma < 0.78) {
    const u = (luma - 0.22) / 0.56;
    const s = u * u * (3 - 2 * u);
    t = 0.132 + (u * 0.50 + s * 0.50) * 0.65; // 0.132 .. 0.782 (preserves warm skin red-channel texture)
  } else {
    t = 0.782 + ((luma - 0.78) / 0.22) * 0.218;
  }
  t = ((t - 0.45) * contMul + 0.45) * brightMul;
  // Gentle warm dark floor outside the eyes so flowing dark hair retains delicate matrix texture
  const floor = inEye ? 0.008 : (0.036 + Math.min(luma, 0.16) * 0.18) * brightMul;
  if (t < floor) t = floor;
  if (inEye) {
    if (luma > 0.21) {
      const sclBoost = smoothstep(0.21, 0.36, luma);
      t = t + sclBoost * (0.30 + t * 0.36);
    } else if (luma < 0.17) {
      t *= 0.42;
    }
  }
  return clamp01(t);
}

function buildGradedBuffer(
  portrait: LoadedPortrait,
  paletteId: PaletteId,
  brightness: number,
  contrast: number,
  calibration: EyeCalibration
): Uint8Array {
  const { sampleW, sampleH, sharpRgb, bgMask, rimMask, isDefault } = portrait;
  const out = new Uint8Array(sampleW * sampleH * 3);
  const brightMul = brightness; // 0.65..1.45, default 1.04
  const contMul = contrast; // 0.7..1.45, default 1.12

  for (let y = 0; y < sampleH; y++) {
    const v = y / (sampleH - 1);
    const bottomFade = isDefault && v > 0.85 ? 1 - ((v - 0.85) / 0.15) * 0.45 : 1;
    for (let x = 0; x < sampleW; x++) {
      const u = x / (sampleW - 1);
      const idx = y * sampleW + x;
      const ro = sharpRgb[idx * 3] / 255;
      const go = sharpRgb[idx * 3 + 1] / 255;
      const bo = sharpRgb[idx * 3 + 2] / 255;
      const bg = bgMask[idx];
      const rim = rimMask[idx];
      const subj = 1 - bg;

      const luma = 0.299 * ro + 0.587 * go + 0.114 * bo;
      const maxC = ro > go ? (ro > bo ? ro : bo) : go > bo ? go : bo;
      const minC = ro < go ? (ro < bo ? ro : bo) : go < bo ? go : bo;
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

      // Pixel-calibrated smooth accent masks (zero cheek false positives)
      const isCrimsonRaw = isDefault
        ? smoothstep(0.20, 0.28, ro) *
          smoothstep(0.23, 0.31, ro - go) *
          smoothstep(1.58, 1.85, go > 0.005 ? ro / go : 4) *
          smoothstep(0.46, 0.56, sat) *
          smoothstep(0.06, 0.11, luma)
        : smoothstep(0.28, 0.40, ro) * smoothstep(0.24, 0.34, ro - go) * smoothstep(0.48, 0.62, sat);

      const inTika = isDefault && (u < 0.24 || (u > 0.40 && u < 0.58 && v > 0.20 && v < 0.35));
      const isStamenRaw =
        isDefault && u < 0.24 && v > 0.28 && v < 0.48
          ? smoothstep(0.62, 0.72, ro) *
            smoothstep(0.40, 0.48, go) *
            smoothstep(0.38, 0.28, bo) *
            smoothstep(0.52, 0.65, ro + go - 2 * bo) *
            smoothstep(0.48, 0.60, sat)
          : 0;

      const isTikaRaw = Math.max(
        isStamenRaw,
        inTika
          ? smoothstep(0.32, 0.42, sat) *
              smoothstep(0.12, 0.18, luma) *
              Math.max(
                smoothstep(1.06, 1.22, ro > 0.005 ? go / ro : 2),
                smoothstep(1.20, 1.38, go > 0.005 ? bo / go : 2),
                smoothstep(0.48, 0.58, ro) *
                  smoothstep(0.26, 0.34, go) *
                  smoothstep(0.34, 0.24, bo) *
                  smoothstep(0.40, 0.50, ro - bo) *
                  smoothstep(0.52, 0.62, sat)
              )
          : 0
      );

      const inLip = isDefault && u > 0.35 && u < 0.66 && v > 0.52 && v < 0.63;
      const isLipRaw = inLip
        ? smoothstep(1.30, 1.48, go > 0.005 ? ro / go : 2) *
          smoothstep(0.17, 0.25, ro - go) *
          smoothstep(0.90, 1.00, go > 0.005 ? bo / go : 1) *
          smoothstep(0.25, 0.34, sat) *
          smoothstep(0.26, 0.34, luma) *
          smoothstep(0.76, 0.66, luma)
        : 0;

      // Boost micro-contrast inside both eye openings so sclera & iris catchlights gleam
      const ldx = (u - calibration.leftEye.cx) / calibration.leftEye.rx;
      const ldy = (v - calibration.leftEye.cy) / calibration.leftEye.ry;
      const rdx = (u - calibration.rightEye.cx) / calibration.rightEye.rx;
      const rdy = (v - calibration.rightEye.cy) / calibration.rightEye.ry;
      const inEye = ldx * ldx + ldy * ldy < 1.05 || rdx * rdx + rdy * rdy < 1.05;

      let fr = 0;
      let fg = 0;
      let fb = 0;

      if (paletteId === 'true-color') {
        const targetL = shapeDarkLuma(luma, contMul, brightMul, inEye);
        const scale = luma > 0.004 ? targetL / luma : 1;
        let sr = ro * scale;
        let sg = go * scale;
        let sb = bo * scale;

        if (luma < 0.16 && !inEye) {
          sr *= 1.12;
          sg *= 0.99;
          sb *= 0.92;
        }

        const vib = inEye ? 0.45 : 1.14 + isCrimsonRaw * 0.56 + isTikaRaw * 0.54 + isLipRaw * 0.28;
        const sl = 0.299 * sr + 0.587 * sg + 0.114 * sb;
        sr = sl + (sr - sl) * vib;
        sg = sl + (sg - sl) * vib;
        sb = sl + (sb - sl) * vib;

        if (isCrimsonRaw > 0.01) {
          // Lift deep crimson hibiscus petals while preserving rich shading across petal folds
          const petalTone = 0.24 + clamp01(luma * 3.0) * 0.52;
          sr = Math.min(1, sr * (1 + 0.55 * isCrimsonRaw) + petalTone * isCrimsonRaw);
          sg = Math.min(1, sg * (1 - 0.24 * isCrimsonRaw) + 0.03 * isCrimsonRaw);
          sb = Math.min(1, sb * (1 - 0.10 * isCrimsonRaw) + 0.05 * isCrimsonRaw);
        }
        if (isStamenRaw > 0.01) {
          sr = Math.min(1, sr + 0.12 * isStamenRaw);
          sg = Math.min(1, sg + 0.10 * isStamenRaw);
          sb *= 1 - 0.18 * isStamenRaw;
        } else if (isTikaRaw > 0.01) {
          const boost = 1 + 0.24 * isTikaRaw;
          sr = Math.min(1, sr * boost);
          sg = Math.min(1, sg * boost);
          sb = Math.min(1, sb * boost);
        }

        sr *= bottomFade;
        sg *= bottomFade;
        sb *= bottomFade;

        // Clean velvety pitch-black backdrop with a whisper-thin soft studio rim behind hair silhouette
        const wall = (0.016 + rim * 0.13) * brightMul;
        fr = sr * subj + wall * bg;
        fg = sg * subj + wall * 0.96 * bg;
        fb = sb * subj + wall * 0.95 * bg;
      } else if (paletteId === 'hibiscus') {
        const ml = shapeDarkLuma(luma, contMul, brightMul, inEye) * bottomFade;
        let sr = ml * 1.02;
        let sg = ml;
        let sb = ml * 0.97;
        const pop = Math.max(isCrimsonRaw, isTikaRaw * 0.98, isLipRaw * 0.58);
        if (pop > 0.01) {
          const scale = luma > 0.004 ? Math.min(3.2, Math.max(1.25, ml / luma)) : 1.6;
          const petalLift = isCrimsonRaw > 0.3 ? 0.24 * isCrimsonRaw : isStamenRaw * 0.12;
          let cr = clamp01(ro * scale * 1.38 + petalLift);
          let cg = clamp01(go * scale * (isCrimsonRaw > 0.3 ? 0.65 : 1.12) + isStamenRaw * 0.08);
          let cb = clamp01(bo * scale * (isCrimsonRaw > 0.3 ? 0.80 : 1.05) + (isCrimsonRaw > 0.3 ? 0.04 : 0));
          const cl = 0.299 * cr + 0.587 * cg + 0.114 * cb;
          cr = clamp01(cl + (cr - cl) * 1.55);
          cg = clamp01(cl + (cg - cl) * 1.55);
          cb = clamp01(cl + (cb - cl) * 1.55);
          sr = sr * (1 - pop) + cr * pop;
          sg = sg * (1 - pop) + cg * pop;
          sb = sb * (1 - pop) + cb * pop;
        }
        const wall = (0.014 + rim * 0.12) * brightMul;
        fr = sr * subj + wall * bg;
        fg = sg * subj + wall * bg;
        fb = sb * subj + wall * bg;
      } else if (paletteId === 'amber') {
        const ml = shapeDarkLuma(luma, contMul, brightMul, inEye) * bottomFade;
        const wall = (0.014 + rim * 0.11) * brightMul;
        fr = ml * 1.12 * subj + wall * bg;
        fg = ml * 0.78 * subj + wall * 0.68 * bg;
        fb = ml * 0.42 * subj + wall * 0.36 * bg;
      } else {
        // Light archival ink on warm paper
        const inkL = clamp01((Math.pow(luma, 1.48) * 0.64 + 0.02) / Math.max(0.65, brightMul * 0.92));
        const scale = luma > 0.004 ? inkL / luma : 1;
        let sr = ro * scale;
        let sg = go * scale;
        let sb = bo * scale;
        const vib = 1.08 + isCrimsonRaw * 0.75 + isTikaRaw * 0.65;
        const sl = 0.299 * sr + 0.587 * sg + 0.114 * sb;
        sr = sl + (sr - sl) * vib;
        sg = sl + (sg - sl) * vib;
        sb = sl + (sb - sl) * vib;
        if (isCrimsonRaw > 0.05) {
          sr = clamp01(sr * 1.3 + 0.18);
          sg *= 0.56;
          sb *= 0.66;
        }
        const wallInk = 0.90 - rim * 0.05;
        fr = sr * subj + wallInk * bg;
        fg = sg * subj + (wallInk - 0.015) * bg;
        fb = sb * subj + (wallInk - 0.03) * bg;
      }

      const o = idx * 3;
      out[o] = clampByte(fr * 255);
      out[o + 1] = clampByte(fg * 255);
      out[o + 2] = clampByte(fb * 255);
    }
  }
  return out;
}

function seededShuffle(n: number, seed: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = n - 1; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}

function sampleRgbAt(buf: Uint8Array | Uint8ClampedArray, w: number, h: number, u: number, v: number): [number, number, number] {
  const x = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))));
  const y = Math.min(h - 1, Math.max(0, Math.round(v * (h - 1))));
  const o = (y * w + x) * 3;
  return [buf[o], buf[o + 1], buf[o + 2]];
}

export interface BuildGridOptions {
  portrait: LoadedPortrait;
  paletteId: PaletteId;
  scriptMode: ScriptMode;
  framing: FramingMode;
  cellH: number; // 5..14
  brightness: number; // 0.65..1.45
  contrast: number; // 0.7..1.45
  calibration: EyeCalibration;
  viewW: number;
  viewH: number;
  dpr?: number;
}

export function buildAsciiGrid(opts: BuildGridOptions): AsciiGrid {
  const { portrait, paletteId, scriptMode, framing, brightness, contrast, calibration, viewW, viewH } = opts;
  const palette = getPalette(paletteId);
  const imgAspect = portrait.naturalH / Math.max(1, portrait.naturalW);
  const crop = getCropRect(framing, portrait.isDefault, imgAspect);

  const cropPixelW = portrait.naturalW * (crop.u1 - crop.u0);
  const cropPixelH = portrait.naturalH * (crop.v1 - crop.v0);
  const cropAspect = cropPixelH / Math.max(1, cropPixelW);

  // Supersampled ultra-HD Retina internal buffer (up to 1880x1740) so native glyphs stay razor-sharp even at 4x zoom
  const renderScale = Math.min(Math.max(opts.dpr ?? 2.0, 1.9), 2.15);
  const maxW = Math.min(Math.max(540, Math.round(viewW * renderScale)), 1880);
  const maxH = Math.min(Math.max(540, Math.round(viewH * renderScale)), 1740);
  let targetW = maxW;
  let targetH = Math.round(targetW * cropAspect);
  if (targetH > maxH) {
    targetH = maxH;
    targetW = Math.round(targetH / cropAspect);
  }

  const cellH = Math.max(5, Math.min(14, Math.round(opts.cellH)));
  const cellW = Math.max(4, Math.round(cellH * (scriptMode === 'romanized' ? 0.68 : 0.78)));

  // Cap total cells at 52,000 (paired with incremental random-order stamping + staticPixels32 cache for locked 60 FPS)
  let cols = Math.max(24, Math.floor(targetW / cellW));
  let rows = Math.max(24, Math.floor(targetH / cellH));
  const maxCells = 52000;
  if (cols * rows > maxCells) {
    const f = Math.sqrt(maxCells / (cols * rows));
    cols = Math.max(24, Math.floor(cols * f));
    rows = Math.max(24, Math.floor(rows * f));
  }

  const bufW = cols * cellW;
  const bufH = rows * cellH;
  const count = cols * rows;

  const glyphs = getGlyphSet(cellW, cellH, scriptMode);
  const gradedRgb = buildGradedBuffer(portrait, paletteId, brightness, contrast, calibration);

  // Build cropped, subject-masked, edge-feathered canvas for subtle tonal depth backing behind glyphs
  const { sampleW, sampleH, bgMask, rawRgb } = portrait;
  const gx0 = Math.max(0, Math.floor(crop.u0 * (sampleW - 1)));
  const gy0 = Math.max(0, Math.floor(crop.v0 * (sampleH - 1)));
  const gx1 = Math.min(sampleW - 1, Math.ceil(crop.u1 * (sampleW - 1)));
  const gy1 = Math.min(sampleH - 1, Math.ceil(crop.v1 * (sampleH - 1)));
  const gcW = Math.max(1, gx1 - gx0 + 1);
  const gcH = Math.max(1, gy1 - gy0 + 1);
  const gradedCanvas = document.createElement('canvas');
  gradedCanvas.width = gcW;
  gradedCanvas.height = gcH;
  const realCanvas = document.createElement('canvas');
  realCanvas.width = gcW;
  realCanvas.height = gcH;
  const gctx = gradedCanvas.getContext('2d');
  const rctx = realCanvas.getContext('2d');
  const canvasLeftFeather = portrait.isDefault ? 0.02 : 0.07;
  if (gctx || rctx) {
    const gImg = gctx ? gctx.createImageData(gcW, gcH) : null;
    const rImg = rctx ? rctx.createImageData(gcW, gcH) : null;
    const gd = gImg?.data;
    const rd = rImg?.data;
    const invW = gcW > 1 ? 1 / (gcW - 1) : 0;
    const invH = gcH > 1 ? 1 / (gcH - 1) : 0;
    for (let y = 0; y < gcH; y++) {
      const ny = y * invH;
      const fv = smoothstep(0.0, 0.08, ny) * smoothstep(0.0, 0.11, 1 - ny);
      const fvReal = smoothstep(0.0, 0.03, ny) * smoothstep(0.0, 0.04, 1 - ny);
      const sy = gy0 + y;
      for (let x = 0; x < gcW; x++) {
        const nx = x * invW;
        const fh = smoothstep(0.0, canvasLeftFeather, nx) * smoothstep(0.0, 0.07, 1 - nx);
        const fhReal = smoothstep(0.0, canvasLeftFeather, nx) * smoothstep(0.0, 0.035, 1 - nx);
        const sIdx = sy * sampleW + (gx0 + x);
        const subjA = 1 - bgMask[sIdx];
        const di = (y * gcW + x) * 4;
        if (gd) {
          gd[di] = gradedRgb[sIdx * 3];
          gd[di + 1] = gradedRgb[sIdx * 3 + 1];
          gd[di + 2] = gradedRgb[sIdx * 3 + 2];
          gd[di + 3] = clampByte(fv * fh * subjA * 255);
        }
        if (rd) {
          rd[di] = rawRgb[sIdx * 3];
          rd[di + 1] = rawRgb[sIdx * 3 + 1];
          rd[di + 2] = rawRgb[sIdx * 3 + 2];
          rd[di + 3] = clampByte(fvReal * fhReal * smoothstep(0.04, 0.9, subjA) * 255);
        }
      }
    }
    if (gctx && gImg) gctx.putImageData(gImg, 0, 0);
    if (rctx && rImg) rctx.putImageData(rImg, 0, 0);
  }

  const cropSpanU = crop.u1 - crop.u0;
  const cropSpanV = crop.v1 - crop.v0;

  // Precompute full per-pixel bilinear-interpolated packed RGB matching (bufW x bufH) once on build
  // Every single pixel inside every native letter stroke carries the exact photographic color (zero blocky seams!)
  const gradedBufRgb = new Uint32Array(bufW * bufH);
  const maxSX = sampleW - 1;
  const maxSY = sampleH - 1;
  const xMap0 = new Int32Array(bufW);
  const xMap1 = new Int32Array(bufW);
  const xFrac = new Float32Array(bufW);
  for (let x = 0; x < bufW; x++) {
    const fx = (crop.u0 + ((x + 0.5) / bufW) * cropSpanU) * maxSX;
    const x0 = fx < 0 ? 0 : fx >= maxSX ? maxSX : fx | 0;
    const x1 = x0 < maxSX ? x0 + 1 : maxSX;
    xMap0[x] = x0;
    xMap1[x] = x1;
    xFrac[x] = fx < 0 ? 0 : fx >= maxSX ? 0 : fx - x0;
  }
  for (let y = 0; y < bufH; y++) {
    const fy = (crop.v0 + ((y + 0.5) / bufH) * cropSpanV) * maxSY;
    const y0 = fy < 0 ? 0 : fy >= maxSY ? maxSY : fy | 0;
    const y1 = y0 < maxSY ? y0 + 1 : maxSY;
    const wy1 = fy < 0 ? 0 : fy >= maxSY ? 0 : fy - y0;
    const wy0 = 1 - wy1;
    const row0 = y0 * sampleW;
    const row1 = y1 * sampleW;
    const dstRow = y * bufW;
    for (let x = 0; x < bufW; x++) {
      const wx1 = xFrac[x];
      const wx0 = 1 - wx1;
      const w00 = wy0 * wx0;
      const w01 = wy0 * wx1;
      const w10 = wy1 * wx0;
      const w11 = wy1 * wx1;
      const i00 = (row0 + xMap0[x]) * 3;
      const i01 = (row0 + xMap1[x]) * 3;
      const i10 = (row1 + xMap0[x]) * 3;
      const i11 = (row1 + xMap1[x]) * 3;
      const r = (gradedRgb[i00] * w00 + gradedRgb[i01] * w01 + gradedRgb[i10] * w10 + gradedRgb[i11] * w11 + 0.5) | 0;
      const g = (gradedRgb[i00 + 1] * w00 + gradedRgb[i01 + 1] * w01 + gradedRgb[i10 + 1] * w10 + gradedRgb[i11 + 1] * w11 + 0.5) | 0;
      const b = (gradedRgb[i00 + 2] * w00 + gradedRgb[i01 + 2] * w01 + gradedRgb[i10 + 2] * w10 + gradedRgb[i11 + 2] * w11 + 0.5) | 0;
      gradedBufRgb[dstRow + x] = (b << 16) | (g << 8) | r;
    }
  }

  const spriteId = new Uint16Array(count);
  const langId = new Uint8Array(count);
  const baseX = new Int16Array(count);
  const baseY = new Int16Array(count);
  const uArr = new Float32Array(count);
  const vArr = new Float32Array(count);
  const baseLum = new Uint8Array(count);
  const isBg = new Uint8Array(count);
  const feather = new Float32Array(count);
  const seqDelay = new Float32Array(count);
  const twinklePhase = new Float32Array(count);

  // Build deterministic repeating stream covering all 117 languages evenly across every row
  let cycleSeed = 1172026;
  let order = seededShuffle(SORRYS.length, cycleSeed);
  let orderPos = 0;
  const nextLang = () => {
    if (orderPos >= order.length) {
      cycleSeed += 7919;
      order = seededShuffle(SORRYS.length, cycleSeed);
      orderPos = 0;
    }
    return order[orderPos++];
  };

  // Pre-build a long cyclic token stream of (spriteId, langIndex, phraseId) so intact phrases float in together
  const streamLen = count + cols * 2;
  const streamSprite = new Uint16Array(streamLen);
  const streamLang = new Uint8Array(streamLen);
  const streamPhrase = new Int32Array(streamLen);
  const spaceId = glyphs.charToSprite.get(' ') ?? 0;
  const dotId = glyphs.charToSprite.get('·') ?? 0;

  let sp = 0;
  let phraseCounter = 0;
  while (sp < streamLen) {
    const li = nextLang();
    const pid = phraseCounter++;
    if (scriptMode === 'romanized') {
      const text = SORRYS[li].romanized.toUpperCase();
      for (let k = 0; k < text.length && sp < streamLen; k++) {
        streamSprite[sp] = glyphs.charToSprite.get(text[k]) ?? spaceId;
        streamLang[sp] = li;
        streamPhrase[sp] = pid;
        sp++;
      }
      // Single crisp '·' separator eliminates dark potholes across facial features
      if (sp < streamLen) {
        streamSprite[sp] = dotId;
        streamLang[sp] = li;
        streamPhrase[sp] = pid;
        sp++;
      }
    } else {
      const slices = glyphs.nativeSlices[li];
      for (let k = 0; k < slices.length && sp < streamLen; k++) {
        streamSprite[sp] = slices[k];
        streamLang[sp] = li;
        streamPhrase[sp] = pid;
        sp++;
      }
    }
  }

  let rng = 987654321;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  interface PhraseRun {
    start: number;
    len: number;
  }
  const visibleRuns: PhraseRun[] = [];
  const dimWallRuns: PhraseRun[] = [];
  const isLight = palette.isLight;
  const halfCW = cellW >> 1;
  const halfCH = cellH >> 1;

  const leftFeatherSpan = portrait.isDefault ? 0.024 : 0.065;

  for (let r = 0; r < rows; r++) {
    const ny = (r + 0.5) / rows;
    const v = crop.v0 + cropSpanV * ny;
    const syMid = Math.min(sampleH - 1, Math.max(0, Math.round(v * (sampleH - 1))));
    const rowOffset = r * cols;
    const by = r * cellH;
    const sampleBufRow = (by + halfCH) * bufW;

    // Smooth vertical edge feather so portrait floats seamlessly on pure black/paper
    const fvTop = smoothstep(0.0, 0.075, ny);
    const fvBot = smoothstep(0.0, 0.105, 1 - ny);

    let runPhrase = -1;
    let runStartIdx = rowOffset;
    let runVisible = false;

    const flushRun = (endIdx: number) => {
      const len = endIdx - runStartIdx;
      if (len <= 0) return;
      if (runVisible || isLight) visibleRuns.push({ start: runStartIdx, len });
      else dimWallRuns.push({ start: runStartIdx, len });
    };

    for (let c = 0; c < cols; c++) {
      const i = rowOffset + c;
      const nx = (c + 0.5) / cols;
      const u = crop.u0 + cropSpanU * nx;
      const sxMid = Math.min(sampleW - 1, Math.max(0, Math.round(u * (sampleW - 1))));
      const sMid = syMid * sampleW + sxMid;
      const bx = c * cellW;

      const fhL = smoothstep(0.0, leftFeatherSpan, nx);
      const fhR = smoothstep(0.0, 0.065, 1 - nx);

      const packed = gradedBufRgb[sampleBufRow + bx + halfCW];
      const pr = packed & 255;
      const pg = (packed >> 8) & 255;
      const pb = (packed >> 16) & 255;
      const lum = (pr * 77 + pg * 150 + pb * 29) >> 8;
      const bgFlag = bgMask[sMid] > 0.65 ? 1 : 0;

      const pid = streamPhrase[i];
      if (pid !== runPhrase) {
        if (runPhrase !== -1) flushRun(i);
        runPhrase = pid;
        runStartIdx = i;
        runVisible = false;
      }
      if (bgFlag === 0 || lum >= 14) runVisible = true;

      spriteId[i] = streamSprite[i];
      langId[i] = streamLang[i];
      baseX[i] = bx;
      baseY[i] = by;
      uArr[i] = u;
      vArr[i] = v;
      baseLum[i] = lum;
      isBg[i] = bgFlag;
      feather[i] = fvTop * fvBot * fhL * fhR;
      twinklePhase[i] = rand() * Math.PI * 2;
    }
    flushRun(rowOffset + cols);
  }

  // Prepare intact phrase runs for a fresh randomized float-in reveal (re-randomized on every load & replay)
  const sweepSpan = 4.10; // seconds from first phrase launch to final phrase launch
  const seqDur = 1.55; // seconds smooth float-in duration per phrase
  const visibleRunCount = visibleRuns.length;
  const runCount = visibleRunCount + dimWallRuns.length;
  const runStart = new Int32Array(runCount);
  const runLen = new Uint16Array(runCount);
  const runDelay = new Float32Array(runCount);
  const runOffsetX = new Float32Array(runCount);
  const runOffsetY = new Float32Array(runCount);
  const runIsDimWall = new Uint8Array(runCount);

  let seqVisibleCount = 0;
  for (let k = 0; k < visibleRunCount; k++) {
    const run = visibleRuns[k];
    runStart[k] = run.start;
    runLen[k] = run.len;
    runIsDimWall[k] = 0;
    seqVisibleCount += run.len;
  }
  for (let k = 0; k < dimWallRuns.length; k++) {
    const run = dimWallRuns[k];
    const ri = visibleRunCount + k;
    runStart[ri] = run.start;
    runLen[ri] = run.len;
    runDelay[ri] = sweepSpan;
    runIsDimWall[ri] = 1;
    for (let j = 0; j < run.len; j++) {
      seqDelay[run.start + j] = sweepSpan;
    }
  }
  const seqTotalDur = sweepSpan + seqDur;

  // Sample realistic upper-eyelid skin tones slightly above each eye for natural blinks
  const eyelidLeftRgb = sampleRgbAt(
    gradedRgb,
    sampleW,
    sampleH,
    calibration.leftEye.cx,
    Math.max(0.02, calibration.leftEye.cy - calibration.leftEye.ry * 1.85)
  );
  const eyelidRightRgb = sampleRgbAt(
    gradedRgb,
    sampleW,
    sampleH,
    calibration.rightEye.cx,
    Math.max(0.02, calibration.rightEye.cy - calibration.rightEye.ry * 1.85)
  );
  const realEyelidLeftRgb = sampleRgbAt(
    rawRgb,
    sampleW,
    sampleH,
    calibration.leftEye.cx,
    Math.max(0.02, calibration.leftEye.cy - calibration.leftEye.ry * 1.85)
  );
  const realEyelidRightRgb = sampleRgbAt(
    rawRgb,
    sampleW,
    sampleH,
    calibration.rightEye.cx,
    Math.max(0.02, calibration.rightEye.cy - calibration.rightEye.ry * 1.85)
  );

  const grid: AsciiGrid = {
    cols,
    rows,
    cellW,
    cellH,
    bufW,
    bufH,
    crop,
    palette,
    scriptMode,
    count,
    glyphs,
    spriteId,
    langId,
    baseX,
    baseY,
    u: uArr,
    v: vArr,
    gradedBufRgb,
    baseLum,
    isBg,
    feather,
    seqDelay,
    runCount,
    visibleRunCount,
    runStart,
    runLen,
    runDelay,
    runOffsetX,
    runOffsetY,
    runIsDimWall,
    sweepSpan,
    seqVisibleCount,
    seqDur,
    seqTotalDur,
    twinklePhase,
    gradedRgb,
    gradedW: sampleW,
    gradedH: sampleH,
    gradedCanvas,
    realCanvas,
    eyelidLeftRgb,
    eyelidRightRgb,
    realEyelidLeftRgb,
    realEyelidRightRgb,
  };
  randomizeReveal(grid);
  return grid;
}

// Re-randomize launch order and soft floating drift offsets (fresh on every load and replay, no circular swirl)
export function randomizeReveal(grid: AsciiGrid, seed?: number): void {
  const {
    bufW,
    bufH,
    visibleRunCount,
    runStart,
    runLen,
    runDelay,
    runOffsetX,
    runOffsetY,
    sweepSpan,
    seqDelay,
  } = grid;
  if (visibleRunCount <= 0) return;

  let s =
    seed !== undefined
      ? seed >>> 0
      : ((Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ (visibleRunCount * 2654435761)) >>> 0);
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Fisher-Yates shuffle of visible runs so launch order is completely fresh each time
  for (let i = visibleRunCount - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    if (i === j) continue;
    const ts = runStart[i]; runStart[i] = runStart[j]; runStart[j] = ts;
    const tl = runLen[i]; runLen[i] = runLen[j]; runLen[j] = tl;
  }

  const spread = Math.min(bufW, bufH);
  const visDenom = Math.max(1, visibleRunCount - 1);
  let prevDelay = 0;

  for (let k = 0; k < visibleRunCount; k++) {
    const baseD = (k / visDenom) * sweepSpan;
    const jitter = (nextRand() - 0.5) * (sweepSpan / visDenom) * 1.6;
    const d = Math.min(sweepSpan, Math.max(prevDelay, baseD + jitter));
    prevDelay = d;
    runDelay[k] = d;

    // Gentle randomized offset around each phrase's own resting spot (no ring, no vortex)
    const ang = nextRand() * Math.PI * 2;
    const dist = spread * (0.07 + nextRand() * 0.22);
    runOffsetX[k] = Math.cos(ang) * dist;
    runOffsetY[k] = Math.sin(ang) * dist + spread * 0.025;

    const st = runStart[k];
    const ln = runLen[k];
    for (let j = 0; j < ln; j++) {
      seqDelay[st + j] = d;
    }
  }
}

export function exportCanvasPng(sourceCanvas: HTMLCanvasElement, palette: PaletteMeta): void {
  const out = document.createElement('canvas');
  const pad = 48;
  const footer = 84;
  out.width = sourceCanvas.width + pad * 2;
  out.height = sourceCanvas.height + pad + footer;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = palette.bgHex;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(sourceCanvas, pad, pad);

  ctx.fillStyle = palette.isLight ? '#171513' : '#F3EFEA';
  ctx.font = 'italic 500 28px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('One Hundred Seventeen', pad, pad + sourceCanvas.height + 52);

  ctx.fillStyle = palette.isLight ? '#665E58' : '#8E8883';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText("I'm sorry · 117 languages", out.width - pad, pad + sourceCanvas.height + 50);

  out.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `one-hundred-seventeen-ascii-${palette.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}
