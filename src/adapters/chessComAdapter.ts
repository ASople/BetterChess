export interface AdapterHealth {
  isChessCom: boolean;
  boardFound: boolean;
  boardSelectorMatched: string | null;
  lastCheckedAt: string;
}

export function isPlayComputerPath(pathname: string): boolean {
  return pathname.toLowerCase().startsWith('/play/computer');
}

export const CHESS_COM_SELECTORS = {
  boardContainers: [
    'wc-chess-board',
    'chess-board',
    '.board-layout-chessboard',
    '#board-single',
    '#board-play-computer',
  ],
  layoutContainers: [
    '.board-layout-main',
    '#board-layout-main',
    '.base-layout',
    '.main-layout',
  ],
  pieceSelector: '.piece',
  legalHintSelectors: ['.hint', '.capture-hint'],
  highlightSelectors: ['.highlight'],
} as const;

export class ChessComAdapter {
  private observer: MutationObserver | null = null;
  private urlIntervalId: number | null = null;
  private debounceTimer: number | null = null;
  private lastUrl = '';

  public inspectHealth(doc: Document = document): AdapterHealth {
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const isChessCom = hostname.endsWith('chess.com');

    let boardSelectorMatched: string | null = null;
    for (const selector of CHESS_COM_SELECTORS.boardContainers) {
      try {
        if (doc.querySelector(selector)) {
          boardSelectorMatched = selector;
          break;
        }
      } catch {
        // Ignore invalid selector in non-standard environments
      }
    }

    return {
      isChessCom,
      boardFound: boardSelectorMatched !== null,
      boardSelectorMatched,
      lastCheckedAt: new Date().toISOString(),
    };
  }

  public findBoardElement(doc: Document = document): HTMLElement | null {
    for (const selector of CHESS_COM_SELECTORS.boardContainers) {
      try {
        const el = doc.querySelector<HTMLElement>(selector);
        if (el) return el;
      } catch {
        // Ignore
      }
    }
    return null;
  }

  public startObserving(onChange: () => void, doc: Document = document): void {
    this.stopObserving();
    this.lastUrl = typeof window !== 'undefined' ? window.location.href : '';

    const scheduleCallback = () => {
      if (this.debounceTimer !== null) {
        window.clearTimeout(this.debounceTimer);
      }
      this.debounceTimer = window.setTimeout(() => {
        this.debounceTimer = null;
        onChange();
      }, 180);
    };

    if (typeof MutationObserver !== 'undefined' && doc.body) {
      this.observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          for (const node of Array.from(mutation.addedNodes)) {
            if (node instanceof HTMLElement) {
              if (
                node.id?.startsWith('betterchess-') ||
                node.classList?.contains('betterchess-particle')
              ) {
                continue;
              }
              if (
                node.matches?.('wc-chess-board, chess-board, .board-layout-chessboard') ||
                node.querySelector?.('wc-chess-board, chess-board, .board-layout-chessboard')
              ) {
                scheduleCallback();
                return;
              }
            }
          }
        }
      });

      this.observer.observe(doc.body, {
        childList: true,
        subtree: true,
      });
    }

    if (typeof window !== 'undefined') {
      this.urlIntervalId = window.setInterval(() => {
        if (window.location.href !== this.lastUrl) {
          this.lastUrl = window.location.href;
          scheduleCallback();
        }
      }, 900);
    }
  }

  public stopObserving(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.urlIntervalId !== null) {
      window.clearInterval(this.urlIntervalId);
      this.urlIntervalId = null;
    }
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }
}
