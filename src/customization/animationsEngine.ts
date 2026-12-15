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
    const durationMs = anim.moveStyle === 'instant' ? 0 : baseMs;

    // Never override `transform` on `.piece` because Chess.com positions pieces using `transform: translate(X%, Y%)`.
    const highlightCss = anim.pieceHighlight
      ? `
        wc-chess-board .piece:hover, chess-board .piece:hover {
          filter: brightness(1.18) drop-shadow(0 0 10px rgba(139, 92, 246, 0.9)) !important;
        }
      `
      : '';

    const appearKeyframes =
      anim.appearStyle === 'pop' || anim.appearStyle === 'fade'
        ? `
          @keyframes betterchess-pop {
            0% { opacity: 0.45; filter: brightness(1.25); }
            100% { opacity: 1; filter: brightness(1); }
          }
          wc-chess-board .piece, chess-board .piece {
            animation: betterchess-pop ${durationMs}ms ease;
          }
        `
        : '';

    styleEl.textContent = `
      wc-chess-board .piece, chess-board .piece {
        transition: filter 160ms ease, opacity ${durationMs}ms ease !important;
      }
      ${highlightCss}
      ${appearKeyframes}
    `;
  }

  public remove(doc: Document = document): void {
    doc.getElementById(ANIM_STYLE_ID)?.remove();
  }
}
