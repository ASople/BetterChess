import { describe, expect, it } from 'vitest';
import { ChessComAdapter, isPlayComputerPath } from '../src/adapters/chessComAdapter';
import { FAMOUS_PLAYERS } from '../src/bots/famousPlayers';
import { LEGACY_BOTS } from '../src/bots/legacyBots';
import { AnimationsEngine } from '../src/customization/animationsEngine';
import { BoardEngine } from '../src/customization/boardEngine';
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

  it('BoardEngine overrides wc-chess-board background directly', async () => {
    const boardEngine = new BoardEngine();
    await boardEngine.apply(DEFAULT_CONFIG.board, true, document);
    const styleEl = document.getElementById('betterchess-board-style');
    expect(styleEl?.textContent).toContain('wc-chess-board, chess-board');
    expect(styleEl?.textContent).toContain('--theme-board-style-image: none !important');
    boardEngine.remove(document);
  });

  it('generates 6 visually distinct pixel piece SVGs for Black', () => {
    const uris = ['bp', 'br', 'bn', 'bb', 'bq', 'bk'].map((c) =>
      getPieceSvgDataUri(c as 'bp', 'pixel'),
    );
    expect(new Set(uris).size).toBe(6);
  });
});
