import { describe, expect, it } from 'vitest';
import manifest from '../public/manifest.json';
import {
  ChessComAdapter,
  findAllBotsAnchor,
  isPlayComputerPath,
  isSidebarPlayCtaClick,
  measureChessComStage,
  toggleNativeBotSiblings,
} from '../src/adapters/chessComAdapter';
import { FAMOUS_PLAYERS } from '../src/bots/famousPlayers';
import { groupLegacyBotsByPack, LEGACY_BOTS } from '../src/bots/legacyBots';
import { AnimationsEngine } from '../src/customization/animationsEngine';
import { BoardEngine, buildCheckerboardSvgDataUri } from '../src/customization/boardEngine';
import { getPieceSvgDataUri } from '../src/customization/pieceSvgFactory';
import { DEFAULT_CONFIG } from '../src/storage/chromeStorage';

describe('Chess.com Adapter, Piece SVGs & Bot Catalogs', () => {
  it('handles missing Chess.com DOM elements gracefully without throwing', () => {
    const adapter = new ChessComAdapter();
    const health = adapter.inspectHealth(document);
    expect(health.boardFound).toBe(false);
    expect(adapter.findBoardElement(document)).toBeNull();
  });

  it('generates SVG data URIs for all 7 piece sets', () => {
    const sets = ['classic', 'neon', 'cyberpunk', 'glass', 'pixel', 'minimal', 'royal'] as const;
    for (const s of sets) {
      const uri = getPieceSvgDataUri('wq', s);
      expect(uri.startsWith('data:image/svg+xml;utf8,')).toBe(true);
    }
  });

  it('includes honest statuses on Legacy Bots and originalUrl only when Available', () => {
    expect(LEGACY_BOTS.length).toBeGreaterThanOrEqual(12);
    for (const bot of LEGACY_BOTS) {
      expect(['Available', 'Archived', 'Custom Recreation']).toContain(bot.status);
      if (bot.status !== 'Available') {
        expect(bot.originalUrl).toBeUndefined();
      }
    }
  });

  it('detects /play/computer paths accurately for UI shelf mounting', () => {
    expect(isPlayComputerPath('/play/computer')).toBe(true);
    expect(isPlayComputerPath('/play/computer/Martin')).toBe(true);
    expect(isPlayComputerPath('/play/online')).toBe(false);
  });

  it('finds Russian and English All Bots headings and toggles siblings safely', () => {
    document.body.innerHTML = `
      <div id="bot-sidebar">
        <div id="heading"><span>Все боты</span></div>
        <div id="group-1">Новичок в шахматах 5 ботов</div>
        <div id="group-2">Начинающий 15 ботов</div>
        <div id="footer-options">Опции</div>
      </div>
    `;
    const anchor = findAllBotsAnchor(document);
    expect(anchor?.id).toBe('heading');

    const host = document.createElement('div');
    host.id = 'betterchess-inline-bots-host';
    anchor!.insertAdjacentElement('afterend', host);

    toggleNativeBotSiblings(host, true);
    expect(document.getElementById('group-1')?.style.display).toBe('none');
    expect(document.getElementById('group-2')?.style.display).toBe('none');
    expect(document.getElementById('footer-options')?.style.display).not.toBe('none');

    toggleNativeBotSiblings(host, false);
    expect(document.getElementById('group-1')?.style.display).toBe('');
    document.body.innerHTML = '';
  });

  it('groups 2023 bots into Cat Bots pack with Mittens multi-line dialogue', () => {
    const bots2023 = LEGACY_BOTS.filter((b) => b.year === 2023);
    const packs = groupLegacyBotsByPack(bots2023);
    const catPack = packs.find((p) => p.packName === 'Cat Bots');
    expect(catPack).toBeDefined();
    const mittens = catPack?.bots.find((b) => b.name === 'Mittens');
    expect(mittens).toBeDefined();
    expect(mittens?.recreationBot.chatLines.quietMoves?.length).toBeGreaterThanOrEqual(4);
  });

  it('includes all 5 Famous Players with Bobby Fischer using Fischer Style', () => {
    const names = FAMOUS_PLAYERS.map((p) => p.name);
    expect(names).toEqual([
      'Bobby Fischer',
      'Garry Kasparov',
      'Magnus Carlsen',
      'Mikhail Tal',
      'Anatoly Karpov',
    ]);
    const fischer = FAMOUS_PLAYERS.find((p) => p.name === 'Bobby Fischer');
    expect(fischer?.style).toBe('Fischer Style');
  });

  it('AnimationsEngine never overrides CSS transform on Chess.com pieces', () => {
    const engine = new AnimationsEngine();
    engine.apply(DEFAULT_CONFIG.animations, true, false, false, document);
    const styleEl = document.getElementById('betterchess-animations-style');
    expect(styleEl?.textContent).toBeTruthy();
    expect(styleEl?.textContent).not.toContain('transform:');
    expect(styleEl?.textContent).not.toContain('transform ');
    engine.remove(document);
  });

  it('BoardEngine overrides wc-chess-board background directly with 8x8 SVG', async () => {
    const boardEngine = new BoardEngine();
    await boardEngine.apply(DEFAULT_CONFIG.board, true, document);
    const styleEl = document.getElementById('betterchess-board-style');
    expect(styleEl?.textContent).toContain('wc-chess-board, chess-board');
    expect(styleEl?.textContent).toContain('--theme-board-style-image: none !important');
    expect(styleEl?.textContent).toContain('data:image/svg+xml;utf8,');
    expect(styleEl?.textContent).toContain('background-size: 100% 100% !important');
    expect(styleEl?.textContent).toContain('background-repeat: no-repeat !important');
    boardEngine.remove(document);
  });

  it('buildCheckerboardSvgDataUri renders all 64 squares inside an 8x8 SVG', () => {
    const uri = buildCheckerboardSvgDataUri('#e0e7ff', '#4c1d95');
    const decoded = decodeURIComponent(uri.replace('data:image/svg+xml;utf8,', ''));
    const rectCount = (decoded.match(/<rect\s/g) ?? []).length;
    expect(rectCount).toBe(64);
  });

  it('measureChessComStage returns null when board is missing or too small', () => {
    const adapter = new ChessComAdapter();
    expect(measureChessComStage(adapter, document, window)).toBeNull();
    const tiny = document.createElement('wc-chess-board');
    document.body.appendChild(tiny);
    expect(measureChessComStage(adapter, document, window)).toBeNull();
    tiny.remove();
  });

  it('isSidebarPlayCtaClick detects native Play/Выбрать CTA only inside Chess.com sidebar', () => {
    document.body.innerHTML = `
      <div class="board-layout-sidebar">
        <div id="betterchess-inline-bots-host">
          <button id="bc-play">Play</button>
        </div>
        <button id="native-choose">Выбрать</button>
        <button id="native-play-ru">Играть</button>
        <button id="native-play-en">Play</button>
        <button id="native-opts">Опции</button>
      </div>
      <button id="outside-play">Play</button>
    `;
    expect(isSidebarPlayCtaClick(document.getElementById('native-choose'), document)).toBe(true);
    expect(isSidebarPlayCtaClick(document.getElementById('native-play-ru'), document)).toBe(true);
    expect(isSidebarPlayCtaClick(document.getElementById('native-play-en'), document)).toBe(true);
    expect(isSidebarPlayCtaClick(document.getElementById('native-opts'), document)).toBe(false);
    expect(isSidebarPlayCtaClick(document.getElementById('outside-play'), document)).toBe(false);
    expect(isSidebarPlayCtaClick(document.getElementById('bc-play'), document)).toBe(false);
    document.body.innerHTML = '';
  });

  it('measureChessComStage clamps boardPx to fit viewport height', () => {
    const adapter = new ChessComAdapter();
    const board = document.createElement('wc-chess-board');
    board.getBoundingClientRect = () =>
      ({
        left: 200,
        top: 60,
        right: 900,
        bottom: 760,
        width: 700,
        height: 700,
      }) as DOMRect;
    document.body.appendChild(board);

    const fakeWin = { innerWidth: 1400, innerHeight: 600 } as Window;
    const rect = measureChessComStage(adapter, document, fakeWin);
    expect(rect).not.toBeNull();
    expect(rect!.boardPx).toBeLessThanOrEqual(rect!.height - 108);
    board.remove();
  });

  it('generates 6 visually distinct pixel piece SVGs for Black', () => {
    const uris = ['bp', 'br', 'bn', 'bb', 'bq', 'bk'].map((c) =>
      getPieceSvgDataUri(c as 'bp', 'pixel'),
    );
    expect(new Set(uris).size).toBe(6);
  });

  it('gives all 5 Cat Bots unique illustrated SVG data URIs', () => {
    const catBots = LEGACY_BOTS.filter((b) => b.packName === 'Cat Bots');
    expect(catBots.length).toBe(5);
    for (const bot of catBots) {
      expect(bot.avatar.startsWith('data:image/svg+xml;utf8,')).toBe(true);
    }
    expect(new Set(catBots.map((b) => b.avatar)).size).toBe(5);
  });

  it('strictly rejects non-computer paths in isPlayComputerPath', () => {
    expect(isPlayComputerPath('/play/online')).toBe(false);
    expect(isPlayComputerPath('/game/live/12345')).toBe(false);
    expect(isPlayComputerPath('/puzzles')).toBe(false);
  });

  it('scopes web_accessible_resources in manifest.json strictly to chess.com', () => {
    const war = manifest.web_accessible_resources[0];
    expect(war.resources).toEqual(
      expect.arrayContaining(['arena.html', 'assets/*', 'engine/*']),
    );
    expect(war.matches).toEqual(['https://*.chess.com/*']);
  });
});
