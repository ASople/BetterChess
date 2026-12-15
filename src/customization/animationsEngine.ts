import type { AnimationsConfig } from '../types/config';

const ANIM_STYLE_ID = 'betterchess-animations-style';

export class AnimationsEngine {
  public apply(
    anim: AnimationsConfig,
    enabled: boolean,
    performanceMode: boolean,
    disableAnimations: boolean,
    doc: Document = document,
  ): void {
    if (!enabled || !anim.enabled || performanceMode || disableAnimations) {
      this.remove(doc);
      return;
    }

    let styleEl = doc.getElementById(ANIM_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = doc.createElement('style');
      styleEl.id = ANIM_STYLE_ID;
      doc.head.appendChild(styleEl);
    }

    const baseMs = Math.max(60, Math.round(180 / Math.max(0.4, anim.speed)));
    let timing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    if (anim.moveStyle === 'spring') {
      timing = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
    } else if (anim.moveStyle === 'glide') {
      timing = 'ease-in-out';
    } else if (anim.moveStyle === 'instant') {
      timing = 'linear';
    }

    const durationMs = anim.moveStyle === 'instant' ? 0 : baseMs;

    const highlightCss = anim.pieceHighlight
      ? `
        wc-chess-board .piece:hover, chess-board .piece:hover {
          transform: scale(1.06);
          filter: drop-shadow(0 0 10px rgba(139, 92, 246, 0.85));
        }
      `
      : '';

    const appearKeyframes =
      anim.appearStyle === 'pop'
        ? `
          @keyframes betterchess-pop {
            0% { transform: scale(0.76); opacity: 0.4; }
            100% { transform: scale(1); opacity: 1; }
          }
          wc-chess-board .piece, chess-board .piece {
            animation: betterchess-pop ${durationMs}ms ${timing};
          }
        `
        : '';

    styleEl.textContent = `
      wc-chess-board .piece, chess-board .piece {
        transition: transform ${durationMs}ms ${timing}, filter 160ms ease !important;
      }
      ${highlightCss}
      ${appearKeyframes}
    `;
  }

  public remove(doc: Document = document): void {
    doc.getElementById(ANIM_STYLE_ID)?.remove();
  }
}
