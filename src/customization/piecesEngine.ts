import { getMediaObjectUrl } from '../storage/mediaDb';
import type { PieceCode, PiecesConfig } from '../types/config';
import { getPieceSvgDataUri } from './pieceSvgFactory';

const PIECES_STYLE_ID = 'betterchess-pieces-style';

export const ALL_PIECE_CODES: PieceCode[] = [
  'wp',
  'wn',
  'wb',
  'wr',
  'wq',
  'wk',
  'bp',
  'bn',
  'bb',
  'br',
  'bq',
  'bk',
];

export class PiecesEngine {
  public async resolvePieceImageUrl(
    piece: PieceCode,
    pieces: PiecesConfig,
  ): Promise<string> {
    const isWhite = piece.startsWith('w');
    const customId = isWhite
      ? pieces.customWhiteMediaIds[piece]
      : pieces.customBlackMediaIds[piece];

    if (customId) {
      const customUrl = await getMediaObjectUrl(customId);
      if (customUrl) return customUrl;
    }

    const setId = isWhite ? pieces.whiteSet : pieces.blackSet;
    return getPieceSvgDataUri(piece, setId);
  }

  public async apply(
    pieces: PiecesConfig,
    enabled: boolean,
    doc: Document = document,
  ): Promise<void> {
    if (!enabled) {
      this.remove(doc);
      return;
    }

    let styleEl = doc.getElementById(PIECES_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = PIECES_STYLE_ID;
      doc.head.appendChild(styleEl);
    }

    const rules: string[] = [];
    for (const code of ALL_PIECE_CODES) {
      const url = await this.resolvePieceImageUrl(code, pieces);
      rules.push(`
        wc-chess-board .piece.${code}, chess-board .piece.${code} {
          background-image: url("${url}") !important;
          background-size: ${pieces.scale}% !important;
          background-position: center !important;
          background-repeat: no-repeat !important;
        }
      `);
    }

    let filterCss = '';
    if (pieces.effect === 'glow') {
      filterCss = 'filter: drop-shadow(0 0 8px rgba(139, 92, 246, 0.75)) !important;';
    } else if (pieces.effect === 'neon-outline') {
      filterCss = 'filter: drop-shadow(0 0 4px rgba(56, 189, 248, 0.9)) !important;';
    } else if (pieces.effect === 'drop-shadow') {
      filterCss = 'filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.7)) !important;';
    }

    styleEl.textContent = `
      ${rules.join('\n')}
      wc-chess-board .piece, chess-board .piece {
        ${filterCss}
      }
    `;
  }

  public remove(doc: Document = document): void {
    doc.getElementById(PIECES_STYLE_ID)?.remove();
  }
}
