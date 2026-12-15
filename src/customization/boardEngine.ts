import { getMediaObjectUrl } from '../storage/mediaDb';
import type { BoardConfig, BoardPresetId } from '../types/config';

const BOARD_STYLE_ID = 'betterchess-board-style';

export interface BoardPresetPalette {
  id: BoardPresetId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  moveHighlightColor: string;
  lastMoveColor: string;
  borderGlow: boolean;
  effect: BoardConfig['effect'];
}

export const BOARD_PRESETS: BoardPresetPalette[] = [
  {
    id: 'neon',
    name: 'Neon',
    lightSquare: '#e0e7ff',
    darkSquare: '#4c1d95',
    moveHighlightColor: '#a855f7',
    lastMoveColor: 'rgba(139, 92, 246, 0.36)',
    borderGlow: true,
    effect: 'glow',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    lightSquare: '#1e293b',
    darkSquare: '#0f172a',
    moveHighlightColor: '#22d3ee',
    lastMoveColor: 'rgba(236, 72, 153, 0.36)',
    borderGlow: true,
    effect: 'scanlines',
  },
  {
    id: 'classic',
    name: 'Classic',
    lightSquare: '#eeeed2',
    darkSquare: '#769656',
    moveHighlightColor: '#facc15',
    lastMoveColor: 'rgba(250, 204, 21, 0.35)',
    borderGlow: false,
    effect: 'none',
  },
  {
    id: 'glass',
    name: 'Glass',
    lightSquare: 'rgba(241, 245, 249, 0.42)',
    darkSquare: 'rgba(30, 41, 59, 0.56)',
    moveHighlightColor: '#38bdf8',
    lastMoveColor: 'rgba(56, 189, 248, 0.34)',
    borderGlow: true,
    effect: 'glass',
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    lightSquare: '#c7d2fe',
    darkSquare: '#1e1b4b',
    moveHighlightColor: '#818cf8',
    lastMoveColor: 'rgba(99, 102, 241, 0.4)',
    borderGlow: true,
    effect: 'glow',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    lightSquare: '#f8fafc',
    darkSquare: '#cbd5e1',
    moveHighlightColor: '#3b82f6',
    lastMoveColor: 'rgba(59, 130, 246, 0.28)',
    borderGlow: false,
    effect: 'none',
  },
  {
    id: 'retro',
    name: 'Retro',
    lightSquare: '#fde68a',
    darkSquare: '#92400e',
    moveHighlightColor: '#f59e0b',
    lastMoveColor: 'rgba(245, 158, 11, 0.38)',
    borderGlow: false,
    effect: 'scanlines',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    lightSquare: '#334155',
    darkSquare: '#0f172a',
    moveHighlightColor: '#60a5fa',
    lastMoveColor: 'rgba(59, 130, 246, 0.32)',
    borderGlow: true,
    effect: 'glow',
  },
];

export class BoardEngine {
  public async apply(
    board: BoardConfig,
    enabled: boolean,
    doc: Document = document,
  ): Promise<void> {
    if (!enabled) {
      this.remove(doc);
      return;
    }

    let styleEl = doc.getElementById(BOARD_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = BOARD_STYLE_ID;
      doc.head.appendChild(styleEl);
    }

    const textureUrl = board.textureMediaId
      ? await getMediaObjectUrl(board.textureMediaId)
      : null;

    const boardOpacity = Math.max(0.2, Math.min(1, board.opacity / 100));
    const glowCss = board.borderGlow
      ? `box-shadow: 0 0 28px ${board.moveHighlightColor}55, 0 12px 36px rgba(0, 0, 0, 0.55) !important; border-radius: 10px !important;`
      : '';

    const glassCss =
      board.effect === 'glass'
        ? 'backdrop-filter: blur(8px) !important;'
        : '';

    const boardPatternCss = textureUrl
      ? `
        wc-chess-board, chess-board, wc-chess-board .board, chess-board .board {
          --theme-board-style-image: none !important;
          background-image: url("${textureUrl}") !important;
          background-size: cover !important;
          background-position: center !important;
        }
      `
      : `
        wc-chess-board, chess-board, wc-chess-board .board, chess-board .board {
          --theme-board-style-image: none !important;
          background-image: conic-gradient(
            ${board.darkSquare} 90deg,
            ${board.lightSquare} 90deg 180deg,
            ${board.darkSquare} 180deg 270deg,
            ${board.lightSquare} 270deg
          ) !important;
          background-size: 25% 25% !important;
        }
      `;

    styleEl.textContent = `
      wc-chess-board, chess-board {
        opacity: ${boardOpacity} !important;
        ${glowCss}
        ${glassCss}
      }
      ${boardPatternCss}
      wc-chess-board .highlight, chess-board .highlight {
        background-color: ${board.lastMoveColor} !important;
      }
      wc-chess-board .hint, chess-board .hint {
        background-color: ${board.moveHighlightColor} !important;
        opacity: 0.72 !important;
      }
      wc-chess-board .capture-hint, chess-board .capture-hint {
        border-color: ${board.moveHighlightColor} !important;
      }
    `;
  }

  public remove(doc: Document = document): void {
    doc.getElementById(BOARD_STYLE_ID)?.remove();
  }
}
