import { useEffect } from 'react';
import { X } from 'lucide-react';

interface LetterModalProps {
  open: boolean;
  onClose: () => void;
}

const LETTER = {
  heading: "I'm truly sorry.",
  body: "Sometimes a single apology doesn't feel big enough for how much I value you. So I gathered the words from 117 languages and wove every single one of them into this portrait.\n\nSearch any language, linger on any word, and know that I mean every single one.",
  signoff: 'always, sincerely , your senpai',
};

export function LetterModal({ open, onClose }: LetterModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="letter-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0A090B] border border-white/12 p-8 sm:p-11 text-[#F3EFEA] relative max-h-[90vh] overflow-y-auto studio-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-[#9A9490] hover:text-[#F3EFEA] transition-colors cursor-pointer"
          aria-label="Close letter"
        >
          <X className="w-4 h-4" />
        </button>

        <p className="text-[11px] tracking-[0.18em] uppercase text-[#9A9490] mb-5">
          117 languages · One message
        </p>

        <h2
          id="letter-modal-title"
          className="font-display italic text-3xl sm:text-4xl font-medium tracking-tight text-[#F3EFEA] text-balance"
        >
          {LETTER.heading}
        </h2>

        <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#D0CAC4] whitespace-pre-line">
          {LETTER.body}
        </div>

        <p className="mt-8 font-display italic text-xl text-[#F05A74]">
          {LETTER.signoff}
        </p>
      </div>
    </div>
  );
}
