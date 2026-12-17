import { SORRYS } from '../data/languages';

interface ScriptFamily {
  family: string;
  sample: string;
  test: (code: number) => boolean;
  langs?: readonly number[];
}

// Covers every non-Latin script (plus Greek & Cyrillic) appearing across the 117 phrases.
// Each font is only requested if the user's device lacks a native glyph for that script,
// and only for the exact unique characters used in the app (~1-4 KB per subset via Google Fonts CSS2).
const SCRIPT_FAMILIES: readonly ScriptFamily[] = [
  { family: 'Noto Sans', sample: 'Π', test: (c) => (c >= 0x0370 && c <= 0x03ff) || (c >= 0x0400 && c <= 0x052f) || (c >= 0x1e00 && c <= 0x1eff) },
  { family: 'Noto Sans Armenian', sample: 'Կ', test: (c) => c >= 0x0530 && c <= 0x058f },
  { family: 'Noto Sans Hebrew', sample: 'א', test: (c) => c >= 0x0590 && c <= 0x05ff },
  { family: 'Noto Sans Arabic', sample: 'م', test: (c) => (c >= 0x0600 && c <= 0x06ff) || (c >= 0x0750 && c <= 0x077f) || (c >= 0x08a0 && c <= 0x08ff) },
  { family: 'Noto Sans Devanagari', sample: 'म', test: (c) => c >= 0x0900 && c <= 0x097f },
  { family: 'Noto Sans Bengali', sample: 'আ', test: (c) => c >= 0x0980 && c <= 0x09ff },
  { family: 'Noto Sans Gurmukhi', sample: 'ਮ', test: (c) => c >= 0x0a00 && c <= 0x0a7f },
  { family: 'Noto Sans Gujarati', sample: 'મ', test: (c) => c >= 0x0a80 && c <= 0x0aff },
  { family: 'Noto Sans Oriya', sample: 'ମ', test: (c) => c >= 0x0b00 && c <= 0x0b7f },
  { family: 'Noto Sans Tamil', sample: 'ம', test: (c) => c >= 0x0b80 && c <= 0x0bff },
  { family: 'Noto Sans Telugu', sample: 'న', test: (c) => c >= 0x0c00 && c <= 0x0c7f },
  { family: 'Noto Sans Kannada', sample: 'ನ', test: (c) => c >= 0x0c80 && c <= 0x0cff },
  { family: 'Noto Sans Malayalam', sample: 'എ', test: (c) => c >= 0x0d00 && c <= 0x0d7f },
  { family: 'Noto Sans Sinhala', sample: 'ම', test: (c) => c >= 0x0d80 && c <= 0x0dff },
  { family: 'Noto Sans Thai', sample: 'ข', test: (c) => c >= 0x0e00 && c <= 0x0e7f },
  { family: 'Noto Sans Lao', sample: 'ຂ', test: (c) => c >= 0x0e80 && c <= 0x0eff },
  { family: 'Noto Serif Tibetan', sample: 'ད', test: (c) => c >= 0x0f00 && c <= 0x0fff },
  { family: 'Noto Sans Myanmar', sample: 'တ', test: (c) => c >= 0x1000 && c <= 0x109f },
  { family: 'Noto Sans Georgian', sample: 'მ', test: (c) => c >= 0x10a0 && c <= 0x10ff },
  { family: 'Noto Sans Ethiopic', sample: 'ይ', test: (c) => c >= 0x1200 && c <= 0x137f },
  { family: 'Noto Sans Khmer', sample: 'ស', test: (c) => c >= 0x1780 && c <= 0x17ff },
  { family: 'Noto Sans JP', sample: 'ご', test: (c) => c >= 0x3040 && c <= 0x30ff, langs: [71] },
  { family: 'Noto Sans KR', sample: '미', test: (c) => c >= 0xac00 && c <= 0xd7af, langs: [72] },
  { family: 'Noto Sans SC', sample: '对', test: (c) => c >= 0x4e00 && c <= 0x9fff, langs: [73] },
  { family: 'Noto Sans TC', sample: '對', test: (c) => c >= 0x4e00 && c <= 0x9fff, langs: [74] },
];

export const NATIVE_FONT_STACK = [
  ...SCRIPT_FAMILIES.map((s) => `"${s.family}"`),
  'system-ui',
  '-apple-system',
  '"Segoe UI"',
  '"Nirmala UI"',
  '"Apple SD Gothic Neo"',
  '"Hiragino Sans"',
  '"PingFang SC"',
  'sans-serif',
].join(', ');

