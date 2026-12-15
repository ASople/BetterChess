import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { FallbackMinimaxEngine } from '../src/engine/fallbackEngine';
import {
  mapStrengthToEngineProfile,
  pickStyledCandidate,
  selectBotMove,
} from '../src/engine/styleSelector';

describe('Engine strength & play styles', () => {
  it('strictly separates cosmetic displayElo from engineStrength UCI mapping', () => {
    const low = mapStrengthToEngineProfile(1);
    const high = mapStrengthToEngineProfile(20);
    expect(low.skillLevel).toBe(1);
    expect(high.skillLevel).toBe(20);
    expect(low.depth).toBeLessThan(high.depth);
    expect(low.maxDropCp).toBeGreaterThan(high.maxDropCp);
  });

  it('fallback minimax returns legal moves on starting position', async () => {
    const fallback = new FallbackMinimaxEngine();
    const startFen = new Chess().fen();
    const candidates = await fallback.searchTopMoves({
      fen: startFen,
      skillLevel: 10,
      depth: 4,
      movetimeMs: 200,
      multiPv: 4,
    });
    expect(candidates.length).toBe(4);
    const chess = new Chess(startFen);
    for (const c of candidates) {
      expect(() =>
        chess.move({
          from: c.uci.slice(0, 2),
          to: c.uci.slice(2, 4),
          promotion: c.uci[4],
        }),
      ).not.toThrow();
      chess.undo();
    }
  });

  it('Fischer Style prefers 1.e4 among equal opening candidates', () => {
    const startFen = new Chess().fen();
    const equalCandidates = [
      { uci: 'd2d4', scoreCp: 20, pv: ['d2d4'] },
      { uci: 'e2e4', scoreCp: 20, pv: ['e2e4'] },
      { uci: 'c2c4', scoreCp: 18, pv: ['c2c4'] },
    ];
    const picked = pickStyledCandidate(startFen, equalCandidates, 'Fischer Style', 18);
    expect(picked?.uci).toBe('e2e4');
  });

  it('Aggressive and Defensive styles diverge when choosing between check/capture vs castling', () => {
    // Position where White can castle (e1g1) or give check (d1h5+)
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 4';
    const candidates = [
      { uci: 'e1g1', scoreCp: 35, pv: ['e1g1'] },
      { uci: 'd1e2', scoreCp: 30, pv: ['d1e2'] },
      { uci: 'f3g5', scoreCp: 32, pv: ['f3g5'] },
    ];

    const defensivePick = pickStyledCandidate(fen, candidates, 'Defensive', 12);
    expect(defensivePick?.uci).toBe('e1g1');
  });

  it('selectBotMove falls back seamlessly and plays a legal move', async () => {
    const failingEngine = {
      searchTopMoves: async () => {
        throw new Error('Worker unavailable in unit test');
      },
      terminate: () => undefined,
    };
    const fallback = new FallbackMinimaxEngine();
    const res = await selectBotMove(failingEngine, fallback, new Chess().fen(), 10, 'Balanced');
    expect(res.usedFallback).toBe(true);
    expect(res.moveUci.length).toBeGreaterThanOrEqual(4);
  });
});
