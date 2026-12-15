import { Chess, type Move } from 'chess.js';
import type { BotPlayStyle } from '../types/bots';
import type { CandidateMove, ChessEngineAdapter, SearchOptions } from './stockfishEngine';

export interface EngineStrengthProfile {
  skillLevel: number;
  depth: number;
  movetimeMs: number;
  multiPv: number;
  maxDropCp: number;
}

const CENTER_SQUARES = new Set(['d4', 'e4', 'd5', 'e5', 'c4', 'f4', 'c5', 'f5']);

/**
 * Strictly maps engineStrength (1..20) to UCI parameters.
 * Never uses displayElo, keeping cosmetic rating and real strength independent.
 */
export function mapStrengthToEngineProfile(engineStrength: number): EngineStrengthProfile {
  const s = Math.max(1, Math.min(20, Math.round(engineStrength)));
  return {
    skillLevel: s,
    depth: Math.max(2, Math.min(14, Math.round(1 + s * 0.65))),
    movetimeMs: 120 + s * 45,
    multiPv: 4,
    maxDropCp: Math.max(25, (21 - s) * 28),
  };
}

function scoreMoveByStyle(move: Move, style: BotPlayStyle, chess: Chess): number {
  const isCapture = Boolean(move.captured);
  const isPromotion = Boolean(move.promotion);
  const isCastling = move.flags.includes('k') || move.flags.includes('q');
  const isCenter = CENTER_SQUARES.has(move.to);

  chess.move(move);
  const givesCheck = chess.inCheck();
  const givesMate = chess.isCheckmate();
  chess.undo();

  if (givesMate) return 5000;

  switch (style) {
    case 'Aggressive':
      return (
        (givesCheck ? 95 : 0) +
        (isCapture ? 75 : 0) +
        (isPromotion ? 110 : 0) +
        (isCenter ? 25 : 0)
      );
    case 'Tactical':
      return (
        (isCapture ? 95 : 0) +
        (givesCheck ? 85 : 0) +
        (isPromotion ? 120 : 0) +
        (move.piece === 'n' || move.piece === 'b' ? 18 : 0)
      );
    case 'Defensive':
      return (
        (isCastling ? 95 : 0) +
        (!isCapture && !givesCheck ? 35 : 0) +
        (move.piece === 'p' && !isCenter ? 15 : 0) -
        (givesCheck ? 10 : 0)
      );
    case 'Positional':
      return (
        (isCenter ? 65 : 0) +
        (isCastling ? 55 : 0) +
        (move.piece === 'n' || move.piece === 'b' ? 30 : 0) -
        (move.piece === 'q' ? 18 : 0)
      );
    case 'Fischer Style': {
      const openingE4 = move.from === 'e2' && move.to === 'e4' ? 95 : 0;
      const openSicilianOrRuy = move.to === 'b5' || move.to === 'c4' ? 35 : 0;
      return (
        openingE4 +
        openSicilianOrRuy +
        (givesCheck ? 70 : 0) +
        (isCapture ? 60 : 0) +
        (isCenter ? 55 : 0) +
        (isCastling ? 40 : 0)
      );
    }
    case 'Random':
      return Math.random() * 140;
    case 'Balanced':
    default:
      return (
        (isCenter ? 22 : 0) +
        (isCastling ? 25 : 0) +
        (givesCheck ? 20 : 0) +
        (isCapture ? 18 : 0)
      );
  }
}

export function pickStyledCandidate(
  fen: string,
  candidates: CandidateMove[],
  style: BotPlayStyle,
  engineStrength: number,
): CandidateMove | null {
  if (candidates.length === 0) return null;

  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true });
  const moveMap = new Map<string, Move>();
  for (const m of legalMoves) {
    moveMap.set(`${m.from}${m.to}${m.promotion ?? ''}`, m);
  }

  const profile = mapStrengthToEngineProfile(engineStrength);
  const bestCp = candidates[0].scoreCp;
  const maxDrop = style === 'Random' ? Math.max(180, profile.maxDropCp * 1.6) : profile.maxDropCp;

  const viable = candidates.filter((c) => bestCp - c.scoreCp <= maxDrop && moveMap.has(c.uci));
  const pool = viable.length > 0 ? viable : candidates.filter((c) => moveMap.has(c.uci));
  if (pool.length === 0) return candidates[0];

  if (style === 'Random') {
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  let bestChoice = pool[0];
  let bestCombined = -Infinity;

  for (const cand of pool) {
    const moveObj = moveMap.get(cand.uci);
    if (!moveObj) continue;
    const styleBonus = scoreMoveByStyle(moveObj, style, chess);
    const combined = cand.scoreCp + styleBonus;
    if (combined > bestCombined) {
      bestCombined = combined;
      bestChoice = cand;
    }
  }

  return bestChoice;
}

export async function selectBotMove(
  engine: ChessEngineAdapter,
  fallback: ChessEngineAdapter,
  fen: string,
  engineStrength: number,
  style: BotPlayStyle,
): Promise<{ moveUci: string; scoreCp: number; usedFallback: boolean }> {
  const profile = mapStrengthToEngineProfile(engineStrength);
  const searchOpts: SearchOptions = {
    fen,
    skillLevel: profile.skillLevel,
    depth: profile.depth,
    movetimeMs: profile.movetimeMs,
    multiPv: profile.multiPv,
    contempt: style === 'Aggressive' || style === 'Fischer Style' ? 35 : style === 'Defensive' ? -20 : 0,
  };

  let candidates: CandidateMove[] = [];
  let usedFallback = false;

  try {
    candidates = await engine.searchTopMoves(searchOpts);
  } catch {
    candidates = [];
  }

  if (candidates.length === 0) {
    usedFallback = true;
    candidates = await fallback.searchTopMoves(searchOpts);
  }

  const picked = pickStyledCandidate(fen, candidates, style, engineStrength);
  if (!picked) {
    throw new Error('No legal moves available.');
  }

  return {
    moveUci: picked.uci,
    scoreCp: picked.scoreCp,
    usedFallback,
  };
}
