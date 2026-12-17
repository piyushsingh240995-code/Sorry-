# One Hundred Seventeen

An interactive, full-viewport typographic portrait woven from **"I'm sorry"** in **117 languages** in their native scripts, rendered directly on a high-DPI HTML5 Canvas over a pitch-black backdrop.

## Features

- **117 Native Scripts & Per-Pixel Color:** Intact native-script phrases are rasterized with per-pixel bilinear-interpolated color sampled from the portrait, subtle OLED glow, and a heavily faded underlying depth layer (`8%`).
- **On-Demand Script Font Loading:** Detects missing native script glyphs and fetches compact, exact-character Google Fonts subsets asynchronously so the canvas renders immediately without blocking.
- **Randomized Floating Intro:** On every load and replay, phrases launch in a freshly randomized order and float smoothly from scattered offsets into their resting positions with a soft settle glimmer.
- **Poetic Close-Up Tour with Real-Photo Reveals:** After the portrait assembles, a guided camera glides through five close-up beats paired with italic editorial captions:
  1. **Her Eyes** — includes a soft, synchronized natural blink
  2. **The Bindi & Tika**
  3. **Her Warmth**
  4. **Her Smile**
  5. **The Hibiscus** — lingering finale tribute

  During each close-up, only the focal region and a gentle surrounding halo smoothly bloom into the real photograph (with the exterior background kept black) before melting back into glowing "I'm sorry" phrases.
- **Scrubbable Intro Progress & Accessibility:** A minimal bottom hairline progress bar lets you scrub across the assembly and close-up tour or click **Skip** at any time. Users with `prefers-reduced-motion: reduce` jump straight into the interactive view.
- **Interactive Canvas:** Once the intro completes, the portrait unlocks full interaction:
  - Subtle eye gaze tracking and natural blinking
  - Click anywhere to send a ripple and highlight that language
  - Drag at `1×` zoom to softly scatter phrases
  - Scroll wheel, pinch, or double-click to zoom (up to `4.5×`), and drag to pan while zoomed
  - Hover whisper showing native text, romanization, language name, and audio playback via the browser's Web Speech API
- **Post-Intro Language Search & Spotlight:** A compact search bar appears after the intro, filtering all 117 languages by name, native name, romanization, or native text. Selecting a language dims the rest of the portrait, highlights every occurrence, smoothly zooms onto the clearest instance with a pulsing spotlight frame, and includes a pronunciation button. Selecting the same language again cycles through top occurrences.
- **Read-Only Letter:** Accessible from the minimal post-intro header alongside zoom reset and replay.

## Controls & Shortcuts

| Input | Action |
| --- | --- |
| Move cursor | Soft eye gaze tracking & hover language readout |
| Click canvas | Ripple effect & highlight the clicked language |
| Drag canvas (`1×`) | Scatter nearby phrases |
| Drag canvas (zoomed) / hold `Space` + drag | Pan across the portrait |
| Scroll / Pinch / Double-click | Zoom in or out (up to `4.5×`) |
| `R` | Replay intro with a fresh randomized float-in |
| `B` | Trigger a natural blink |
| `Esc` | Skip intro, close letter, clear highlighted language, or reset zoom |
| `↑` / `↓` / `Enter` / `Esc` (in search) | Navigate, select, cycle, or clear language search |

## Project Structure

```text
.
├── index.html
├── metadata.json
├── public/
│   └── assets/aistudio/          # Source portrait image
└── src/
    ├── App.tsx                   # App shell, minimal header, keyboard shortcuts & speech playback
    ├── main.tsx                  # React entry point
    ├── index.css                 # Tailwind CSS v4 styles & font stacks
    ├── components/
    │   ├── AsciiStage.tsx        # 60 FPS Canvas renderer, float-in intro, tour & interactions
    │   ├── LanguageSearchBar.tsx # Post-intro upward-dropdown language search bar
    │   └── LetterModal.tsx       # Read-only letter modal
    ├── data/
    │   └── languages.ts          # 117 "I'm sorry" entries (native text, romanization, metadata)
    └── lib/
        ├── asciiEngine.ts        # Portrait grading, glyph sprites, real-photo mask & randomization
        ├── scriptFonts.ts        # On-demand exact-character native font loader
        └── tourBeats.ts          # Poetic close-up coordinates, timing & reveal ellipse sizing
```

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **Lucide React**
- **HTML5 Canvas 2D** & **Web Speech API**

No backend server or API keys are required to run the app.

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev

# Type-check with TypeScript
npm run lint

# Build for production
npm run build

# Preview the production build locally
npm run preview
```
