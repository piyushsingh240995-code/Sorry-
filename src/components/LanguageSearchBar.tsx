import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Volume2, X } from 'lucide-react';
import { SORRYS } from '../data/languages';

interface LanguageSearchBarProps {
  visible: boolean;
  selectedIndex: number | null;
  onSelect: (index: number, cycle?: boolean) => void;
  onClear: () => void;
  onSpeak: (index: number) => void;
}

export function LanguageSearchBar({
  visible,
  selectedIndex,
  onSelect,
  onClear,
  onSpeak,
}: LanguageSearchBarProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevSelectedRef = useRef<number | null>(selectedIndex);

  const selected = selectedIndex !== null ? SORRYS[selectedIndex] : null;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const starts: number[] = [];
    const contains: number[] = [];
    for (let i = 0; i < SORRYS.length; i++) {
      const e = SORRYS[i];
      const lang = e.language.toLowerCase();
      const nat = e.nativeName.toLowerCase();
      const rom = e.romanized.toLowerCase();
      const txt = e.text.toLowerCase();
      if (lang.startsWith(q) || nat.startsWith(q) || rom.startsWith(q)) {
        starts.push(i);
      } else if (lang.includes(q) || nat.includes(q) || rom.includes(q) || txt.includes(q)) {
        contains.push(i);
      }
    }
    return [...starts, ...contains].slice(0, 6);
  }, [query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setOpen(false);
    }
  }, [visible]);

  useEffect(() => {
    if (prevSelectedRef.current !== selectedIndex) {
      prevSelectedRef.current = selectedIndex;
      if (document.activeElement !== inputRef.current) {
        if (selectedIndex === null) {
          setQuery('');
        } else {
          const lang = SORRYS[selectedIndex]?.language ?? '';
          if (query && lang !== query) {
            setQuery(lang);
          }
        }
      }
    }
  }, [selectedIndex, query]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const pick = (index: number) => {
    const entry = SORRYS[index];
    if (!entry) return;
    setQuery(entry.language);
    setOpen(false);
    onSelect(index, selectedIndex === index);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setQuery('');
    setOpen(false);
    onClear();
    inputRef.current?.focus();
  };

  return (
    <div
      ref={wrapRef}
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(320px,calc(100vw-32px))] transition-all duration-700 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-3 pointer-events-none'
      }`}
    >
      {/* Matching language suggestions floating upward */}
      {open && query.trim().length > 0 && (
        <div
          className="absolute bottom-full inset-x-0 mb-1.5 bg-[#0A090C]/95 backdrop-blur-xl border border-white/14 overflow-hidden"
          role="listbox"
          aria-label="Matching languages"
        >
          {matches.length === 0 ? (
            <p className="px-3.5 py-2.5 text-[11px] text-[#8E8883]">
              No matching language found
            </p>
          ) : (
            matches.map((idx, pos) => {
              const entry = SORRYS[idx];
              const isActive = pos === activeIdx;
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIdx(pos)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(idx);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors cursor-pointer ${
                    isActive ? 'bg-white/10 text-white' : 'text-[#D0CAC4] hover:bg-white/6'
                  }`}
                >
                  <span className="text-xs font-medium whitespace-nowrap shrink-0">
                    {entry.language}
                  </span>
                  <span
                    className="font-script-stack text-xs text-[#F05A74] truncate"
                    dir={entry.rtl ? 'rtl' : 'ltr'}
                  >
                    {entry.text}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Selected language phrase whisper tucked neatly above the search bar */}
      {selected && !open && (
        <div className="mb-1.5 flex justify-center">
          <div className="inline-flex items-center justify-center gap-2 max-w-full px-2.5 py-1 bg-black/65 backdrop-blur-sm text-xs text-[#EAE4DE]">
            <span
              className="font-script-stack text-[14px] font-medium text-[#FF8DA1] truncate max-w-[160px]"
              dir={selected.rtl ? 'rtl' : 'ltr'}
            >
              {selected.text}
            </span>
            {query.trim().toLowerCase() !== selected.language.toLowerCase() && (
              <>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="text-[11px] text-[#C8C2BC] whitespace-nowrap shrink-0">
                  {selected.language}
                </span>
              </>
            )}
            {selected.romanized !== selected.text && (
              <>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="text-[11px] text-[#A8A29C] truncate max-w-[110px]">
                  {selected.romanized}
                </span>
              </>
            )}
            <button
              type="button"
              onClick={() => onSpeak(selectedIndex!)}
              className="p-0.5 text-white/60 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label={`Listen to ${selected.language}`}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact hairline search input */}
      <div className="flex items-center gap-2 px-3 h-9 bg-[#09080B]/85 backdrop-blur-md border border-white/15 focus-within:border-[#F05A74]/70 transition-colors">
        <Search className="w-3.5 h-3.5 text-white/45 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setOpen(true);
            if (!val.trim() && selectedIndex !== null) {
              onClear();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && matches.length > 0) {
              e.preventDefault();
              setOpen(true);
              setActiveIdx((i) => (i + 1) % matches.length);
            } else if (e.key === 'ArrowUp' && matches.length > 0) {
              e.preventDefault();
              setOpen(true);
              setActiveIdx((i) => (i - 1 + matches.length) % matches.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (matches.length > 0) {
                pick(matches[activeIdx] ?? matches[0]);
              }
            } else if (e.key === 'Escape') {
              setOpen(false);
              if (query || selectedIndex !== null) handleClear();
              inputRef.current?.blur();
            }
          }}
          placeholder="Search a language…"
          aria-label="Search a language to find its phrase on the portrait"
          className="flex-1 min-w-0 bg-transparent text-xs text-[#F3EFEA] placeholder:text-white/38 focus:outline-none"
        />
        {(query || selectedIndex !== null) && (
          <button
            type="button"
            onClick={handleClear}
            className="p-0.5 text-white/45 hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label="Clear language search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