const injectedFamilies = new Set<string>();

function detectMissingFamilies(): ScriptFamily[] {
  if (typeof document === 'undefined') return [];
  const cell = 20;
  const total = 4 + SCRIPT_FAMILIES.length;
  const c = document.createElement('canvas');
  c.width = total * cell;
  c.height = cell;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  ctx.font = `700 14px ${NATIVE_FONT_STACK}`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  ctx.fillText('\uFFFF', cell * 0.5, cell * 0.52);
  ctx.fillText('\u25A1', cell * 1.5, cell * 0.52);
  ctx.fillText('\uFFFD', cell * 2.5, cell * 0.52);
  ctx.fillText('\u0378', cell * 3.5, cell * 0.52);

  for (let i = 0; i < SCRIPT_FAMILIES.length; i++) {
    ctx.fillText(SCRIPT_FAMILIES[i].sample, (4 + i + 0.5) * cell, cell * 0.52);
  }

  const data = ctx.getImageData(0, 0, c.width, cell).data;
  const fp = (slot: number) => {
    const x0 = slot * cell;
    let sum = 0;
    let hash = 0;
    for (let y = 0; y < cell; y++) {
      let o = (y * c.width + x0) * 4 + 3;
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

  const refs = [fp(0), fp(1), fp(2), fp(3)];
  const missing: ScriptFamily[] = [];
  for (let i = 0; i < SCRIPT_FAMILIES.length; i++) {
    const fam = SCRIPT_FAMILIES[i];
    if (injectedFamilies.has(fam.family)) continue;
    const v = fp(4 + i);
    const isTofu =
      v.sum === 0 || refs.some((r) => r.sum === v.sum && r.hash === v.hash);
    if (isTofu) missing.push(fam);
  }
  return missing;
}

function collectSubsetText(spec: ScriptFamily): string {
  const chars = new Set<string>([' ']);
  for (const entry of SORRYS) {
    if (spec.langs) {
      if (!spec.langs.includes(entry.id)) continue;
      for (const ch of entry.text) chars.add(ch);
      for (const ch of entry.nativeName) chars.add(ch);
      continue;
    }
    for (const ch of entry.text) {
      const cp = ch.codePointAt(0);
      if (cp !== undefined && spec.test(cp)) chars.add(ch);
    }
    for (const ch of entry.nativeName) {
      const cp = ch.codePointAt(0);
      if (cp !== undefined && spec.test(cp)) chars.add(ch);
    }
  }
  chars.add(spec.sample);
  return Array.from(chars).join('');
}

// Non-blocking background loader: only fetches tiny exact-character subsets for scripts missing
// on the visitor's OS, then invokes onUpdated once they finish loading so the canvas re-rasterizes cleanly.
export function ensureNativeScriptFonts(onUpdated: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  let cancelled = false;
  const missing = detectMissingFamilies();
  if (missing.length === 0) return () => {};

  const loaders: Promise<unknown>[] = [];
  for (const spec of missing) {
    const text = collectSubsetText(spec);
    if (!text.trim()) continue;
    injectedFamilies.add(spec.family);
    const famParam = spec.family.replace(/ /g, '+');
    const url = `https://fonts.googleapis.com/css2?family=${famParam}:wght@700&text=${encodeURIComponent(text)}&display=swap`;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    const p = new Promise<void>((resolve) => {
      link.onload = () => {
        if (document.fonts && typeof document.fonts.load === 'function') {
          document.fonts
            .load(`700 12px "${spec.family}"`, spec.sample)
            .catch(() => {})
            .finally(() => resolve());
        } else {
          resolve();
        }
      };
      link.onerror = () => resolve();
    });
    document.head.appendChild(link);
    loaders.push(p);
  }

  if (loaders.length === 0) return () => {};

  let fired = false;
  const notify = () => {
    if (cancelled || fired) return;
    fired = true;
    onUpdated();
  };

  const earlyTimer = window.setTimeout(() => {
    if (!cancelled && !fired) onUpdated();
  }, 550);
  const hardTimer = window.setTimeout(notify, 5000);

  Promise.allSettled(loaders).then(() => {
    window.clearTimeout(earlyTimer);
    window.clearTimeout(hardTimer);
    if (!cancelled) onUpdated();
  });

  return () => {
    cancelled = true;
    window.clearTimeout(earlyTimer);
    window.clearTimeout(hardTimer);
  };
}
