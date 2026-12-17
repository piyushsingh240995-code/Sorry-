import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  type AsciiGrid,
  type EyeCalibration,
  randomizeReveal,
} from '../lib/asciiEngine';
import {
  POST_ASSEMBLE_BREATH,
  TOUR_BEATS,
  TOUR_TOTAL_DURATION,
  type TourBeat,
  getIntroTotalDuration,
} from '../lib/tourBeats';

export interface AsciiStageHandle {
  replay: () => void;
  skipIntro: () => void;
  blinkNow: () => void;
  resetZoom: () => void;
  focusLang: (langIndex: number, cycle?: boolean) => void;
  clearFocus: () => void;
}

interface AsciiStageProps {
  grid: AsciiGrid | null;
  loading: boolean;
  error: string | null;
  calibration: EyeCalibration;
  depthBacking: number;
  highlightedLang: number | null;
  onIntroDone: (done: boolean) => void;
  onZoomChange?: (zoom: number) => void;
  onHoverLang: (langIndex: number | null) => void;
  onSelectLang: (langIndex: number | null) => void;
  onViewportResize: (w: number, h: number) => void;
}

interface Ripple {
  x: number;
  y: number;
  startTime: number;
  maxR: number;
}

interface FocusedRun {
  x: number; // buffer px
  y: number;
  w: number;
  h: number;
  langIndex: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function scaleRGB(rgb: number, mul: number): number {
  let r = ((rgb & 255) * mul) | 0;
  let g = (((rgb >> 8) & 255) * mul) | 0;
  let b = (((rgb >> 16) & 255) * mul) | 0;
  if (r > 255) r = 255;
  if (g > 255) g = 255;
  if (b > 255) b = 255;
  return (b << 16) | (g << 8) | r;
}

function mixRGB(rgb: number, tr: number, tg: number, tb: number, t: number): number {
  const r = rgb & 255;
  const g = (rgb >> 8) & 255;
  const b = (rgb >> 16) & 255;
  const nr = (r + (tr - r) * t) | 0;
  const ng = (g + (tg - g) * t) | 0;
  const nb = (b + (tb - b) * t) | 0;
  return (nb << 16) | (ng << 8) | nr;
}

export const AsciiStage = forwardRef<AsciiStageHandle, AsciiStageProps>(function AsciiStage(
  {
    grid,
    loading,
    error,
    calibration,
    depthBacking,
    highlightedLang,
    onIntroDone,
    onZoomChange,
    onHoverLang,
    onSelectLang,
    onViewportResize,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bufCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const revealCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgDataRef = useRef<ImageData | null>(null);
  const pixels32Ref = useRef<Uint32Array | null>(null);
  const staticPixels32Ref = useRef<Uint32Array | null>(null);
  const staticDirtyRef = useRef<boolean>(true);
  const eyeCellsRef = useRef<Int32Array>(new Int32Array(0));
  const shimmerCellsRef = useRef<Int32Array>(new Int32Array(0));

  // Direct DOM refs for the cinematic intro progress bar (zero React re-renders)
  const progressOuterRef = useRef<HTMLDivElement | null>(null);
  const progressWrapRef = useRef<HTMLDivElement | null>(null);
  const progressTrackRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const progressGlowRef = useRef<HTMLDivElement | null>(null);
  const progressTipRef = useRef<HTMLDivElement | null>(null);
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const scrubbingRef = useRef<boolean>(false);

  // Direct DOM refs for poetic close-up captions (zero React re-renders)
  const captionWrapRef = useRef<HTMLDivElement | null>(null);
  const captionLabelRef = useRef<HTMLParagraphElement | null>(null);
  const captionRuleRef = useRef<HTMLDivElement | null>(null);
  const captionLineRef = useRef<HTMLParagraphElement | null>(null);

  const focusedRunRef = useRef<FocusedRun | null>(null);
  const focusCycleRef = useRef<{ lang: number; idx: number }>({ lang: -1, idx: 0 });
  const triggeredBlinksRef = useRef<Set<string>>(new Set());

  const propsRef = useRef({
    grid,
    calibration,
    depthBacking,
    highlightedLang,
    onIntroDone,
    onZoomChange,
    onHoverLang,
    onSelectLang,
  });
  propsRef.current = {
    grid,
    calibration,
    depthBacking,
    highlightedLang,
    onIntroDone,
    onZoomChange,
    onHoverLang,
    onSelectLang,
  };

  const reducedMotionRef = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const physRef = useRef({
    count: 0,
    dx: new Float32Array(0),
    dy: new Float32Array(0),
    vx: new Float32Array(0),
    vy: new Float32Array(0),
    active: new Uint8Array(0),
    anyActive: false,
    revealStart: -1,
    hasRevealedOnce: false,
    landedRunCursor: 0,
    landedVisibleCells: 0,
    lastProgress: -1,
    lastCaptionId: '',
    lastCaptionAlpha: -1,
    introDoneReported: false,
    isInteractive: false,
    vignetteAlpha: 0,
    nextBlinkAt: 0,
    blinkStart: -1,
    doubleBlinkPending: false,
    gazeX: 0,
    gazeY: 0,
    lastPointerMove: 0,
  });

  const layoutRef = useRef({
    cssW: 1,
    cssH: 1,
    dpr: 1,
    baseDrawX: 0,
    baseDrawY: 0,
    baseDrawW: 1,
    baseDrawH: 1,
    drawX: 0,
    drawY: 0,
    drawW: 1,
    drawH: 1,
  });

  const camRef = useRef({
    zoom: 1,
    targetZoom: 1,
    panX: 0,
    panY: 0,
    targetPanX: 0,
    targetPanY: 0,
    cinematicEase: false,
    spaceDown: false,
    panning: false,
    panStartX: 0,
    panStartY: 0,
    panOriginX: 0,
    panOriginY: 0,
    lastReportedZoom: 1,
  });

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef({
    active: false,
    dist: 0,
    midX: 0,
    midY: 0,
    startZoom: 1,
    startPanX: 0,
    startPanY: 0,
  });

  const clampPan = (px: number, py: number, z: number, generous = false) => {
    const lay = layoutRef.current;
    if (z <= 1.005) return { x: 0, y: 0 };
    if (generous) {
      // Allow centering even edge features (hibiscus or searched phrases near the border)
      const maxX = lay.baseDrawW * z * 0.56;
      const maxY = lay.baseDrawH * z * 0.56;
      return { x: clamp(px, -maxX, maxX), y: clamp(py, -maxY, maxY) };
    }
    const maxX = Math.max(lay.baseDrawW * z * 0.36, (lay.baseDrawW * z - lay.cssW * 0.28) * 0.5);
    const maxY = Math.max(lay.baseDrawH * z * 0.36, (lay.baseDrawH * z - lay.cssH * 0.28) * 0.5);
    return { x: clamp(px, -maxX, maxX), y: clamp(py, -maxY, maxY) };
  };

  const panForNormalizedPoint = (nx: number, ny: number, z: number, anchorX = 0.5, anchorY = 0.46) => {
    const lay = layoutRef.current;
    const cx0 = lay.baseDrawX + lay.baseDrawW * 0.5;
    const cy0 = lay.baseDrawY + lay.baseDrawH * 0.5;
    const targetSX = lay.cssW * anchorX;
    const targetSY = lay.cssH * anchorY;
    return {
      x: targetSX - cx0 - (nx - 0.5) * lay.baseDrawW * z,
      y: targetSY - cy0 - (ny - 0.5) * lay.baseDrawH * z,
    };
  };

  const zoomAround = (cssX: number, cssY: number, rawNextZoom: number) => {
    const cam = camRef.current;
    const lay = layoutRef.current;
    cam.cinematicEase = false;
    const nextZ = clamp(rawNextZoom, 1, 4.5);
    if (nextZ <= 1.005) {
      cam.targetZoom = 1;
      cam.targetPanX = 0;
      cam.targetPanY = 0;
      return;
    }
    const cx0 = lay.baseDrawX + lay.baseDrawW * 0.5;
    const cy0 = lay.baseDrawY + lay.baseDrawH * 0.5;
    const ratio = nextZ / Math.max(1, cam.targetZoom);
    const rawPanX = cssX - cx0 - (cssX - (cx0 + cam.targetPanX)) * ratio;
    const rawPanY = cssY - cy0 - (cssY - (cy0 + cam.targetPanY)) * ratio;
    const clamped = clampPan(rawPanX, rawPanY, nextZ);
    cam.targetZoom = nextZ;
    cam.targetPanX = clamped.x;
    cam.targetPanY = clamped.y;
  };

  const inputRef = useRef({
    inside: false,
    down: false,
    cssX: 0,
    cssY: 0,
    bufX: -9999,
    bufY: -9999,
    downCssX: 0,
    downCssY: 0,
    moved: 0,
    hoveredLang: null as number | null,
    ripples: [] as Ripple[],
  });

  const startIntroAt = (elapsedSec: number) => {
    const curGrid = propsRef.current.grid;
    const phys = physRef.current;
    const cam = camRef.current;
    const totalIntro = getIntroTotalDuration(curGrid?.seqTotalDur ?? 5.65);
    const now = performance.now();
    phys.revealStart = now - elapsedSec * 1000;
    phys.landedRunCursor = 0;
    phys.landedVisibleCells = 0;
    phys.lastProgress = -1;
    phys.lastCaptionId = '';
    phys.lastCaptionAlpha = -1;
    staticDirtyRef.current = true;
    triggeredBlinksRef.current.clear();

    const done = elapsedSec >= totalIntro;
    phys.isInteractive = done;
    if (phys.introDoneReported !== done) {
      phys.introDoneReported = done;
      propsRef.current.onIntroDone(done);
    }
    if (done || elapsedSec < (curGrid?.seqTotalDur ?? 5.65)) {
      cam.targetZoom = 1;
      cam.targetPanX = 0;
      cam.targetPanY = 0;
      cam.cinematicEase = true;
    }
    if (done) {
      phys.nextBlinkAt = now + 1800 + Math.random() * 1800;
    } else {
      focusedRunRef.current = null;
      phys.blinkStart = -1;
    }
  };

  useImperativeHandle(ref, () => ({
    replay() {
      const phys = physRef.current;
      phys.dx.fill(0);
      phys.dy.fill(0);
      phys.vx.fill(0);
      phys.vy.fill(0);
      phys.active.fill(0);
      phys.anyActive = false;
      inputRef.current.ripples = [];
      focusedRunRef.current = null;
      focusCycleRef.current = { lang: -1, idx: 0 };
      const curGrid = propsRef.current.grid;
      if (curGrid) randomizeReveal(curGrid);
      const cam = camRef.current;
      cam.zoom = 1;
      cam.panX = 0;
      cam.panY = 0;
      startIntroAt(0);
    },
    skipIntro() {
      const curGrid = propsRef.current.grid;
      const totalIntro = getIntroTotalDuration(curGrid?.seqTotalDur ?? 5.65);
      startIntroAt(totalIntro + 1);
    },
    blinkNow() {
      const phys = physRef.current;
      phys.blinkStart = performance.now();
      phys.doubleBlinkPending = false;
      phys.nextBlinkAt = phys.blinkStart + 3200 + Math.random() * 2200;
    },
    resetZoom() {
      const cam = camRef.current;
      cam.cinematicEase = true;
      cam.targetZoom = 1;
      cam.targetPanX = 0;
      cam.targetPanY = 0;
      focusedRunRef.current = null;
      if (reducedMotionRef.current) {
        cam.zoom = 1;
        cam.panX = 0;
        cam.panY = 0;
      }
      if (cam.lastReportedZoom !== 1) {
        cam.lastReportedZoom = 1;
        propsRef.current.onZoomChange?.(1);
      }
    },
    focusLang(langIndex: number, cycle = false) {
      const curGrid = propsRef.current.grid;
      if (!curGrid) return;
      const { runCount, runIsDimWall, runStart, runLen, langId, baseX, baseY, baseLum, isBg, feather, cellW, cellH, bufW, bufH } = curGrid;

      interface Candidate {
        r: number;
        score: number;
        len: number;
      }
      const candidates: Candidate[] = [];
      let maxLen = 1;
      for (let r = 0; r < runCount; r++) {
        if (runIsDimWall[r] === 1) continue;
        const start = runStart[r];
        if (langId[start] !== langIndex) continue;
        const len = runLen[r];
        if (len > maxLen) maxLen = len;
        candidates.push({ r, score: 0, len });
      }
      if (candidates.length === 0) return;

      const minGoodLen = maxLen >= 4 ? Math.max(3, Math.floor(maxLen * 0.6)) : 1;
      const filtered = candidates.filter((c) => c.len >= minGoodLen);
      const pool = filtered.length > 0 ? filtered : candidates;

      for (const c of pool) {
        const start = runStart[c.r];
        const len = c.len;
        let sumLum = 0;
        let sumSubj = 0;
        let sumFeather = 0;
        for (let j = 0; j < len; j++) {
          const i = start + j;
          sumLum += baseLum[i];
          if (isBg[i] === 0) sumSubj++;
          sumFeather += feather[i];
        }
        const avgLum = sumLum / len;
        const subjRatio = sumSubj / len;
        const avgFeather = sumFeather / len;
        const mx = (baseX[start] + len * cellW * 0.5) / bufW;
        const my = (baseY[start] + cellH * 0.5) / bufH;
        const distCenter = Math.hypot(mx - 0.5, my - 0.48);
        c.score =
          (len / maxLen) * 3.2 +
          subjRatio * 3.5 +
          avgFeather * 1.8 +
          Math.min(1.6, avgLum / 110) -
          distCenter * 2.8;
      }
      pool.sort((a, b) => b.score - a.score);
      const top = pool.slice(0, Math.min(6, pool.length));

      let pickIdx = 0;
      if (cycle && focusCycleRef.current.lang === langIndex) {
        pickIdx = (focusCycleRef.current.idx + 1) % top.length;
      }
      focusCycleRef.current = { lang: langIndex, idx: pickIdx };

      const chosen = top[pickIdx].r;
      const start = runStart[chosen];
      const len = runLen[chosen];
      // Trim trailing separator dot tile from spotlight box when len > 2
      const boxLen = len > 2 ? len - 1 : len;
      const rx = baseX[start];
      const ry = baseY[start];
      const rw = boxLen * cellW;
      const rh = cellH;
      focusedRunRef.current = { x: rx, y: ry, w: rw, h: rh, langIndex };

      const nx = (rx + rw * 0.5) / bufW;
      const ny = (ry + rh * 0.5) / bufH;
      const isNarrow = layoutRef.current.cssW < 640;
      const targetZ = clamp(isNarrow ? 3.5 : 3.2, 2.4, 4.2);
      const pan = panForNormalizedPoint(nx, ny, targetZ, 0.5, 0.46);
      const clamped = clampPan(pan.x, pan.y, targetZ, true);
      const cam = camRef.current;
      cam.cinematicEase = true;
      cam.targetZoom = targetZ;
      cam.targetPanX = clamped.x;
      cam.targetPanY = clamped.y;
    },
    clearFocus() {
      focusedRunRef.current = null;
      const cam = camRef.current;
      cam.cinematicEase = true;
      cam.targetZoom = 1;
      cam.targetPanX = 0;
      cam.targetPanY = 0;
    },
  }));

  // Clear focus box if highlighted language is cleared externally
  useEffect(() => {
    if (highlightedLang === null) {
      focusedRunRef.current = null;
    }
  }, [highlightedLang]);

  // Allocate offscreen raster buffer & physics arrays whenever grid changes
  useEffect(() => {
    if (!grid) return;
    let bc = bufCanvasRef.current;
    if (!bc) {
      bc = document.createElement('canvas');
      bufCanvasRef.current = bc;
    }
    if (bc.width !== grid.bufW || bc.height !== grid.bufH) {
      bc.width = grid.bufW;
      bc.height = grid.bufH;
      const bctx = bc.getContext('2d')!;
      const id = bctx.createImageData(grid.bufW, grid.bufH);
      imgDataRef.current = id;
      pixels32Ref.current = new Uint32Array(id.data.buffer);
      staticPixels32Ref.current = new Uint32Array(grid.bufW * grid.bufH);
      focusedRunRef.current = null;
    }
    staticDirtyRef.current = true;
    physRef.current.landedRunCursor = 0;
    physRef.current.landedVisibleCells = 0;

    let gc = glowCanvasRef.current;
    if (!gc) {
      gc = document.createElement('canvas');
      glowCanvasRef.current = gc;
    }
    const gw = Math.max(32, Math.round(grid.bufW * 0.25));
    const gh = Math.max(32, Math.round(grid.bufH * 0.25));
    if (gc.width !== gw || gc.height !== gh) {
      gc.width = gw;
      gc.height = gh;
    }

    const phys = physRef.current;
    if (phys.count !== grid.count) {
      phys.count = grid.count;
      phys.dx = new Float32Array(grid.count);
      phys.dy = new Float32Array(grid.count);
      phys.vx = new Float32Array(grid.count);
      phys.vy = new Float32Array(grid.count);
      phys.active = new Uint8Array(grid.count);
    } else {
      phys.dx.fill(0);
      phys.dy.fill(0);
      phys.vx.fill(0);
      phys.vy.fill(0);
      phys.active.fill(0);
    }
    phys.anyActive = false;

    if (!phys.hasRevealedOnce) {
      phys.hasRevealedOnce = true;
      const totalIntro = getIntroTotalDuration(grid.seqTotalDur);
      startIntroAt(reducedMotionRef.current ? totalIntro + 1 : 0);
    }
  }, [grid]);

  // Precompute eye-cell & sparse shimmer-cell index lists for sub-ms steady-state updates
  useEffect(() => {
    if (!grid) return;
    const { count, u: uArr, v: vArr, spriteId, feather, glyphs } = grid;
    const lEye = calibration.leftEye;
    const rEye = calibration.rightEye;
    const invLRx = 1 / Math.max(0.01, lEye.rx);
    const invLRy = 1 / Math.max(0.005, lEye.ry);
    const invRRx = 1 / Math.max(0.01, rEye.rx);
    const invRRy = 1 / Math.max(0.005, rEye.ry);
    const eyeList: number[] = [];
    const shimList: number[] = [];
    for (let i = 0; i < count; i++) {
      if (feather[i] <= 0.02 || glyphs.sprites[spriteId[i]].length === 0) continue;
      const u = uArr[i];
      const v = vArr[i];
      const ldx = (u - lEye.cx) * invLRx;
      const ldy = (v - lEye.cy) * invLRy;
      const rdx = (u - rEye.cx) * invRRx;
      const rdy = (v - rEye.cy) * invRRy;
      if (ldx * ldx + ldy * ldy <= 1.06 || rdx * rdx + rdy * rdy <= 1.06) {
        eyeList.push(i);
      } else if ((i & 7) === 0) {
        shimList.push(i);
      }
    }
    eyeCellsRef.current = new Int32Array(eyeList);
    shimmerCellsRef.current = new Int32Array(shimList);
    staticDirtyRef.current = true;
    physRef.current.landedRunCursor = 0;
    physRef.current.landedVisibleCells = 0;
  }, [grid, calibration]);

  // Invalidate steady-state frame cache when highlighted language changes
  useEffect(() => {
    staticDirtyRef.current = true;
    physRef.current.landedRunCursor = 0;
    physRef.current.landedVisibleCells = 0;
  }, [highlightedLang]);

  // Spacebar tracking for drag-to-pan
  useEffect(() => {
    const isTyping = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e.target)) {
        camRef.current.spaceDown = true;
        if (camRef.current.zoom > 1.02) e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        camRef.current.spaceDown = false;
        camRef.current.panning = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Native non-passive wheel listener for scroll-to-zoom (unlocked after intro)
  useEffect(() => {
    const dc = displayCanvasRef.current;
    if (!dc) return;
    const onWheel = (e: WheelEvent) => {
      if (!physRef.current.isInteractive) return;
      e.preventDefault();
      const rect = dc.getBoundingClientRect();
      const cssX = e.clientX - rect.left;
      const cssY = e.clientY - rect.top;
      const factor = Math.exp(-e.deltaY * 0.0018);
      zoomAround(cssX, cssY, camRef.current.targetZoom * factor);
    };
    dc.addEventListener('wheel', onWheel, { passive: false });
    return () => dc.removeEventListener('wheel', onWheel);
  }, []);

  // Watch container resize with Retina DPR scaling (up to 2x)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let timer = 0;
    const syncDisplay = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      layoutRef.current.cssW = Math.max(1, r.width);
      layoutRef.current.cssH = Math.max(1, r.height);
      layoutRef.current.dpr = dpr;
      const dc = displayCanvasRef.current;
      if (dc) {
        const pw = Math.max(1, Math.round(r.width * dpr));
        const ph = Math.max(1, Math.round(r.height * dpr));
        if (dc.width !== pw || dc.height !== ph) {
          dc.width = pw;
          dc.height = ph;
        }
      }
      return r;
    };
    const report = () => {
      const r = syncDisplay();
      onViewportResize(Math.round(r.width), Math.round(r.height));
    };
    report();
    const ro = new ResizeObserver(() => {
      syncDisplay();
      window.clearTimeout(timer);
      timer = window.setTimeout(report, 80);
    });
    ro.observe(el);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, [onViewportResize]);

  const cssToBuf = (cssX: number, cssY: number) => {
    const curGrid = propsRef.current.grid;
    const lay = layoutRef.current;
    if (!curGrid || lay.drawW <= 0 || lay.drawH <= 0) return { x: -9999, y: -9999 };
    return {
      x: ((cssX - lay.drawX) / lay.drawW) * curGrid.bufW,
      y: ((cssY - lay.drawY) / lay.drawH) * curGrid.bufH,
    };
  };

  const scatterNear = (bufX: number, bufY: number, radius: number, strength: number) => {
    const curGrid = propsRef.current.grid;
    if (!curGrid || reducedMotionRef.current) return;
    const phys = physRef.current;
    const { cols, rows, cellW, cellH, baseX, baseY } = curGrid;
    const cMin = Math.max(0, Math.floor((bufX - radius) / cellW));
    const cMax = Math.min(cols - 1, Math.ceil((bufX + radius) / cellW));
    const rMin = Math.max(0, Math.floor((bufY - radius) / cellH));
    const rMax = Math.min(rows - 1, Math.ceil((bufY + radius) / cellH));
    const r2 = radius * radius;
    const hw = cellW * 0.5;
    const hh = cellH * 0.5;

    for (let r = rMin; r <= rMax; r++) {
      const rowOff = r * cols;
      for (let c = cMin; c <= cMax; c++) {
        const i = rowOff + c;
        const rx = baseX[i] + hw + phys.dx[i] - bufX;
        const ry = baseY[i] + hh + phys.dy[i] - bufY;
        const d2 = rx * rx + ry * ry;
        if (d2 < r2 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = 1 - d / radius;
          const impulse = f * f * strength;
          phys.vx[i] += (rx / d) * impulse + Math.sin(i * 1.7) * 45 * f;
          phys.vy[i] += (ry / d) * impulse + Math.cos(i * 2.3) * 45 * f;
          phys.active[i] = 1;
          phys.anyActive = true;
        }
      }
    }
  };

  const updateHoveredLang = (bufX: number, bufY: number) => {
    const curGrid = propsRef.current.grid;
    const inp = inputRef.current;
    if (!curGrid || !physRef.current.isInteractive) return;
    const c = Math.floor(bufX / curGrid.cellW);
    const r = Math.floor(bufY / curGrid.cellH);
    let next: number | null = null;
    if (c >= 0 && c < curGrid.cols && r >= 0 && r < curGrid.rows) {
      const idx = r * curGrid.cols + c;
      if (curGrid.isBg[idx] === 0 || curGrid.baseLum[idx] >= 14) {
        next = curGrid.langId[idx];
      }
    }
    if (next !== inp.hoveredLang) {
      inp.hoveredLang = next;
      propsRef.current.onHoverLang(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    const curGrid = propsRef.current.grid;
    if (!canvas || !curGrid || !physRef.current.isInteractive) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;

    pointersRef.current.set(e.pointerId, { x: cssX, y: cssY });
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = {
        active: true,
        dist: Math.max(1, dist),
        midX: (pts[0].x + pts[1].x) * 0.5,
        midY: (pts[0].y + pts[1].y) * 0.5,
        startZoom: camRef.current.targetZoom,
        startPanX: camRef.current.targetPanX,
        startPanY: camRef.current.targetPanY,
      };
      inputRef.current.down = false;
      camRef.current.panning = false;
      return;
    }

    const cam = camRef.current;
    cam.cinematicEase = false;
    const inp = inputRef.current;
    inp.inside = true;
    inp.down = true;
    inp.cssX = cssX;
    inp.cssY = cssY;
    inp.downCssX = cssX;
    inp.downCssY = cssY;
    inp.moved = 0;

    // When zoomed in, dragging glides smoothly across the portrait so you can inspect phrases cleanly
    if (e.button === 1 || cam.spaceDown || cam.targetZoom > 1.08) {
      cam.panning = true;
      cam.panStartX = cssX;
      cam.panStartY = cssY;
      cam.panOriginX = cam.targetPanX;
      cam.panOriginY = cam.targetPanY;
      return;
    }

    const pt = cssToBuf(cssX, cssY);
    inp.bufX = pt.x;
    inp.bufY = pt.y;
    physRef.current.lastPointerMove = performance.now();
    updateHoveredLang(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    const curGrid = propsRef.current.grid;
    if (!canvas || !curGrid || !physRef.current.isInteractive) return;
    const rect = canvas.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: cssX, y: cssY });
    }

    if (pinchRef.current.active && pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const p = pinchRef.current;
      const cam = camRef.current;
      const lay = layoutRef.current;
      const nextZ = clamp(p.startZoom * (dist / p.dist), 1, 4.5);
      const cx0 = lay.baseDrawX + lay.baseDrawW * 0.5;
      const cy0 = lay.baseDrawY + lay.baseDrawH * 0.5;
      const ratio = nextZ / p.startZoom;
      const rawPanX = midX - cx0 - (p.midX - (cx0 + p.startPanX)) * ratio;
      const rawPanY = midY - cy0 - (p.midY - (cy0 + p.startPanY)) * ratio;
      const clamped = clampPan(rawPanX, rawPanY, nextZ, true);
      cam.targetZoom = nextZ <= 1.005 ? 1 : nextZ;
      cam.targetPanX = clamped.x;
      cam.targetPanY = clamped.y;
      return;
    }

    const inp = inputRef.current;
    if (inp.down) {
      inp.moved += Math.hypot(cssX - inp.cssX, cssY - inp.cssY);
    }
    inp.inside = true;
    inp.cssX = cssX;
    inp.cssY = cssY;
    physRef.current.lastPointerMove = performance.now();

    const cam = camRef.current;
    if (cam.panning) {
      const clamped = clampPan(
        cam.panOriginX + (cssX - cam.panStartX),
        cam.panOriginY + (cssY - cam.panStartY),
        cam.targetZoom,
        true
      );
      cam.targetPanX = clamped.x;
      cam.targetPanY = clamped.y;
      return;
    }

    const pt = cssToBuf(cssX, cssY);
    inp.bufX = pt.x;
    inp.bufY = pt.y;
    updateHoveredLang(pt.x, pt.y);

    if (inp.down) {
      scatterNear(pt.x, pt.y, 82, 520);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    pointersRef.current.delete(e.pointerId);
    if (pinchRef.current.active) {
      if (pointersRef.current.size < 2) pinchRef.current.active = false;
      return;
    }
    const inp = inputRef.current;
    const wasClick = inp.down && inp.moved < 8 && physRef.current.isInteractive;
    camRef.current.panning = false;
    inp.down = false;
    if (e.pointerType === 'touch') {
      inp.inside = false;
    }

    const curGrid = propsRef.current.grid;
    if (wasClick && curGrid) {
      const pt = cssToBuf(inp.downCssX, inp.downCssY);
      if (pt.x >= 0 && pt.x <= curGrid.bufW && pt.y >= 0 && pt.y <= curGrid.bufH) {
        if (!reducedMotionRef.current) {
          inp.ripples.push({
            x: pt.x,
            y: pt.y,
            startTime: performance.now(),
            maxR: Math.hypot(curGrid.bufW, curGrid.bufH) * 0.72,
          });
          if (inp.ripples.length > 3) inp.ripples.shift();
          scatterNear(pt.x, pt.y, 58, 290);
        }
        const c = Math.floor(pt.x / curGrid.cellW);
        const r = Math.floor(pt.y / curGrid.cellH);
        if (c >= 0 && c < curGrid.cols && r >= 0 && r < curGrid.rows) {
          propsRef.current.onSelectLang(curGrid.langId[r * curGrid.cols + c]);
        }
      } else {
        focusedRunRef.current = null;
        propsRef.current.onSelectLang(null);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = displayCanvasRef.current;
    if (!canvas || !physRef.current.isInteractive) return;
    const rect = canvas.getBoundingClientRect();
    const cssX = e.clientX - rect.left;
    const cssY = e.clientY - rect.top;
    if (camRef.current.targetZoom > 1.15) {
      focusedRunRef.current = null;
      zoomAround(cssX, cssY, 1);
    } else {
      zoomAround(cssX, cssY, 2.6);
    }
  };

  const handlePointerLeave = () => {
    const inp = inputRef.current;
    inp.inside = false;
    inp.down = false;
    camRef.current.panning = false;
    if (inp.hoveredLang !== null) {
      inp.hoveredLang = null;
      propsRef.current.onHoverLang(null);
    }
  };

  // Locked 60 FPS sparse-pixel Uint32Array + orbital swirl + poetic camera tour loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.036, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const {
        grid: curGrid,
        calibration: cal,
        depthBacking,
        highlightedLang: hiLang,
      } = propsRef.current;

      const display = displayCanvasRef.current;
      const bufCanvas = bufCanvasRef.current;
      const imgData = imgDataRef.current;
      const pixels32 = pixels32Ref.current;
      let staticPixels32 = staticPixels32Ref.current;
      if (!curGrid || !display || !bufCanvas || !imgData || !pixels32) return;
      if (bufCanvas.width !== curGrid.bufW || bufCanvas.height !== curGrid.bufH) return;
      if (pixels32.length !== curGrid.bufW * curGrid.bufH) return;
      if (!staticPixels32 || staticPixels32.length !== pixels32.length) {
        staticPixels32 = new Uint32Array(pixels32.length);
        staticPixels32Ref.current = staticPixels32;
        staticDirtyRef.current = true;
      }

      const dctx = display.getContext('2d', { alpha: false });
      const bctx = bufCanvas.getContext('2d');
      if (!dctx || !bctx) return;

      const phys = physRef.current;
      const inp = inputRef.current;
      const lay = layoutRef.current;
      const cam = camRef.current;
      const reduced = reducedMotionRef.current;

      const {
        bufW,
        bufH,
        cellW,
        cellH,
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
        runStart,
        runLen,
        runDelay,
        runOffsetX,
        runOffsetY,
        runIsDimWall,
        seqVisibleCount,
        seqDur,
        seqTotalDur,
        twinklePhase,
        gradedRgb,
        gradedW,
        gradedH,
        eyelidLeftRgb,
        eyelidRightRgb,
        realEyelidLeftRgb,
        realEyelidRightRgb,
        palette,
        crop,
      } = curGrid;

      const cropSpanU = Math.max(0.001, crop.u1 - crop.u0);
      const cropSpanV = Math.max(0.001, crop.v1 - crop.v0);

      // 1. Timeline: swirling circular assembly -> breath -> 5 poetic close-ups -> pullback -> interactive
      const revealElapsed = Math.max(0, (now - phys.revealStart) / 1000);
      const assembleDur = Math.max(0.01, seqTotalDur);
      const tourStart = assembleDur + POST_ASSEMBLE_BREATH;
      const tourEnd = tourStart + TOUR_TOTAL_DURATION;
      const totalIntroDur = getIntroTotalDuration(assembleDur);

      const isAssembling = !reduced && phys.revealStart >= 0 && revealElapsed < assembleDur;
      const isInTour = !reduced && phys.revealStart >= 0 && revealElapsed >= tourStart && revealElapsed < tourEnd;
      const isPullingBack = !reduced && phys.revealStart >= 0 && revealElapsed >= tourEnd && revealElapsed < totalIntroDur;
      const isInteractive = reduced || phys.revealStart < 0 || revealElapsed >= totalIntroDur;
      phys.isInteractive = isInteractive;

      if (phys.introDoneReported !== isInteractive) {
        phys.introDoneReported = isInteractive;
        propsRef.current.onIntroDone(isInteractive);
        if (isInteractive) {
          phys.nextBlinkAt = now + 2000 + Math.random() * 2000;
        }
      }

      // Sync intro progress bar (hides smoothly once interactive search bar takes over)
      const introProgress = isInteractive ? 1 : clamp(revealElapsed / Math.max(0.01, totalIntroDur), 0, 1);
      if (progressOuterRef.current) {
        progressOuterRef.current.style.opacity = isInteractive ? '0' : '1';
        progressOuterRef.current.style.pointerEvents = isInteractive ? 'none' : 'auto';
      }
      if (!isInteractive && (Math.abs(introProgress - phys.lastProgress) > 0.0004 || phys.lastProgress < 0)) {
        phys.lastProgress = introProgress;
        const pct = introProgress * 100;
        const pctStr = `${pct.toFixed(2)}%`;
        if (progressFillRef.current) progressFillRef.current.style.width = pctStr;
        if (progressGlowRef.current) progressGlowRef.current.style.width = pctStr;
        if (progressTipRef.current) {
          progressTipRef.current.style.left = pctStr;
          progressTipRef.current.style.opacity = introProgress > 0.005 && introProgress < 0.996 ? '1' : '0';
        }
        const intPct = Math.round(pct);
        if (progressTextRef.current) {
          progressTextRef.current.textContent = intPct >= 100 ? '100%' : `${String(intPct).padStart(2, '0')}%`;
        }
        if (progressWrapRef.current) {
          progressWrapRef.current.setAttribute('aria-valuenow', String(intPct));
        }
      }

      // 2. Compute base centered portrait placement (matches App.tsx viewH = h - 108 for crisp 1:1 glyphs & zero pop on intro end)
      const padTop = 44;
      const padBottom = 64;
      const availW = Math.max(80, lay.cssW - 16);
      const availH = Math.max(80, lay.cssH - padTop - padBottom);
      const baseScale = Math.min(availW / bufW, availH / bufH);
      const baseDrawW = bufW * baseScale;
      const baseDrawH = bufH * baseScale;
      const breathY = reduced || !isInteractive || cam.zoom > 1.2 ? 0 : Math.sin(now * 0.00145) * 1.5;
      const parallaxX = reduced || !isInteractive || cam.zoom > 1.2 ? 0 : phys.gazeX * -3.8;
      const parallaxY = reduced || !isInteractive || cam.zoom > 1.2 ? 0 : phys.gazeY * -2.4;
      const baseDrawX = (lay.cssW - baseDrawW) * 0.5 + parallaxX;
      const baseDrawY = padTop + (availH - baseDrawH) * 0.5 + breathY + parallaxY;
      lay.baseDrawX = baseDrawX;
      lay.baseDrawY = baseDrawY;
      lay.baseDrawW = baseDrawW;
      lay.baseDrawH = baseDrawH;

      // 3. Drive scripted cinematic close-up camera & poetic captions during Phase B
      let targetCaptionId = '';
      let targetCaptionLabel = '';
      let targetCaptionLine = '';
      let targetCaptionFinale = false;
      let targetCaptionAlpha = 0;
      let targetCaptionY = 10;
      let targetVignette = 0;
      let revealBeat: TourBeat | null = null;
      let revealAlpha = 0;
      let revealBloom = 1;

      if (!isInteractive) {
        if (isAssembling || revealElapsed < tourStart) {
          cam.cinematicEase = true;
          cam.targetZoom = 1;
          cam.targetPanX = 0;
          cam.targetPanY = 0;
          targetVignette = isAssembling ? 0.12 : 0;
        } else if (isInTour) {
          let acc = 0;
          const tourT = revealElapsed - tourStart;
          for (let b = 0; b < TOUR_BEATS.length; b++) {
            const beat = TOUR_BEATS[b];
            if (tourT < acc + beat.duration) {
              const localT = tourT - acc;
              const featW0 = (beat.spanU / cropSpanU) * baseDrawW;
              const featH0 = (beat.spanV / cropSpanV) * baseDrawH;
              const isNarrow = lay.cssW < 640;
              const fw = isNarrow ? Math.min(0.92, beat.fillW + 0.22) : beat.fillW;
              const fh = isNarrow ? Math.min(0.56, beat.fillH) : beat.fillH;
              const minZ = isNarrow ? 1.65 : 2.1;
              const maxZ = isNarrow ? 3.8 : 3.6;
              const baseZ = clamp(Math.min((lay.cssW * fw) / Math.max(1, featW0), (lay.cssH * fh) / Math.max(1, featH0)), minZ, maxZ);
              // Gentle dreamy slow-cinema Ken Burns push-in across each beat
              const pushFrac = clamp(localT / beat.duration, 0, 1);
              const beatZ = baseZ * (0.98 + pushFrac * 0.065);
              const nx = (beat.u - crop.u0) / cropSpanU;
              const ny = (beat.v - crop.v0) / cropSpanV;
              const pan = panForNormalizedPoint(nx, ny, beatZ, 0.5, isNarrow ? beat.anchorY - 0.03 : beat.anchorY);
              cam.cinematicEase = true;
              cam.targetZoom = beatZ;
              cam.targetPanX = pan.x;
              cam.targetPanY = pan.y;
              targetVignette = beat.isFinale ? 0.62 : 0.52;

              if (beat.blinkAt !== undefined && localT >= beat.blinkAt && !triggeredBlinksRef.current.has(beat.id)) {
                triggeredBlinksRef.current.add(beat.id);
                phys.blinkStart = now;
                phys.doubleBlinkPending = false;
              }

              // Soft cinematic fade-in & fade-out for poetic caption
              const fadeInStart = 0.5;
              const fadeInDur = 0.72;
              const fadeOutDur = 0.58;
              let a = 0;
              let ty = 10;
              if (localT >= fadeInStart && localT < fadeInStart + fadeInDur) {
                const t = (localT - fadeInStart) / fadeInDur;
                const e = 1 - Math.pow(1 - t, 3);
                a = e;
                ty = (1 - e) * 10;
              } else if (localT >= fadeInStart + fadeInDur && localT <= beat.duration - fadeOutDur) {
                a = 1;
                ty = 0;
              } else if (localT > beat.duration - fadeOutDur) {
                const t = clamp((beat.duration - localT) / fadeOutDur, 0, 1);
                a = t * t * (3 - 2 * t);
                ty = -(1 - a) * 6;
              }
              targetCaptionId = beat.id;
              targetCaptionLabel = beat.label;
              targetCaptionLine = beat.line;
              targetCaptionFinale = Boolean(beat.isFinale);
              targetCaptionAlpha = a;
              targetCaptionY = ty;

              // Localized real-photo morph: blooms cleanly into view as close-up lands, then melts back into phrases before ending
              const revInStart = 0.42;
              const revInDur = 0.78;
              const revOutEnd = beat.duration - 0.1;
              const revOutDur = 0.78;
              const revOutStart = Math.max(revInStart + revInDur, revOutEnd - revOutDur);
              if (localT >= revInStart && localT < revOutEnd) {
                revealBeat = beat;
                if (localT < revInStart + revInDur) {
                  const t = (localT - revInStart) / revInDur;
                  const e = 1 - Math.pow(1 - t, 3);
                  revealAlpha = e;
                  revealBloom = 0.86 + e * 0.14;
                } else if (localT <= revOutStart) {
                  revealAlpha = 1;
                  revealBloom = 1;
                } else {
                  const t = clamp((revOutEnd - localT) / revOutDur, 0, 1);
                  const e = t * t * (3 - 2 * t);
                  revealAlpha = e;
                  revealBloom = 0.84 + e * 0.16;
                }
              }
              break;
            }
            acc += beat.duration;
          }
        } else if (isPullingBack) {
          cam.cinematicEase = true;
          cam.targetZoom = 1;
          cam.targetPanX = 0;
          cam.targetPanY = 0;
          targetVignette = 0;
        }
      }

      // Sync poetic caption DOM directly (zero React re-renders)
      if (captionWrapRef.current) {
        if (targetCaptionId !== phys.lastCaptionId && targetCaptionId) {
          phys.lastCaptionId = targetCaptionId;
          if (captionLabelRef.current) {
            captionLabelRef.current.textContent = targetCaptionLabel;
            captionLabelRef.current.style.color = targetCaptionFinale ? '#F05A74' : 'rgba(243, 239, 234, 0.58)';
          }
          if (captionRuleRef.current) {
            captionRuleRef.current.style.backgroundColor = targetCaptionFinale
              ? 'rgba(240, 90, 116, 0.72)'
              : 'rgba(243, 239, 234, 0.28)';
          }
          if (captionLineRef.current) {
            captionLineRef.current.textContent = targetCaptionLine;
          }
        }
        if (
          Math.abs(targetCaptionAlpha - phys.lastCaptionAlpha) > 0.002 ||
          (targetCaptionAlpha === 0 && phys.lastCaptionAlpha !== 0)
        ) {
          phys.lastCaptionAlpha = targetCaptionAlpha;
          captionWrapRef.current.style.opacity = targetCaptionAlpha === 0 ? '0' : targetCaptionAlpha.toFixed(3);
          captionWrapRef.current.style.transform = `translate3d(0, ${targetCaptionY.toFixed(1)}px, 0)`;
        }
      }

      phys.vignetteAlpha += (targetVignette - phys.vignetteAlpha) * Math.min(1, dt * 3.2);
      if (phys.vignetteAlpha < 0.002) phys.vignetteAlpha = 0;

      // Smooth camera interpolation (dreamy steadicam during intro/focus, crisp during manual wheel/pan)
      const camSpeed = !isInteractive ? 2.75 : cam.cinematicEase ? 5.2 : 14;
      const camEase = reduced ? 1 : 1 - Math.exp(-dt * camSpeed);
      cam.zoom += (cam.targetZoom - cam.zoom) * camEase;
      cam.panX += (cam.targetPanX - cam.panX) * camEase;
      cam.panY += (cam.targetPanY - cam.panY) * camEase;
      if (Math.abs(cam.targetZoom - cam.zoom) < 0.0015) cam.zoom = cam.targetZoom;
      if (Math.abs(cam.targetPanX - cam.panX) < 0.1) cam.panX = cam.targetPanX;
      if (Math.abs(cam.targetPanY - cam.panY) < 0.1) cam.panY = cam.targetPanY;
      if (isInteractive) {
        const roundedZ = Math.round(cam.zoom * 10) / 10;
        const crossed = (roundedZ > 1.05) !== (cam.lastReportedZoom > 1.05);
        if (crossed || Math.abs(roundedZ - cam.lastReportedZoom) >= 0.09) {
          cam.lastReportedZoom = roundedZ;
          propsRef.current.onZoomChange?.(roundedZ);
        }
      } else if (cam.lastReportedZoom !== 1) {
        cam.lastReportedZoom = 1;
        propsRef.current.onZoomChange?.(1);
      }

      const drawW = baseDrawW * cam.zoom;
      const drawH = baseDrawH * cam.zoom;
      const drawX = baseDrawX + (baseDrawW - drawW) * 0.5 + cam.panX;
      const drawY = baseDrawY + (baseDrawH - drawH) * 0.5 + cam.panY;
      lay.drawX = drawX;
      lay.drawY = drawY;
      lay.drawW = drawW;
      lay.drawH = drawH;

      // 4. Smooth gaze tracking (meets viewer softly during close-up tour, tracks pointer interactively after)
      if (!reduced) {
        let targetGX = 0;
        let targetGY = 0;
        if (isInteractive) {
          const recentlyMoved = inp.inside || now - phys.lastPointerMove < 2800;
          if (recentlyMoved) {
            const midU = (cal.leftEye.cx + cal.rightEye.cx) * 0.5;
            const midV = (cal.leftEye.cy + cal.rightEye.cy) * 0.5;
            const eyeCssX = drawX + ((midU - crop.u0) / cropSpanU) * drawW;
            const eyeCssY = drawY + ((midV - crop.v0) / cropSpanV) * drawH;
            targetGX = clamp((inp.cssX - eyeCssX) / Math.max(180, lay.cssW * 0.34), -1, 1);
            targetGY = clamp((inp.cssY - eyeCssY) / Math.max(160, lay.cssH * 0.34), -1, 1);
          } else {
            targetGX = Math.sin(now * 0.00043) * 0.22 + Math.sin(now * 0.00117) * 0.08;
            targetGY = Math.cos(now * 0.00037) * 0.12;
          }
        } else if (isInTour) {
          targetGX = Math.sin(now * 0.0009) * 0.05;
          targetGY = Math.cos(now * 0.0007) * 0.03;
        }
        const gEase = 1 - Math.exp(-dt * 8.0);
        phys.gazeX += (targetGX - phys.gazeX) * gEase;
        phys.gazeY += (targetGY - phys.gazeY) * gEase;
      }

      // 5. Natural eyelid blink (scripted on eyes beat during tour; organic once interactive)
      let blink = 0;
      if (!reduced && !isAssembling) {
        if (isInteractive) {
          if (phys.nextBlinkAt === 0) phys.nextBlinkAt = now + 2000;
          if (phys.blinkStart < 0 && now >= phys.nextBlinkAt) {
            phys.blinkStart = now;
            phys.doubleBlinkPending = Math.random() < 0.22;
          }
        }
        if (phys.blinkStart >= 0) {
          const elapsed = now - phys.blinkStart;
          if (elapsed < 76) {
            const t = Math.max(0, elapsed / 76);
            blink = t * t;
          } else if (elapsed < 104) {
            blink = 1;
          } else if (elapsed < 248) {
            const t = (elapsed - 104) / 144;
            blink = 1 - t * (2 - t);
          } else {
            phys.blinkStart = -1;
            if (isInteractive) {
              phys.nextBlinkAt = phys.doubleBlinkPending
                ? now + 155
                : now + 2800 + Math.random() * 2600;
            }
            phys.doubleBlinkPending = false;
          }
        }
      }

      // 6. Expire ripples & integrate drag-scatter springs
      if (inp.ripples.length > 0) {
        inp.ripples = inp.ripples.filter((r) => now - r.startTime < 1300);
      }
      if (phys.anyActive) {
        const dx = phys.dx;
        const dy = phys.dy;
        const vx = phys.vx;
        const vy = phys.vy;
        const act = phys.active;
        const damp = Math.exp(-dt * 7.8);
        const k = 28;
        let still = false;
        for (let i = 0; i < count; i++) {
          if (!act[i]) continue;
          vx[i] = (vx[i] - dx[i] * k * dt) * damp;
          vy[i] = (vy[i] - dy[i] * k * dt) * damp;
          dx[i] += vx[i] * dt;
          dy[i] += vy[i] * dt;
          if (Math.abs(dx[i]) + Math.abs(dy[i]) + Math.abs(vx[i]) * 0.03 + Math.abs(vy[i]) * 0.03 < 0.12) {
            dx[i] = 0;
            dy[i] = 0;
            vx[i] = 0;
            vy[i] = 0;
            act[i] = 0;
          } else {
            still = true;
          }
        }
        phys.anyActive = still;
      }

      // 7. Rasterize ultra-HD per-pixel native-script grid
      const pxStepU = cropSpanU / Math.max(1, bufW);
      const pxStepV = cropSpanV / Math.max(1, bufH);
      const hiColor = (148 << 16) | (122 << 8) | 255; // luminous rose-white spotlight for searched/pinned language
      const lashColor = (16 << 16) | (14 << 8) | 20;
      const sprites = glyphs.sprites;
      const hasHi = hiLang !== null && isInteractive;
      const invSeqDur = 1 / Math.max(0.01, seqDur);
      const timeSec = now * 0.001;

      const lEye = cal.leftEye;
      const rEye = cal.rightEye;
      const invLRx = 1 / Math.max(0.01, lEye.rx);
      const invLRy = 1 / Math.max(0.005, lEye.ry);
      const invRRx = 1 / Math.max(0.01, rEye.rx);
      const invRRy = 1 / Math.max(0.005, rEye.ry);
      const gxShiftL = -phys.gazeX * lEye.rx * 0.34;
      const gyShiftL = -phys.gazeY * lEye.ry * 0.38;
      const gxShiftR = -phys.gazeX * rEye.rx * 0.34;
      const gyShiftR = -phys.gazeY * rEye.ry * 0.38;
      const lidTop = -1 + blink * 1.66;
      const lidBot = 1 - blink * 0.34;

      const samplePacked = (su: number, sv: number): number => {
        const gx = Math.min(gradedW - 1, Math.max(0, (su * (gradedW - 1)) | 0));
        const gy = Math.min(gradedH - 1, Math.max(0, (sv * (gradedH - 1)) | 0));
        const o = (gy * gradedW + gx) * 3;
        return (gradedRgb[o + 2] << 16) | (gradedRgb[o + 1] << 8) | gradedRgb[o];
      };

      const blitCell = (
        target: Uint32Array,
        ix: number,
        iy: number,
        bx: number,
        by: number,
        sprite: Uint8Array,
        sLen: number,
        aMul: number
      ) => {
        if (ix >= 0 && iy >= 0 && ix + cellW <= bufW && iy + cellH <= bufH) {
          for (let k = 0; k < sLen; k += 3) {
            const a = (sprite[k + 2] * aMul) >> 8;
            if (a < 2) continue;
            const sx = sprite[k];
            const sy = sprite[k + 1];
            target[(iy + sy) * bufW + (ix + sx)] = ((a & 255) << 24) | gradedBufRgb[(by + sy) * bufW + (bx + sx)];
          }
        } else {
          for (let k = 0; k < sLen; k += 3) {
            const sx = sprite[k];
            const sy = sprite[k + 1];
            const tx = ix + sx;
            const ty = iy + sy;
            if (tx < 0 || tx >= bufW || ty < 0 || ty >= bufH) continue;
            const a = (sprite[k + 2] * aMul) >> 8;
            if (a < 2) continue;
            target[ty * bufW + tx] = ((a & 255) << 24) | gradedBufRgb[(by + sy) * bufW + (bx + sx)];
          }
        }
      };

      const blitCellSolid = (
        target: Uint32Array,
        ix: number,
        iy: number,
        sprite: Uint8Array,
        sLen: number,
        aMul: number,
        rgb: number
      ) => {
        for (let k = 0; k < sLen; k += 3) {
          const sx = sprite[k];
          const sy = sprite[k + 1];
          const tx = ix + sx;
          const ty = iy + sy;
          if (tx < 0 || tx >= bufW || ty < 0 || ty >= bufH) continue;
          const a = (sprite[k + 2] * aMul) >> 8;
          if (a < 2) continue;
          target[ty * bufW + tx] = ((a & 255) << 24) | rgb;
        }
      };

      const blitCellTinted = (
        target: Uint32Array,
        ix: number,
        iy: number,
        bx: number,
        by: number,
        sprite: Uint8Array,
        sLen: number,
        aMul: number,
        boost: number,
        tr: number,
        tg: number,
        tb: number,
        mixT: number
      ) => {
        for (let k = 0; k < sLen; k += 3) {
          const sx = sprite[k];
          const sy = sprite[k + 1];
          const tx = ix + sx;
          const ty = iy + sy;
          if (tx < 0 || tx >= bufW || ty < 0 || ty >= bufH) continue;
          const a = (sprite[k + 2] * aMul) >> 8;
          if (a < 2) continue;
          let rgb = gradedBufRgb[(by + sy) * bufW + (bx + sx)];
          if (boost !== 1) rgb = scaleRGB(rgb, boost);
          if (mixT > 0.005) rgb = mixRGB(rgb, tr, tg, tb, mixT);
          target[ty * bufW + tx] = ((a & 255) << 24) | rgb;
        }
      };

      const stampNeutral = (target: Uint32Array, i: number) => {
        const sprite = sprites[spriteId[i]];
        const sLen = sprite.length;
        if (sLen === 0) return;
        let alphaScale = feather[i];
        if (alphaScale <= 0.02) return;
        const bx = baseX[i];
        const by = baseY[i];
        if (hasHi) {
          if (langId[i] === hiLang) {
            alphaScale = Math.max(alphaScale, 0.98);
            blitCellSolid(target, bx, by, sprite, sLen, alphaScale >= 1 ? 256 : (alphaScale * 256) | 0, hiColor);
            return;
          }
          alphaScale *= 0.22;
        }
        if (!hasHi && baseLum[i] * alphaScale < 5) return;
        const aMul = alphaScale >= 1 ? 256 : (alphaScale * 256) | 0;
        blitCell(target, bx, by, bx, by, sprite, sLen, aMul);
      };

      const updateEyeCells = () => {
        const eyeCells = eyeCellsRef.current;
        for (let e = 0; e < eyeCells.length; e++) {
          const i = eyeCells[e];
          if (isAssembling && seqDelay[i] + seqDur > revealElapsed) continue;
          const sprite = sprites[spriteId[i]];
          const sLen = sprite.length;
          const ix = baseX[i];
          const iy = baseY[i];
          for (let cy = 0; cy < cellH; cy++) {
            const row = (iy + cy) * bufW + ix;
            for (let cx = 0; cx < cellW; cx++) pixels32[row + cx] = 0x00000000;
          }
          let alphaScale = feather[i];
          if (hasHi) {
            if (langId[i] === hiLang) {
              alphaScale = Math.max(alphaScale, 0.98);
              blitCellSolid(pixels32, ix, iy, sprite, sLen, alphaScale >= 1 ? 256 : (alphaScale * 256) | 0, hiColor);
              continue;
            }
            alphaScale *= 0.22;
          }
          const aMul = alphaScale >= 1 ? 256 : (alphaScale * 256) | 0;

          const u = uArr[i];
          const v = vArr[i];
          let enx = (u - lEye.cx) * invLRx;
          let eny = (v - lEye.cy) * invLRy;
          let inLeft = enx * enx + eny * eny <= 1.04;
          let inRight = false;
          if (!inLeft) {
            enx = (u - rEye.cx) * invRRx;
            eny = (v - rEye.cy) * invRRy;
            inRight = enx * enx + eny * eny <= 1.04;
          }
          if (inLeft || inRight) {
            const eye = inLeft ? lEye : rEye;
            if (blink > 0.03 && (eny < lidTop || eny > lidBot)) {
              const lid = inLeft ? eyelidLeftRgb : eyelidRightRgb;
              const shade = 0.82 + (eny + 1) * 0.08;
              const solid =
                Math.abs(eny - lidTop) < 0.25
                  ? lashColor
                  : (((lid[2] * shade) | 0) << 16) |
                    (((lid[1] * shade) | 0) << 8) |
                    ((lid[0] * shade) | 0);
              blitCellSolid(pixels32, ix, iy, sprite, sLen, aMul, solid);
              continue;
            }
            const uMin = eye.cx - eye.rx * 0.88;
            const uMax = eye.cx + eye.rx * 0.88;
            const vMin = eye.cy - eye.ry * 0.86;
            const vMax = eye.cy + eye.ry * 0.86;
            const baseU = crop.u0 + (ix + 0.5) * pxStepU + (inLeft ? gxShiftL : gxShiftR);
            const baseV = crop.v0 + (iy + 0.5) * pxStepV + (inLeft ? gyShiftL : gyShiftR);
            for (let k = 0; k < sLen; k += 3) {
              const a = (sprite[k + 2] * aMul) >> 8;
              if (a < 2) continue;
              const sx = sprite[k];
              const sy = sprite[k + 1];
              const rgb = samplePacked(clamp(baseU + sx * pxStepU, uMin, uMax), clamp(baseV + sy * pxStepV, vMin, vMax));
              pixels32[(iy + sy) * bufW + (ix + sx)] = ((a & 255) << 24) | rgb;
            }
            continue;
          }
          blitCell(pixels32, ix, iy, ix, iy, sprite, sLen, aMul);
        }
      };

      const ripCount = inp.ripples.length;
      const anyAct = phys.anyActive;

      if (!isAssembling && !anyAct && ripCount === 0) {
        if (staticDirtyRef.current) {
          staticPixels32.fill(0x00000000);
          for (let i = 0; i < count; i++) stampNeutral(staticPixels32, i);
          phys.landedRunCursor = runCount;
          phys.landedVisibleCells = seqVisibleCount;
          staticDirtyRef.current = false;
        } else if (phys.landedRunCursor < runCount) {
          for (let r = phys.landedRunCursor; r < runCount; r++) {
            const st = runStart[r];
            const ln = runLen[r];
            for (let j = 0; j < ln; j++) stampNeutral(staticPixels32, st + j);
          }
          phys.landedRunCursor = runCount;
          phys.landedVisibleCells = seqVisibleCount;
        }

        pixels32.set(staticPixels32);
        updateEyeCells();

        // Delicate ambient living twinkle
        if (!reduced && !hasHi) {
          const shimCells = shimmerCellsRef.current;
          for (let s = 0; s < shimCells.length; s++) {
            const i = shimCells[s];
            const tw = Math.sin(timeSec * 2.1 + twinklePhase[i] * 5.0);
            if (tw <= 0.91) continue;
            const boost = 1 + ((tw - 0.91) / 0.09) * 0.22;
            const sprite = sprites[spriteId[i]];
            const alphaScale = feather[i];
            const aMul = alphaScale >= 1 ? 256 : (alphaScale * 256) | 0;
            const bx = baseX[i];
            const by = baseY[i];
            blitCellTinted(pixels32, bx, by, bx, by, sprite, sprite.length, aMul, boost, 0, 0, 0, 0);
          }
        }
      } else if (isAssembling) {
        // Clean randomized floating assembly (each intact phrase glides softly from a scattered offset into place)
        if (staticDirtyRef.current) {
          staticPixels32.fill(0x00000000);
          phys.landedRunCursor = 0;
          phys.landedVisibleCells = 0;
          staticDirtyRef.current = false;
        }
        let rCursor = phys.landedRunCursor;
        while (rCursor < runCount && runDelay[rCursor] + seqDur <= revealElapsed) {
          const st = runStart[rCursor];
          const ln = runLen[rCursor];
          for (let j = 0; j < ln; j++) stampNeutral(staticPixels32, st + j);
          if (runIsDimWall[rCursor] === 0) phys.landedVisibleCells += ln;
          rCursor++;
        }
        phys.landedRunCursor = rCursor;

        pixels32.set(staticPixels32);

        for (let r = rCursor; r < runCount; r++) {
          const delay = runDelay[r];
          if (delay > revealElapsed) break;
          if (runIsDimWall[r] === 1) continue;

          const tRaw = (revealElapsed - delay) * invSeqDur;
          if (tRaw <= 0 || tRaw >= 1) continue;

          const inv = 1 - tRaw;
          const rem = inv * inv * inv * inv; // silky quartic ease-out straight into exact resting home
          const offX = (runOffsetX[r] * rem) | 0;
          const offY = (runOffsetY[r] * rem) | 0;

          const fa = tRaw < 0.22 ? tRaw / 0.22 : 1;
          const runAlpha = fa * fa * (3 - 2 * fa);
          const hasFlash = tRaw > 0.78;
          const flash = hasFlash ? Math.sin(((tRaw - 0.78) / 0.22) * Math.PI) * 0.34 : 0;

          const st = runStart[r];
          const ln = runLen[r];
          for (let j = 0; j < ln; j++) {
            const i = st + j;
            if (isBg[i] && baseLum[i] < 14) continue;
            const sprite = sprites[spriteId[i]];
            const sLen = sprite.length;
            if (sLen === 0) continue;
            const alphaScale = feather[i] * runAlpha;
            if (alphaScale <= 0.02) continue;
            const bx = baseX[i];
            const by = baseY[i];
            const ix = bx + offX;
            const iy = by + offY;
            if (ix + cellW <= 0 || ix >= bufW || iy + cellH <= 0 || iy >= bufH) continue;
            const aMul = alphaScale >= 1 ? 256 : (alphaScale * 256) | 0;
            if (hasFlash) {
              blitCellTinted(pixels32, ix, iy, bx, by, sprite, sLen, aMul, 1, 255, 224, 232, flash);
            } else {
              blitCell(pixels32, ix, iy, bx, by, sprite, sLen, aMul);
            }
          }
        }
      } else {
        // Interactive scatter / ripple pass
        pixels32.fill(0x00000000);
        const ripples = inp.ripples;
        let r0x = 0, r0y = 0, r0R = 0, r0F = 0;
        let r1x = 0, r1y = 0, r1R = 0, r1F = 0;
        let r2x = 0, r2y = 0, r2R = 0, r2F = 0;
        if (ripCount > 0) {
          r0x = ripples[0].x; r0y = ripples[0].y;
          r0R = Math.max(0, (now - ripples[0].startTime) * 0.68);
          r0F = Math.max(0, 1 - r0R / ripples[0].maxR);
        }
        if (ripCount > 1) {
          r1x = ripples[1].x; r1y = ripples[1].y;
          r1R = Math.max(0, (now - ripples[1].startTime) * 0.68);
          r1F = Math.max(0, 1 - r1R / ripples[1].maxR);
        }
        if (ripCount > 2) {
          r2x = ripples[2].x; r2y = ripples[2].y;
          r2R = Math.max(0, (now - ripples[2].startTime) * 0.68);
          r2F = Math.max(0, 1 - r2R / ripples[2].maxR);
        }
        const hw = cellW * 0.5;
        const hh = cellH * 0.5;
        const dxArr = phys.dx;
        const dyArr = phys.dy;
        const actArr = phys.active;

        for (let i = 0; i < count; i++) {
          let alphaScale = feather[i];
          if (alphaScale <= 0.02) continue;
          const sprite = sprites[spriteId[i]];
          const sLen = sprite.length;
          if (sLen === 0) continue;

          const bx = baseX[i];
          const by = baseY[i];
          let px = bx;
          let py = by;
          if (anyAct && actArr[i]) {
            px += dxArr[i];
            py += dyArr[i];
          }

          let ripBoost = 0;
          if (ripCount > 0) {
            const cx = px + hw;
            const cy = py + hh;
            if (r0F > 0.01) {
              const rx = cx - r0x, ry = cy - r0y;
              const d = Math.sqrt(rx * rx + ry * ry) + 0.001;
              const diff = Math.abs(d - r0R);
              if (diff < 46) {
                const e = (1 - diff / 46) * r0F;
                px += (rx / d) * e * 14;
                py += (ry / d) * e * 14;
                ripBoost += e * 0.85;
              }
            }
            if (ripCount > 1 && r1F > 0.01) {
              const rx = cx - r1x, ry = cy - r1y;
              const d = Math.sqrt(rx * rx + ry * ry) + 0.001;
              const diff = Math.abs(d - r1R);
              if (diff < 46) {
                const e = (1 - diff / 46) * r1F;
                px += (rx / d) * e * 14;
                py += (ry / d) * e * 14;
                ripBoost += e * 0.85;
              }
            }
            if (ripCount > 2 && r2F > 0.01) {
              const rx = cx - r2x, ry = cy - r2y;
              const d = Math.sqrt(rx * rx + ry * ry) + 0.001;
              const diff = Math.abs(d - r2R);
              if (diff < 46) {
                const e = (1 - diff / 46) * r2F;
                px += (rx / d) * e * 14;
                py += (ry / d) * e * 14;
                ripBoost += e * 0.85;
              }
            }
          }

          const ix = px | 0;
          const iy = py | 0;
          if (ix + cellW <= 0 || ix >= bufW || iy + cellH <= 0 || iy >= bufH) continue;

          if (hasHi) {
            if (langId[i] === hiLang) {
              alphaScale = Math.max(alphaScale, 0.98);
              blitCellSolid(pixels32, ix, iy, sprite, sLen, alphaScale >= 1 ? 256 : (alphaScale * 256) | 0, hiColor);
              continue;
            }
            alphaScale *= 0.22;
          }
          if (!hasHi && ripBoost < 0.02 && baseLum[i] * alphaScale < 5) continue;
          const aMul = alphaScale >= 1 ? 256 : (alphaScale * 256) | 0;
          if (ripBoost > 0.01) {
            blitCellTinted(pixels32, ix, iy, bx, by, sprite, sLen, aMul, 1, 255, 225, 232, Math.min(1, ripBoost) * 0.62);
          } else {
            blitCell(pixels32, ix, iy, bx, by, sprite, sLen, aMul);
          }
        }
      }

      bctx.putImageData(imgData, 0, 0);

      // 8. Composite onto Retina DPR full-bleed canvas
      const dpr = lay.dpr;
      dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dctx.fillStyle = palette.bgHex;
      dctx.fillRect(0, 0, lay.cssW, lay.cssH);

      // Faint 8% depth backing (fades in smoothly only near completion of the intro reveal)
      const landedVisibleFrac = isAssembling
        ? clamp(phys.landedVisibleCells / Math.max(1, seqVisibleCount), 0, 1)
        : 1;
      const revealDepthMul = isAssembling ? Math.pow(landedVisibleFrac, 2.8) : 1;
      const effDepthAlpha = depthBacking * (hasHi ? 0.18 : 1) * revealDepthMul;
      if (effDepthAlpha > 0.004 && curGrid.gradedCanvas) {
        const gc = curGrid.gradedCanvas;
        dctx.save();
        dctx.imageSmoothingEnabled = true;
        dctx.imageSmoothingQuality = 'high';
        dctx.globalAlpha = effDepthAlpha;
        dctx.drawImage(gc, drawX, drawY, drawW, drawH);

        if (revealDepthMul > 0.25 && (blink > 0.03 || Math.abs(phys.gazeX) > 0.02 || Math.abs(phys.gazeY) > 0.02)) {
          const syncEyeBacking = (
            eye: { cx: number; cy: number; rx: number; ry: number },
            gxShift: number,
            gyShift: number,
            lidRgb: [number, number, number]
          ) => {
            const ex = drawX + ((eye.cx - crop.u0) / cropSpanU) * drawW;
            const ey = drawY + ((eye.cy - crop.v0) / cropSpanV) * drawH;
            const erx = (eye.rx / cropSpanU) * drawW;
            const ery = (eye.ry / cropSpanV) * drawH;
            if (erx < 1 || ery < 1) return;
            dctx.save();
            dctx.beginPath();
            dctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2);
            dctx.clip();
            dctx.globalAlpha = 1;
            dctx.fillStyle = '#000000';
            dctx.fillRect(ex - erx - 1, ey - ery - 1, erx * 2 + 2, ery * 2 + 2);
            dctx.globalAlpha = effDepthAlpha;
            dctx.drawImage(
              gc,
              drawX + (-gxShift / cropSpanU) * drawW,
              drawY + (-gyShift / cropSpanV) * drawH,
              drawW,
              drawH
            );
            if (blink > 0.03) {
              dctx.fillStyle = `rgb(${lidRgb[0]},${lidRgb[1]},${lidRgb[2]})`;
              const topH = Math.max(0, (lidTop + 1) * ery);
              const botY = ey + lidBot * ery;
              const botH = Math.max(0, (1 - lidBot) * ery);
              if (topH > 0) dctx.fillRect(ex - erx - 1, ey - ery - 1, erx * 2 + 2, topH + 1);
              if (botH > 0) dctx.fillRect(ex - erx - 1, botY, erx * 2 + 2, botH + 1);
            }
            dctx.restore();
          };
          syncEyeBacking(lEye, gxShiftL, gyShiftL, eyelidLeftRgb);
          syncEyeBacking(rEye, gxShiftR, gyShiftR, eyelidRightRgb);
        }
        dctx.restore();
      }

      // Crisp 117-language native-script glyph layer
      dctx.save();
      const physScale = (drawW * dpr) / Math.max(1, bufW);
      dctx.imageSmoothingEnabled = Math.abs(physScale - 1) > 0.02;
      dctx.imageSmoothingQuality = 'high';
      dctx.drawImage(bufCanvas, drawX, drawY, drawW, drawH);

      // Restrained OLED glow
      if (glowCanvasRef.current) {
        const gc = glowCanvasRef.current;
        const gctx = gc.getContext('2d');
        if (gctx) {
          gctx.clearRect(0, 0, gc.width, gc.height);
          gctx.imageSmoothingEnabled = true;
          gctx.drawImage(bufCanvas, 0, 0, gc.width, gc.height);
          dctx.globalCompositeOperation = 'lighter';
          dctx.globalAlpha = 0.20;
          dctx.imageSmoothingEnabled = true;
          dctx.drawImage(gc, drawX, drawY, drawW, drawH);
          dctx.globalCompositeOperation = 'source-over';
        }
      }
      dctx.restore();

      // Soft-feathered localized real-photo reveal during each poetic close-up (melts back into phrases when beat ends)
      if (revealBeat && revealAlpha > 0.004 && curGrid.realCanvas) {
        const realC = curGrid.realCanvas;
        const fx = drawX + ((revealBeat.u - crop.u0) / cropSpanU) * drawW;
        const fy = drawY + ((revealBeat.v - crop.v0) / cropSpanV) * drawH;
        const rx = ((revealBeat.revealRx * revealBloom) / cropSpanU) * drawW;
        const ry = ((revealBeat.revealRy * revealBloom) / cropSpanV) * drawH;
        const x0 = Math.max(0, Math.floor(fx - rx - 2));
        const y0 = Math.max(0, Math.floor(fy - ry - 2));
        const x1 = Math.min(lay.cssW, Math.ceil(fx + rx + 2));
        const y1 = Math.min(lay.cssH, Math.ceil(fy + ry + 2));
        const boxW = x1 - x0;
        const boxH = y1 - y0;
        if (boxW > 2 && boxH > 2 && rx > 2 && ry > 2) {
          let rc = revealCanvasRef.current;
          if (!rc) {
            rc = document.createElement('canvas');
            revealCanvasRef.current = rc;
          }
          const rDpr = Math.min(dpr, 1400 / Math.max(boxW, boxH));
          const reqW = Math.max(2, Math.ceil(boxW * rDpr));
          const reqH = Math.max(2, Math.ceil(boxH * rDpr));
          if (rc.width < reqW || rc.height < reqH) {
            rc.width = Math.max(rc.width, reqW + 64);
            rc.height = Math.max(rc.height, reqH + 64);
          }
          const rctx = rc.getContext('2d');
          if (rctx) {
            rctx.setTransform(1, 0, 0, 1, 0, 0);
            rctx.globalCompositeOperation = 'source-over';
            rctx.globalAlpha = 1;
            rctx.clearRect(0, 0, reqW, reqH);

            rctx.setTransform(rDpr, 0, 0, rDpr, -x0 * rDpr, -y0 * rDpr);
            rctx.imageSmoothingEnabled = true;
            rctx.imageSmoothingQuality = 'high';
            rctx.drawImage(realC, drawX, drawY, drawW, drawH);

            // Sync natural blink & subtle gaze onto the real photograph during the eyes close-up
            if (
              revealBeat.id === 'eyes' &&
              (blink > 0.03 || Math.abs(phys.gazeX) > 0.02 || Math.abs(phys.gazeY) > 0.02)
            ) {
              const syncRealEye = (
                eye: { cx: number; cy: number; rx: number; ry: number },
                gxShift: number,
                gyShift: number,
                lidRgb: [number, number, number]
              ) => {
                const ex = drawX + ((eye.cx - crop.u0) / cropSpanU) * drawW;
                const ey = drawY + ((eye.cy - crop.v0) / cropSpanV) * drawH;
                const erx = (eye.rx / cropSpanU) * drawW;
                const ery = (eye.ry / cropSpanV) * drawH;
                if (erx < 1 || ery < 1) return;
                rctx.save();
                rctx.beginPath();
                rctx.ellipse(ex, ey, erx, ery, 0, 0, Math.PI * 2);
                rctx.clip();
                rctx.drawImage(
                  realC,
                  drawX + (-gxShift / cropSpanU) * drawW,
                  drawY + (-gyShift / cropSpanV) * drawH,
                  drawW,
                  drawH
                );
                if (blink > 0.03) {
                  const topY = ey + lidTop * ery;
                  const topH = Math.max(0, (lidTop + 1) * ery);
                  if (topH > 0) {
                    const lidGrad = rctx.createLinearGradient(0, ey - ery, 0, topY + 2);
                    lidGrad.addColorStop(0, `rgb(${lidRgb[0]},${lidRgb[1]},${lidRgb[2]})`);
                    lidGrad.addColorStop(0.78, `rgb(${Math.round(lidRgb[0] * 0.88)},${Math.round(lidRgb[1] * 0.86)},${Math.round(lidRgb[2] * 0.84)})`);
                    lidGrad.addColorStop(1, 'rgba(24,18,20,0.92)');
                    rctx.fillStyle = lidGrad;
                    rctx.fillRect(ex - erx - 2, ey - ery - 2, erx * 2 + 4, topH + 3);
                  }
                  const botY = ey + lidBot * ery;
                  const botH = Math.max(0, (1 - lidBot) * ery);
                  if (botH > 0) {
                    rctx.fillStyle = `rgb(${Math.round(lidRgb[0] * 0.92)},${Math.round(lidRgb[1] * 0.9)},${Math.round(lidRgb[2] * 0.88)})`;
                    rctx.fillRect(ex - erx - 2, botY, erx * 2 + 4, botH + 2);
                  }
                }
                rctx.restore();
              };
              syncRealEye(lEye, gxShiftL, gyShiftL, realEyelidLeftRgb);
              syncRealEye(rEye, gxShiftR, gyShiftR, realEyelidRightRgb);
            }

            // Smooth elliptical feather mask so the real photo blooms from the feature & melts into "I'm sorry" phrases
            rctx.save();
            rctx.globalCompositeOperation = 'destination-in';
            rctx.translate(fx, fy);
            rctx.scale(rx, ry);
            const inner = clamp(revealBeat.revealInner, 0.1, 0.78);
            const mg = rctx.createRadialGradient(0, 0, inner, 0, 0, 1);
            mg.addColorStop(0, 'rgba(255,255,255,1)');
            mg.addColorStop(inner + (1 - inner) * 0.45, 'rgba(255,255,255,0.68)');
            mg.addColorStop(inner + (1 - inner) * 0.78, 'rgba(255,255,255,0.20)');
            mg.addColorStop(1, 'rgba(255,255,255,0)');
            rctx.fillStyle = mg;
            rctx.fillRect(-1.05, -1.05, 2.1, 2.1);
            rctx.restore();

            dctx.save();
            dctx.globalAlpha = revealAlpha;
            dctx.imageSmoothingEnabled = true;
            dctx.imageSmoothingQuality = 'high';
            dctx.drawImage(rc, 0, 0, reqW, reqH, x0, y0, reqW / rDpr, reqH / rDpr);
            dctx.restore();
          }
        }
      }

      // Delicate spotlight hairline frame around the exact focused searched phrase inside the portrait
      const focused = focusedRunRef.current;
      if (focused && isInteractive && hiLang === focused.langIndex) {
        const sx = drawX + (focused.x / bufW) * drawW;
        const sy = drawY + (focused.y / bufH) * drawH;
        const sw = (focused.w / bufW) * drawW;
        const sh = (focused.h / bufH) * drawH;
        const pulse = 0.68 + Math.sin(timeSec * 3.4) * 0.24;
        const padX = 8;
        const padY = 6;
        dctx.save();
        dctx.strokeStyle = `rgba(240, 90, 116, ${pulse.toFixed(3)})`;
        dctx.lineWidth = 1.25;
        dctx.shadowColor = 'rgba(240, 90, 116, 0.85)';
        dctx.shadowBlur = 12;
        dctx.strokeRect(sx - padX, sy - padY, sw + padX * 2, sh + padY * 2);
        dctx.restore();
      }

      // Soft cinematic radial vignette & lower-third scrim during poetic close-ups
      if (phys.vignetteAlpha > 0.005) {
        const va = phys.vignetteAlpha;
        dctx.save();
        const rad = Math.max(lay.cssW, lay.cssH) * 0.72;
        const grad = dctx.createRadialGradient(
          lay.cssW * 0.5,
          lay.cssH * 0.42,
          rad * 0.26,
          lay.cssW * 0.5,
          lay.cssH * 0.42,
          rad
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, `rgba(0,0,0,${(va * 0.85).toFixed(3)})`);
        dctx.fillStyle = grad;
        dctx.fillRect(0, 0, lay.cssW, lay.cssH);

        const scrim = dctx.createLinearGradient(0, lay.cssH * 0.58, 0, lay.cssH);
        scrim.addColorStop(0, 'rgba(0,0,0,0)');
        scrim.addColorStop(0.55, `rgba(0,0,0,${(va * 0.72).toFixed(3)})`);
        scrim.addColorStop(1, `rgba(0,0,0,${(va * 0.94).toFixed(3)})`);
        dctx.fillStyle = scrim;
        dctx.fillRect(0, lay.cssH * 0.58, lay.cssW, lay.cssH * 0.42);
        dctx.restore();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-dvh overflow-hidden select-none bg-black"
    >
      <canvas
        ref={displayCanvasRef}
        className="block w-full h-full touch-none cursor-crosshair"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={handleDoubleClick}
        aria-label="Interactive portrait woven from I'm sorry in 117 languages in their native scripts."
        role="img"
      />

      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-[#F3EFEA] gap-2 pointer-events-none">
          <p className="font-display italic text-2xl">Weaving 117 languages</p>
          <p className="text-xs text-[#8E8883]">Loading portrait</p>
        </div>
      )}

      {error && !loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black text-center px-6 gap-2">
          <p className="text-sm font-medium text-[#F3EFEA]">Could not load portrait</p>
          <p className="text-xs text-[#8E8883] max-w-xs">{error}</p>
        </div>
      )}

      {/* Editorial poetic caption floating softly in the lower third during close-up beats */}
      {!loading && !error && (
        <div
          ref={captionWrapRef}
          className="fixed bottom-16 inset-x-0 mx-auto z-20 w-[min(600px,calc(100vw-40px))] text-center pointer-events-none opacity-0"
          aria-live="polite"
        >
          <p
            ref={captionLabelRef}
            className="text-[10px] sm:text-[11px] font-medium tracking-[0.26em] uppercase text-[#F3EFEA]/60"
          />
          <div
            ref={captionRuleRef}
            className="mx-auto my-2.5 h-px w-8 bg-white/30"
            aria-hidden="true"
          />
          <p
            ref={captionLineRef}
            className="font-display italic text-xl sm:text-[26px] leading-[1.35] font-medium text-[#F6F1EB] text-balance"
          />
        </div>
      )}

      {/* Sleek intro progression line + whisper-quiet Skip (fades out once interactive search unlocks) */}
      {!loading && !error && (
        <div
          ref={progressOuterRef}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(440px,calc(100vw-40px))] flex items-center gap-3 transition-opacity duration-500"
        >
          <div
            ref={progressWrapRef}
            role="progressbar"
            aria-label="Intro progress — click or drag to scrub"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            className="flex-1 py-3 cursor-pointer touch-none group"
            onPointerDown={(e) => {
              const track = progressTrackRef.current;
              const curGrid = propsRef.current.grid;
              if (!track || !curGrid) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              scrubbingRef.current = true;
              const r = track.getBoundingClientRect();
              const p = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
              startIntroAt(p * getIntroTotalDuration(curGrid.seqTotalDur));
            }}
            onPointerMove={(e) => {
              if (!scrubbingRef.current) return;
              const track = progressTrackRef.current;
              const curGrid = propsRef.current.grid;
              if (!track || !curGrid) return;
              const r = track.getBoundingClientRect();
              const p = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
              startIntroAt(p * getIntroTotalDuration(curGrid.seqTotalDur));
            }}
            onPointerUp={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              scrubbingRef.current = false;
            }}
            onPointerCancel={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
              scrubbingRef.current = false;
            }}
          >
            <div
              ref={progressTrackRef}
              className="relative h-[2px] w-full bg-white/14 transition-[height] duration-200 group-hover:h-[3px]"
            >
              <div
                ref={progressGlowRef}
                className="absolute inset-y-0 left-0 w-0 blur-[4px] bg-gradient-to-r from-white/50 via-[#F05A74] to-[#FFE0E6] opacity-90"
              />
              <div
                ref={progressFillRef}
                className="absolute inset-y-0 left-0 w-0 bg-gradient-to-r from-white/80 via-[#F05A74] to-white"
              />
              <div
                ref={progressTipRef}
                className="absolute top-1/2 left-0 opacity-0 -translate-y-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_10px_2px_rgba(240,90,116,0.95)] transition-opacity duration-300"
              />
            </div>
          </div>
          <span
            ref={progressTextRef}
            className="font-mono text-[10px] tabular-nums tracking-wider w-7 text-right text-white/45 select-none shrink-0"
          >
            00%
          </span>
          <button
            type="button"
            onClick={() => {
              const curGrid = propsRef.current.grid;
              startIntroAt(getIntroTotalDuration(curGrid?.seqTotalDur ?? 5.65) + 1);
            }}
            className="text-[10px] tracking-[0.14em] uppercase text-white/40 hover:text-white/90 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Skip
          </button>
        </div>
      )}
    </div>
  );
});
