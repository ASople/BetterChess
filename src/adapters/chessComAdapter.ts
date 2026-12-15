export interface AdapterHealth {
  isChessCom: boolean;
  boardFound: boolean;
  boardSelectorMatched: string | null;
  lastCheckedAt: string;
}

export function isPlayComputerPath(pathname: string): boolean {
  return pathname.toLowerCase().startsWith('/play/computer');
}

const ALL_BOTS_REGEX = /^(все боты|all bots)$/i;
const FOOTER_OPTIONS_REGEX = /(^|\s)(опции|options|выбрать|choose|play)(\s|$)/i;

export function findAllBotsAnchor(doc: Document = document): HTMLElement | null {
  const candidates = doc.querySelectorAll<HTMLElement>('h1, h2, h3, h4, div, span, p');
  for (const el of Array.from(candidates)) {
    if (el.closest('#betterchess-shadow-host, #betterchess-inline-bots-host')) {
      continue;
    }
    const text = (el.textContent ?? '').trim();
    if (!text || text.length > 28 || !ALL_BOTS_REGEX.test(text)) {
      continue;
    }
    // Prefer the header row/container if parent has the exact same short heading text
    const parent = el.parentElement;
    if (parent && (parent.textContent ?? '').trim() === text && parent.children.length <= 2) {
      return parent;
    }
    return el;
  }
  return null;
}

export function toggleNativeBotSiblings(hostEl: HTMLElement, hide: boolean): void {
  const parent = hostEl.parentElement;
  if (!parent) return;

  if (!hide) {
    const hiddenEls = parent.querySelectorAll<HTMLElement>('[data-bc-native-hidden="1"]');
    for (const el of Array.from(hiddenEls)) {
      el.style.display = el.dataset.bcPrevDisplay ?? '';
      delete el.dataset.bcPrevDisplay;
      delete el.dataset.bcNativeHidden;
    }
    return;
  }

  let sibling = hostEl.nextElementSibling as HTMLElement | null;
  while (sibling) {
    const text = (sibling.textContent ?? '').trim();
    const isFooterBar =
      sibling.tagName.toLowerCase() === 'footer' ||
      (text.length < 120 && FOOTER_OPTIONS_REGEX.test(text) && !/\d+\s*(ботов|bots)/i.test(text));

    if (!isFooterBar && sibling.id !== 'betterchess-inline-bots-host') {
      if (sibling.dataset.bcNativeHidden !== '1') {
        sibling.dataset.bcPrevDisplay = sibling.style.display;
        sibling.dataset.bcNativeHidden = '1';
      }
      sibling.style.display = 'none';
    }
    sibling = sibling.nextElementSibling as HTMLElement | null;
  }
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
