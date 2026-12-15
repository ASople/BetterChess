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
const PLAY_CTA_REGEX = /^(выбрать|играть|начать|play|choose|start)$/i;

export function isSidebarPlayCtaClick(
  target: EventTarget | null,
  doc: Document = document,
): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('#betterchess-shadow-host, #betterchess-inline-bots-host')) {
    return false;
  }

  const btn = target.closest('button, [role="button"]');
  if (!btn) return false;

  const sidebar =
    doc.querySelector(
      '.board-layout-sidebar, #board-layout-sidebar, [class*="board-layout-sidebar"]',
    ) ??
    doc
      .getElementById('betterchess-inline-bots-host')
      ?.closest('aside, section, [class*="sidebar"], [class*="bot"]') ??
    null;

  if (sidebar && !sidebar.contains(btn)) {
    return false;
  }

  const label = (btn.textContent ?? '').trim();
  return PLAY_CTA_REGEX.test(label);
}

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

  const hideEl = (el: HTMLElement | null) => {
    if (!el || el.id === 'betterchess-inline-bots-host' || el.closest('#betterchess-shadow-host, #betterchess-inline-bots-host')) {
      return;
    }
    if (el.dataset.bcNativeHidden !== '1') {
      el.dataset.bcPrevDisplay = el.style.display;
      el.dataset.bcNativeHidden = '1';
    }
    el.style.display = 'none';
  };

  if (!hide) {
    const scope = hostEl.ownerDocument ?? document;
    const hiddenEls = scope.querySelectorAll<HTMLElement>('[data-bc-native-hidden="1"]');
    for (const el of Array.from(hiddenEls)) {
      el.style.display = el.dataset.bcPrevDisplay ?? '';
      delete el.dataset.bcPrevDisplay;
      delete el.dataset.bcNativeHidden;
    }
    return;
  }

  // Hide native "Все боты" / "All Bots" heading above our tabs when archive is active
  if (hostEl.previousElementSibling instanceof HTMLElement) {
    const prevText = (hostEl.previousElementSibling.textContent ?? '').trim();
    if (prevText.length <= 32 && ALL_BOTS_REGEX.test(prevText)) {
      hideEl(hostEl.previousElementSibling);
    }
  }

  // Hide native selected-bot header above the heading so only one clean hero card is shown
  const sidebar =
    parent.closest('.board-layout-sidebar, #board-layout-sidebar, [class*="board-layout-sidebar"], aside, section, [class*="sidebar"]') ??
    parent;
  const nativeHeaders = sidebar.querySelectorAll<HTMLElement>(
    '.bot-selection-header, .selected-bot-component, .bot-speech-bubble-component, [class*="selected-bot"], [class*="bot-header"]',
  );
  for (const hdr of Array.from(nativeHeaders)) {
    hideEl(hdr);
  }

  let sibling = hostEl.nextElementSibling as HTMLElement | null;
  while (sibling) {
    const text = (sibling.textContent ?? '').trim();
    const isFooterBar =
      sibling.tagName.toLowerCase() === 'footer' ||
      (text.length < 120 && FOOTER_OPTIONS_REGEX.test(text) && !/\d+\s*(ботов|bots)/i.test(text));

    if (!isFooterBar && sibling.id !== 'betterchess-inline-bots-host') {
      hideEl(sibling);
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
              if (
                typeof window !== 'undefined' &&
                isPlayComputerPath(window.location.pathname) &&
                !doc.getElementById('betterchess-inline-bots-host') &&
                findAllBotsAnchor(doc)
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

export interface ChessComStageRect {
  left: number;
  top: number;
  width: number;
  height: number;
  boardPx: number;
  gap: number;
  elementsToHide: HTMLElement[];
}

export function measureChessComStage(
  adapter: ChessComAdapter,
  doc: Document = document,
  win: Window = window,
): ChessComStageRect | null {
  const boardEl = adapter.findBoardElement(doc);
  if (!boardEl) return null;

  const boardRect = boardEl.getBoundingClientRect();
  if (boardRect.width < 260 || boardRect.height < 260) return null;

  const inlineSidebar = doc
    .getElementById('betterchess-inline-bots-host')
    ?.closest<HTMLElement>('aside, section, [class*="sidebar"]');
  const sidebarEl =
    doc.querySelector<HTMLElement>(
      '.board-layout-sidebar, #board-layout-sidebar, [class*="board-layout-sidebar"]',
    ) ??
    inlineSidebar ??
    null;

  const rawSidebarRect = sidebarEl?.getBoundingClientRect() ?? null;
  const sidebarRect =
    rawSidebarRect &&
    rawSidebarRect.width >= 200 &&
    rawSidebarRect.left >= boardRect.right - 20
      ? rawSidebarRect
      : null;

  const topBar = doc.querySelector<HTMLElement>('.board-layout-player-top');
  const bottomBar = doc.querySelector<HTMLElement>('.board-layout-player-bottom');

  const topOffset = 46;
  const bottomOffset = 48;

  const left = Math.max(0, Math.floor(boardRect.left));
  const top = Math.max(4, Math.floor(boardRect.top) - topOffset);
  const right = sidebarRect
    ? Math.min(win.innerWidth - 6, Math.ceil(sidebarRect.right))
    : Math.min(win.innerWidth - 6, Math.ceil(boardRect.right) + 380);
  const bottom = Math.min(
    win.innerHeight - 6,
    Math.max(
      Math.ceil(boardRect.bottom) + bottomOffset,
      sidebarRect ? Math.ceil(sidebarRect.bottom) : 0,
    ),
  );

  const width = Math.max(320, right - left);
  const height = Math.max(320, bottom - top);
  const boardPx = Math.min(Math.round(boardRect.width), Math.max(300, height - 108));
  const gap = sidebarRect ? Math.max(16, Math.round(sidebarRect.left - boardRect.right)) : 20;

  const elementsToHide = Array.from(
    new Set([boardEl, topBar, bottomBar, sidebarEl].filter((el): el is HTMLElement => Boolean(el))),
  );

  return {
    left,
    top,
    width,
    height,
    boardPx,
    gap,
    elementsToHide,
  };
}
