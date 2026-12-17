import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mail, RotateCcw, Volume2 } from 'lucide-react';
import { SORRYS } from './data/languages';
import {
  type AsciiGrid,
  DEFAULT_CALIBRATION,
  DEFAULT_PORTRAIT_SRC,
  type FramingMode,
  type LoadedPortrait,
  analyzePortrait,
  buildAsciiGrid,
  clearGlyphCache,
  loadImageFromSrc,
} from './lib/asciiEngine';
import { ensureNativeScriptFonts } from './lib/scriptFonts';
import { AsciiStage, type AsciiStageHandle } from './components/AsciiStage';
import { LanguageSearchBar } from './components/LanguageSearchBar';
import { LetterModal } from './components/LetterModal';

function getFraming(width: number): FramingMode {
  return width < 680 ? 'full' : 'closeup';
}

function getCellH(width: number): number {
  return width < 680 ? 8 : 9;
}

export default function App() {
  const stageRef = useRef<AsciiStageHandle | null>(null);

  const [portrait, setPortrait] = useState<LoadedPortrait | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fontVersion, setFontVersion] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const [zoom, setZoom] = useState(1);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const [hoverLang, setHoverLang] = useState<number | null>(null);
  const [lockedLang, setLockedLang] = useState<number | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);

  // Load portrait once
  useEffect(() => {
    let cancelled = false;
    loadImageFromSrc(DEFAULT_PORTRAIT_SRC)
      .then((img) => {
        if (cancelled) return;
        setPortrait(analyzePortrait(img, true));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load portrait.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load tiny exact-character subsets in the background for any native script missing on the visitor's OS
  useEffect(() => {
    return ensureNativeScriptFonts(() => {
      clearGlyphCache();
      setFontVersion((v) => v + 1);
    });
  }, []);

  const handleViewportResize = useCallback((w: number, h: number) => {
    setViewport((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  }, []);

  const handleIntroDone = useCallback((done: boolean) => {
    setIntroDone(done);
    if (!done) {
      setHoverLang(null);
    }
  }, []);

  const grid: AsciiGrid | null = useMemo(() => {
    if (!portrait) return null;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 2;
    return buildAsciiGrid({
      portrait,
      paletteId: 'true-color',
      scriptMode: 'native',
      framing: getFraming(viewport.w),
      cellH: getCellH(viewport.w),
      brightness: 1.08,
      contrast: 1.12,
      calibration: DEFAULT_CALIBRATION,
      viewW: Math.max(300, viewport.w - 16),
      viewH: Math.max(320, viewport.h - 108),
      dpr,
    });
  }, [portrait, viewport, fontVersion]);

  const handleSpeak = useCallback((langIndex: number) => {
    const entry = SORRYS[langIndex];
    if (!entry || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(entry.text);
      u.lang = entry.langCode;
      u.rate = 0.9;
      const voices = window.speechSynthesis.getVoices();
      const base = entry.langCode.split('-')[0].toLowerCase();
      const match =
        voices.find((v) => v.lang.toLowerCase() === entry.langCode.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(base));
      if (match) u.voice = match;
      else u.text = entry.romanized;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore speech restrictions
    }
  }, []);

  const handleReplay = useCallback(() => {
    setLetterOpen(false);
    setLockedLang(null);
    setHoverLang(null);
    stageRef.current?.replay();
  }, []);

  const handleSearchSelect = useCallback((index: number, cycle = false) => {
    setLockedLang(index);
    stageRef.current?.focusLang(index, cycle);
  }, []);

  const handleSearchClear = useCallback(() => {
    setLockedLang(null);
    stageRef.current?.clearFocus();
  }, []);

  useEffect(() => {
    const isTyping = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'r') {
        handleReplay();
      } else if (k === 'b' && introDone) {
        stageRef.current?.blinkNow();
      } else if (e.key === 'Escape') {
        if (!introDone) stageRef.current?.skipIntro();
        else if (letterOpen) setLetterOpen(false);
        else if (lockedLang !== null) handleSearchClear();
        else if (zoom > 1.05) stageRef.current?.resetZoom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [introDone, letterOpen, lockedLang, zoom, handleReplay, handleSearchClear]);

  const hoverEntry = introDone && hoverLang !== null && lockedLang === null ? SORRYS[hoverLang] : null;

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-black">
      <AsciiStage
        ref={stageRef}
        grid={grid}
        loading={loading}
        error={error}
        calibration={DEFAULT_CALIBRATION}
        depthBacking={0.08}
        highlightedLang={lockedLang}
        onIntroDone={handleIntroDone}
        onZoomChange={setZoom}
        onHoverLang={setHoverLang}
        onSelectLang={(idx) => {
          setLockedLang(idx);
        }}
        onViewportResize={handleViewportResize}
      />

      {/* Whisper-minimal top bar (hidden during the cinematic intro & poetic tour) */}
      <header
        className={`fixed top-0 inset-x-0 z-20 h-12 flex items-center justify-between gap-4 px-4 sm:px-6 bg-gradient-to-b from-black/80 to-transparent text-[#F3EFEA] pointer-events-none transition-opacity duration-700 ${
          introDone && !loading ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            if (introDone) handleReplay();
          }}
          className={`font-display italic text-lg sm:text-xl font-medium tracking-tight whitespace-nowrap shrink-0 ${
            introDone ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          One Hundred Seventeen
        </a>

        <div
          className={`flex items-center gap-3 sm:gap-4 shrink-0 ${
            introDone ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {zoom > 1.05 && (
            <button
              type="button"
              onClick={() => stageRef.current?.resetZoom()}
              className="px-2 py-0.5 font-mono text-[11px] tabular-nums font-medium bg-[#D92646]/25 text-[#FF8DA1] hover:bg-[#D92646]/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Reset zoom (Esc)"
            >
              {zoom.toFixed(1)}×
            </button>
          )}

          <button
            type="button"
            onClick={() => setLetterOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8C2BC] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Letter</span>
          </button>

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8C2BC] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Replay intro (R)"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>
      </header>

      {/* Quiet language whisper tucked under top bar while hovering a phrase */}
      {introDone && !loading && !error && hoverEntry && hoverLang !== null && (
        <div className="fixed inset-x-0 top-12 z-20 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 text-xs max-w-full px-3 py-1 bg-black/60 backdrop-blur-sm text-[#EAE4DE]">
            <span
              className="font-script-stack text-[13px] font-medium truncate max-w-[160px] sm:max-w-[240px]"
              dir={hoverEntry.rtl ? 'rtl' : 'ltr'}
            >
              {hoverEntry.text}
            </span>
            {hoverEntry.romanized !== hoverEntry.text && (
              <>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="hidden sm:inline opacity-75 truncate max-w-[150px]">
                  {hoverEntry.romanized}
                </span>
              </>
            )}
            <span className="opacity-35" aria-hidden="true">·</span>
            <span className="opacity-70 whitespace-nowrap shrink-0">{hoverEntry.language}</span>
            <button
              type="button"
              onClick={() => handleSpeak(hoverLang)}
              className="p-0.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
              aria-label={`Listen to ${hoverEntry.language}`}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact language search bar revealed strictly after the full intro finishes */}
      <LanguageSearchBar
        visible={introDone && !loading && !error}
        selectedIndex={lockedLang}
        onSelect={handleSearchSelect}
        onClear={handleSearchClear}
        onSpeak={handleSpeak}
      />

      <LetterModal open={letterOpen} onClose={() => setLetterOpen(false)} />
    </div>
  );
}
