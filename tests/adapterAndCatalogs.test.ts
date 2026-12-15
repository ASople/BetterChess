import { describe, expect, it } from 'vitest';
import { ChessComAdapter } from '../src/adapters/chessComAdapter';
import { FAMOUS_PLAYERS } from '../src/bots/famousPlayers';
import { LEGACY_BOTS } from '../src/bots/legacyBots';
import { getPieceSvgDataUri } from '../src/customization/pieceSvgFactory';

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
    for (const bot of LEGACY_BOTS) {
      expect(['Available', 'Archived', 'Custom Recreation']).toContain(bot.status);
      if (bot.status !== 'Available') {
        expect(bot.originalUrl).toBeUndefined();
      }
    }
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
});
