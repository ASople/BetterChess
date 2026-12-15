# BetterChess — Your Chess. Your Rules. Your Style.

<p align="center">
  <img src="public/icons/icon128.png" alt="BetterChess Logo" width="96" height="96">
</p>

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-8B5CF6?logo=googlechrome&logoColor=white)](public/manifest.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](LICENSE)

**BetterChess** is a modular Chrome Extension (Manifest V3) built with TypeScript, React, Vite, IndexedDB, `chess.js`, and Stockfish WASM for deep visual customization of **Chess.com** and offline local bot training.

---

## Screenshots

<p align="center">
  <img src="assets/screenshot-studio.png" alt="BetterChess Customization Studio & Themes Library" width="760">
</p>

---

## Key Features

### 1. Live Chess.com Visual Customization (9-Section Sidebar Panel)
- **Home:** Instant Master On/Off toggle, active theme badge, live interactive 8x8 board preview, installed themes counter, recent edits, and quick jumps.
- **Background:** Upload local images (`PNG`, `JPEG`, `WEBP`, `GIF`) or muted looping videos (`MP4`, `WebM`) stored locally in **IndexedDB** (never uploaded or synced). Tune scale, X/Y position, brightness, blur, dim overlay, opacity, and auto-pause on hidden tabs.
- **Custom Board:** 8 built-in presets (`Neon`, `Cyberpunk`, `Classic`, `Glass`, `Galaxy`, `Minimal`, `Retro`, `Midnight`), custom light/dark square pickers, uploaded board textures, opacity, glow/glass/scanline effects, and custom move highlights.
- **Custom Pieces:** 7 original SVG piece sets (`Classic`, `Neon`, `Cyberpunk`, `Glass`, `Pixel`, `Minimal`, `Royal`) with independent White/Black selection, piece scale, glow/shadow effects, and custom sanitized SVG/PNG upload per piece.
- **Animated Pieces:** Smooth/Spring/Glide/Instant movement curves, appear animations, hover highlights, capture effects, speed multiplier, and one-click disable for low-end PCs.
- **Themes Library:** 8 full themes (`Cyberpunk`, `Neon Purple`, `Midnight`, `Galaxy`, `Glass`, `Retro Chess`, `Minimal White`, `Dark Royal`), live preview bar, custom theme creation, and JSON import/export.
- **Settings:** Auto-apply, Performance Mode, full configuration backup/restore, IndexedDB usage tracker & media cleanup.

### 2. Offline Stockfish Training Arena, Legacy Bots & Famous Players
- **Fair-Play Architecture:** Stockfish WASM runs **strictly inside the isolated extension page (`arena.html`)** — it is **never** bundled into the `chess.com` content script (`dist/content.js`).
- **Custom Bots:** Create, edit, duplicate, delete, import, and export custom bots. **Display Rating** (cosmetic label, e.g. `1–4000`) is strictly separated from **Real Engine Strength** (`UCI Skill Level 1–20`).
- **7 Play Styles:** `Aggressive`, `Defensive`, `Balanced`, `Positional`, `Random`, `Tactical`, and **`Fischer Style`** (classic `1.e4` opening preference + high contempt + tactical/central piece activity scoring).
- **Famous Players:** Fan-made Stockfish reconstructions inspired by **Bobby Fischer** (`Fischer Style`), **Garry Kasparov**, **Magnus Carlsen**, **Mikhail Tal**, and **Anatoly Karpov** with adjustable strength.
- **Legacy Bots Catalog:** Honest archive of classic and seasonal Chess.com bots (`Available`, `Archived`, `Custom Recreation`) with search, year/category filters, and local training recreations.

---

## Installation (Chrome Developer Mode)

1. Build the extension (or use the prebuilt `dist/` folder):
   ```powershell
   npm install
   npm run build
   ```
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `BetterChess/dist` folder.
5. Visit `https://www.chess.com` to see the floating **BetterChess** button, or click the BetterChess extension icon in the Chrome toolbar to open the **Training Arena & Customization Studio**.

---

## Development & Testing

```powershell
# TypeScript strict check
npm run typecheck

# Run Vitest unit tests
npm test

# Build production Manifest V3 bundle (popup, arena, background, content.js)
npm run build
```

---

## Project Structure

```text
BetterChess/
├── public/
│   ├── manifest.json            # Chrome Extensions Manifest V3
│   ├── icons/                   # 16, 32, 48, 128 px BetterChess icons
│   └── engine/                  # stockfish.js + stockfish.wasm
├── src/
│   ├── adapters/                # Isolated Chess.com DOM selector adapter & MutationObserver
│   ├── arena/                   # Standalone Training Arena & Studio page
│   ├── background/              # MV3 Service Worker
│   ├── bots/                    # Legacy Bots, Famous Players, Presets & SVG Avatars
│   ├── components/              # BetterChessPanel, LiveBoardPreview, TrainingBoard & 9 sections
│   ├── content/                 # Shadow DOM overlay mounted on chess.com (no Stockfish)
│   ├── customization/           # Background, Board, Pieces, Animations & StyleManager
│   ├── engine/                  # StockfishWasmEngine, FallbackMinimaxEngine & styleSelector
│   ├── popup/                   # Toolbar extension popup
│   ├── storage/                 # chrome.storage.local wrapper & IndexedDB media store
│   ├── styles/                  # Dark obsidian & violet/blue design system
│   ├── themes/                  # 8 built-in full themes
│   ├── types/                   # TypeScript interfaces
│   └── utils/                   # File validation, SVG XSS sanitizer & JSON import/export
├── tests/                       # Vitest test suites
├── vite.config.ts               # Multi-page extension build
└── vite.content.config.ts       # Self-contained IIFE content script build
```

---

## Honest Technical Notes & Limitations

- **Chess.com DOM Updates:** Chess.com occasionally updates its DOM classes/custom elements. All selectors live in `src/adapters/chessComAdapter.ts` with safe fallbacks so BetterChess never breaks site gameplay if a selector changes.
- **Archived Legacy Bots:** Historical server-only Chess.com event bots cannot be restored from private APIs; BetterChess transparently marks them as `Archived` or `Custom Recreation` and offers local Stockfish recreations in the Training Arena.

---

## Roadmap

- Community theme sharing format & pack validation
- Additional animated SVG piece sets
- Opening book selector for Custom Bots

---

## License

MIT License — see [LICENSE](LICENSE). Built with TypeScript, React, Vite, `chess.js`, and `stockfish.js`.
