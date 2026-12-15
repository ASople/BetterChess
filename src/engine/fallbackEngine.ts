import { Chess, type Move } from 'chess.js';
import type { CandidateMove, ChessEngineAdapter, SearchOptions } from './stockfishEngine';

const PIECE_VALUE: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -29000 : 29000;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const base = PIECE_VALUE[sq.type] ?? 0;
      const centerBonus = (r === 3 || r === 4) && (c === 3 || c === 4) ? 16 : 0;
      const val = base + centerBonus;
      score += sq.color === 'w' ? val : -val;
    }
  }
  return chess.turn() === 'w' ? score : -score;
}

function toUci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

export class FallbackMinimaxEngine implements ChessEngineAdapter {
  public async searchTopMoves(options: SearchOptions): Promise<CandidateMove[]> {
    const chess = new Chess(options.fen);
    const legal = chess.moves({ verbose: true });
    if (legal.length === 0) return [];

    const scored: CandidateMove[] = [];
    for (const move of legal) {
      chess.move(move);
      let score = -evaluateBoard(chess);
      // 1-ply tactical reply check to avoid hanging pieces
      if (!chess.isGameOver()) {
        const replies = chess.moves({ verbose: true });
        let bestReply = -Infinity;
        const limit = Math.min(replies.length, 18);
        for (let i = 0; i < limit; i++) {
          const rep = replies[i];
          const repHeuristic = rep.captured ? (PIECE_VALUE[rep.captured] ?? 0) : 0;
          if (repHeuristic === 0 && i > 6) continue;
          chess.move(rep);
          const evalAfter = -evaluateBoard(chess);
          chess.undo();
          if (evalAfter > bestReply) bestReply = evalAfter;
        }
        if (bestReply > -Infinity) {
          score = Math.round(score * 0.35 - bestReply * 0.65);
        }
      }
      chess.undo();

      scored.push({
        uci: toUci(move),
        scoreCp: score,
        pv: [toUci(move)],
      });
    }

    scored.sort((a, b) => b.scoreCp - a.scoreCp);
    return scored.slice(0, Math.max(1, options.multiPv));
  }

  public terminate(): void {
    // Nothing to terminate
  }
}
