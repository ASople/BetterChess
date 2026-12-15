import { Chess, type Square } from 'chess.js';
import { ArrowLeft, Copy, ExternalLink, FlipHorizontal, MessageSquare, RotateCcw, Shield, Undo2 } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getPieceSvgDataUri } from '../customization/pieceSvgFactory';
import { soundEngine } from '../customization/soundEngine';
import { FallbackMinimaxEngine } from '../engine/fallbackEngine';
import { StockfishWasmEngine } from '../engine/stockfishEngine';
import { selectBotMove } from '../engine/styleSelector';
import { getMediaObjectUrl } from '../storage/mediaDb';
import type { CustomBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig, PieceCode } from '../types/config';
import {
  buildArrowGeometry,
  toggleArrowMark,
  toggleSquareMark,
  type BoardArrow,
} from '../utils/boardMarkings';

interface TrainingBoardProps {
  bot: CustomBot;
  config: BetterChessConfig;
  onRecordMatch: (record: MatchRecord) => void;
  embedded?: boolean;
  docked?: boolean;
  boardPx?: number;
  sidebarGap?: number;
  onCloseEmbedded?: () => void;
  onOpenFullTab?: () => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const TrainingBoard: React.FC<TrainingBoardProps> = ({
  bot,
  config,
  onRecordMatch,
  embedded = false,
  docked = false,
  boardPx,
  sidebarGap,
  onCloseEmbedded,
  onOpenFullTab,
}) => {
  const chessRef = useRef(new Chess());
  const dragFromRef = useRef<Square | null>(null);
  const rightDragStartRef = useRef<Square | null>(null);
  const [markedSquares, setMarkedSquares] = useState<Square[]>([]);
  const [arrows, setArrows] = useState<BoardArrow[]>([]);
  const [previewArrow, setPreviewArrow] = useState<BoardArrow | null>(null);
  const engineRef = useRef<StockfishWasmEngine | null>(null);
  const fallbackRef = useRef(new FallbackMinimaxEngine());

  const [fen, setFen] = useState(chessRef.current.fen());
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [botThinking, setBotThinking] = useState(false);
  const thinkingRef = useRef(false);
  const [engineLabel, setEngineLabel] = useState('Stockfish WASM');
  const [chatMessage, setChatMessage] = useState(bot.chatLines.onStart);
  const [chatLog, setChatLog] = useState<{ id: string; text: string; moveNum: number }[]>([
    { id: 'start', text: bot.chatLines.onStart, moveNum: 0 },
  ]);
  const quietIndexRef = useRef(0);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [pgnCopied, setPgnCopied] = useState(false);
  const [customPieces, setCustomPieces] = useState<Partial<Record<PieceCode, string>>>({});
  const matchSavedRef = useRef(false);

  useEffect(() => {
    engineRef.current = new StockfishWasmEngine();
    return () => {
      engineRef.current?.terminate();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const entries: [PieceCode, string | undefined][] = [
      ...(Object.entries(config.pieces.customWhiteMediaIds) as [PieceCode, string | undefined][]),
      ...(Object.entries(config.pieces.customBlackMediaIds) as [PieceCode, string | undefined][]),
    ];
    Promise.all(
      entries
        .filter(([, id]) => Boolean(id))
        .map(async ([code, id]) => [code, await getMediaObjectUrl(id!)] as const),
    ).then((resolved) => {
      if (!active) return;
      const map: Partial<Record<PieceCode, string>> = {};
      for (const [code, url] of resolved) {
        if (url) map[code] = url;
      }
      setCustomPieces(map);
    });
    return () => {
      active = false;
    };
  }, [config.pieces]);

  const pushBotChat = (text: string, moveNum: number) => {
    setChatMessage(text);
    setChatLog((prev) => [{ id: `${Date.now()}-${Math.random()}`, text, moveNum }, ...prev].slice(0, 8));
  };

  const startNewGame = (targetBot: CustomBot = bot) => {
    chessRef.current = new Chess();
    matchSavedRef.current = false;
    quietIndexRef.current = 0;
    const nextPlayerColor: 'w' | 'b' =
      targetBot.colorChoice === 'white'
        ? 'b'
        : targetBot.colorChoice === 'black'
          ? 'w'
          : 'w';

    setPlayerColor(nextPlayerColor);
    setFlipped(nextPlayerColor === 'b');
    setFen(chessRef.current.fen());
    setSelectedSq(null);
    setLegalTargets([]);
    setLastMove(null);
    setPendingPromo(null);
    setMarkedSquares([]);
    setArrows([]);
    setPreviewArrow(null);
    setChatMessage(targetBot.chatLines.onStart);
    setChatLog([{ id: `start-${Date.now()}`, text: targetBot.chatLines.onStart, moveNum: 0 }]);
  };

  useEffect(() => {
    startNewGame(bot);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bot.id, bot.engineStrength, bot.style, bot.colorChoice]);

  const gameState = useMemo(() => {
    const c = chessRef.current;
    if (c.isCheckmate()) {
      const winner = c.turn() === 'w' ? 'b' : 'w';
      return { over: true, winner, reason: 'Checkmate' };
    }
    if (c.isStalemate()) return { over: true, winner: 'draw', reason: 'Stalemate' };
    if (c.isThreefoldRepetition()) return { over: true, winner: 'draw', reason: 'Threefold Repetition' };
    if (c.isInsufficientMaterial()) return { over: true, winner: 'draw', reason: 'Insufficient Material' };
    if (c.isDraw()) return { over: true, winner: 'draw', reason: 'Draw' };
    return { over: false, winner: null, reason: '' };
  }, [fen]);

  useEffect(() => {
    if (!gameState.over || matchSavedRef.current) return;
    matchSavedRef.current = true;

    const result: MatchRecord['result'] =
      gameState.winner === 'draw'
        ? 'draw'
        : gameState.winner === playerColor
          ? 'win'
          : 'loss';

    if (result === 'win') pushBotChat(bot.chatLines.onLoss, chessRef.current.history().length);
    else if (result === 'loss') pushBotChat(bot.chatLines.onWin, chessRef.current.history().length);
    else pushBotChat(bot.chatLines.onDraw, chessRef.current.history().length);

    onRecordMatch({
      id: `match-${Date.now()}`,
      botId: bot.id,
      botName: bot.name,
      botDisplayElo: bot.displayElo,
      playerColor: playerColor === 'w' ? 'white' : 'black',
      result,
      reason: gameState.reason,
      movesCount: chessRef.current.history().length,
      pgn: chessRef.current.pgn(),
      playedAt: new Date().toISOString(),
    });
  }, [gameState, playerColor, bot, onRecordMatch]);

  // Bot turn execution
  useEffect(() => {
    const chess = chessRef.current;
    if (gameState.over || chess.turn() === playerColor || thinkingRef.current) return;

    let cancelled = false;
    thinkingRef.current = true;
    setBotThinking(true);

    const run = async () => {
      const engine = engineRef.current ?? fallbackRef.current;
      const result = await selectBotMove(
        engine,
        fallbackRef.current,
        chess.fen(),
        bot.engineStrength,
        bot.style,
      );
      if (cancelled) return;

      setEngineLabel(result.usedFallback ? 'Local Tactical Fallback' : 'Stockfish WASM');

      const from = result.moveUci.slice(0, 2) as Square;
      const to = result.moveUci.slice(2, 4) as Square;
      const promotion = (result.moveUci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? undefined;

      const moveObj = chess.move({ from, to, promotion });
      setFen(chess.fen());
      setLastMove({ from, to });

      const botSound = chess.isGameOver()
        ? 'gameEnd'
        : chess.inCheck()
          ? 'check'
          : moveObj.san.includes('O-O')
            ? 'castle'
            : moveObj.captured
              ? 'capture'
              : 'move';
      soundEngine.play(botSound, config.sounds);

      const moveNum = chess.history().length;
      if (chess.inCheck()) {
        pushBotChat(bot.chatLines.onCheck, moveNum);
      } else if (moveObj.captured) {
        pushBotChat(bot.chatLines.onCapture, moveNum);
      } else if (bot.chatLines.quietMoves && bot.chatLines.quietMoves.length > 0 && moveNum % 2 === 0) {
        const lines = bot.chatLines.quietMoves;
        const line = lines[quietIndexRef.current % lines.length];
        quietIndexRef.current += 1;
        pushBotChat(line, moveNum);
      }
    };

    run()
      .catch(() => {
        if (!cancelled) setChatMessage('Thinking complete.');
      })
      .finally(() => {
        thinkingRef.current = false;
        if (!cancelled) setBotThinking(false);
      });

    return () => {
      cancelled = true;
      thinkingRef.current = false;
    };
  }, [fen, playerColor, gameState.over, bot]);

  const executePlayerMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
    const chess = chessRef.current;
    try {
      const move = chess.move({ from, to, promotion });
      setFen(chess.fen());
      setSelectedSq(null);
      setLegalTargets([]);
      setLastMove({ from, to });
      setPendingPromo(null);
      setMarkedSquares([]);
      setArrows([]);
      setPreviewArrow(null);

      const playerSound = chess.isGameOver()
        ? 'gameEnd'
        : chess.inCheck()
          ? 'check'
          : move.san.includes('O-O')
            ? 'castle'
            : move.captured
              ? 'capture'
              : 'move';
      soundEngine.play(playerSound, config.sounds);

      if (move.captured && Math.random() < 0.35) {
        setChatMessage(bot.chatLines.onBlunder);
      }
    } catch {
      setSelectedSq(null);
      setLegalTargets([]);
    }
  };

  const handleSquareClick = (sq: Square) => {
    setMarkedSquares([]);
    setArrows([]);
    setPreviewArrow(null);
    const chess = chessRef.current;
    if (gameState.over || chess.turn() !== playerColor || botThinking) return;

    if (selectedSq && legalTargets.includes(sq)) {
      const piece = chess.get(selectedSq);
      const isPromo =
        piece?.type === 'p' &&
        ((piece.color === 'w' && sq[1] === '8') || (piece.color === 'b' && sq[1] === '1'));

      if (isPromo) {
        setPendingPromo({ from: selectedSq, to: sq });
      } else {
        executePlayerMove(selectedSq, sq);
      }
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === playerColor) {
      setSelectedSq(sq);
      const moves = chess.moves({ square: sq, verbose: true });
      setLegalTargets(moves.map((m) => m.to as Square));
    } else {
      setSelectedSq(null);
      setLegalTargets([]);
    }
  };

  const handleDropOnSquare = (sq: Square) => {
    const from = dragFromRef.current;
    dragFromRef.current = null;
    if (!from || from === sq) return;

    const chess = chessRef.current;
    if (gameState.over || chess.turn() !== playerColor || botThinking) return;

    const moves = chess.moves({ square: from, verbose: true });
    if (!moves.some((m) => m.to === sq)) return;

    const piece = chess.get(from);
    const isPromo =
      piece?.type === 'p' &&
      ((piece.color === 'w' && sq[1] === '8') || (piece.color === 'b' && sq[1] === '1'));

    if (isPromo) {
      setPendingPromo({ from, to: sq });
    } else {
      executePlayerMove(from, sq);
    }
  };

  const handleUndo = () => {
    if (botThinking) return;
    const chess = chessRef.current;
    chess.undo();
    if (chess.turn() !== playerColor) {
      chess.undo();
    }
    setFen(chess.fen());
    setSelectedSq(null);
    setLegalTargets([]);
    setLastMove(null);
  };

  const handleCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(chessRef.current.pgn());
      setPgnCopied(true);
      setTimeout(() => setPgnCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;
  const history = chessRef.current.history();

  const cardStyle: React.CSSProperties | undefined = docked
    ? {
        background: 'rgba(18, 20, 26, 0.44)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        borderRadius: 10,
      }
    : embedded
      ? {
          background: '#302e2b',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 10,
        }
      : undefined;

  const stripStyle: React.CSSProperties = docked
    ? {
        background: 'rgba(18, 20, 26, 0.44)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.14)',
      }
    : {
        background: embedded ? '#302e2b' : 'rgba(25, 28, 43, 0.85)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
      };

  const playerBarStyle: React.CSSProperties = docked
    ? {
        background: 'transparent',
        border: 'none',
        padding: '4px 2px',
        textShadow: '0 1px 3px rgba(0, 0, 0, 0.78)',
      }
    : {
        ...stripStyle,
        padding: '6px 10px',
      };

  const movePairs = useMemo(() => {
    const pairs: { num: number; white: string; black?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: history[i],
        black: history[i + 1],
      });
    }
    return pairs;
  }, [history]);

  const primaryBtnStyle: React.CSSProperties | undefined =
    embedded || docked
      ? {
          background: '#81b64c',
          borderColor: '#81b64c',
          color: '#ffffff',
        }
      : undefined;

  const boardOpacity = Math.max(0.25, Math.min(1, config.board.opacity / 100));

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: docked
          ? boardPx
            ? `${boardPx}px minmax(240px, 1fr)`
            : 'minmax(320px, min(580px, 60vw)) minmax(240px, 1fr)'
          : embedded
            ? 'minmax(320px, 500px) minmax(240px, 1fr)'
            : 'minmax(320px, 500px) 1fr',
        gap: docked ? (sidebarGap ?? 20) : 18,
        alignItems: 'start',
      }}
    >
      <div>
        {/* Opponent Strip above board */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 8,
            borderRadius: 8,
            ...playerBarStyle,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <img
              src={bot.avatar}
              alt={bot.name}
              style={{
                width: 36,
                height: 36,
                borderRadius: 6,
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: '#f8fafc' }}>
                {bot.name}{' '}
                <span style={{ color: '#d6d3d1', fontWeight: 600 }}>({bot.displayElo})</span>
              </div>
              {!docked && (
                <div style={{ fontSize: 10, color: '#a8a29e' }}>
                  {engineLabel} · UCI {bot.engineStrength}/20
                </div>
              )}
            </div>
          </div>
          {botThinking && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: 999,
                background: 'rgba(129, 182, 76, 0.16)',
                color: '#bef264',
                border: '1px solid rgba(129, 182, 76, 0.4)',
              }}
            >
              Thinking...
            </span>
          )}
        </div>

        <div
          onContextMenu={(e) => e.preventDefault()}
          onMouseLeave={() => {
            rightDragStartRef.current = null;
            setPreviewArrow(null);
          }}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            gridTemplateRows: 'repeat(8, 1fr)',
            borderRadius: 10,
            overflow: 'hidden',
            opacity: boardOpacity,
            border: '1px solid var(--bc-border)',
            boxShadow: config.board.borderGlow
              ? `0 0 28px ${config.board.moveHighlightColor}55`
              : '0 14px 36px rgba(0,0,0,0.45)',
          }}
        >
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, fIdx) => {
              const sq = `${file}${rank}` as Square;
              const isDark = (rIdx + fIdx) % 2 === 1;
              const isSelected = selectedSq === sq;
              const isLast = lastMove?.from === sq || lastMove?.to === sq;
              const isLegal = legalTargets.includes(sq);
              const piece = chessRef.current.get(sq);
              const pieceCode = piece ? (`${piece.color}${piece.type}` as PieceCode) : null;
              const pieceUrl = pieceCode
                ? customPieces[pieceCode] ??
                  getPieceSvgDataUri(
                    pieceCode,
                    pieceCode.startsWith('w') ? config.pieces.whiteSet : config.pieces.blackSet,
                  )
                : null;

              const bg = isSelected
                ? 'rgba(139, 92, 246, 0.55)'
                : isLast
                  ? config.board.lastMoveColor
                  : isDark
                    ? config.board.darkSquare
                    : config.board.lightSquare;

              const coordColor = isDark ? config.board.lightSquare : config.board.darkSquare;
              const isRightMarked = markedSquares.includes(sq);
              const canDrag = Boolean(
                piece && piece.color === playerColor && !gameState.over && !botThinking,
              );

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  onMouseDown={(e) => {
                    if (e.button === 2) {
                      e.preventDefault();
                      rightDragStartRef.current = sq;
                      setPreviewArrow(null);
                    }
                  }}
                  onMouseEnter={() => {
                    if (rightDragStartRef.current) {
                      setPreviewArrow(
                        rightDragStartRef.current !== sq
                          ? { from: rightDragStartRef.current, to: sq }
                          : null,
                      );
                    }
                  }}
                  onMouseUp={(e) => {
                    if (e.button === 2 && rightDragStartRef.current) {
                      const from = rightDragStartRef.current;
                      rightDragStartRef.current = null;
                      setPreviewArrow(null);
                      if (from === sq) {
                        setMarkedSquares((prev) => toggleSquareMark(prev, sq));
                      } else {
                        setArrows((prev) => toggleArrowMark(prev, from, sq));
                      }
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnSquare(sq);
                  }}
                  style={{
                    backgroundColor: bg,
                    border: 'none',
                    padding: 0,
                    margin: 0,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: canDrag ? 'grab' : 'pointer',
                  }}
                >
                  {isRightMarked && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(235, 97, 80, 0.72)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {fIdx === 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 2,
                        left: 3,
                        fontSize: 10,
                        fontWeight: 700,
                        color: coordColor,
                        opacity: 0.78,
                        pointerEvents: 'none',
                        lineHeight: 1,
                      }}
                    >
                      {rank}
                    </span>
                  )}
                  {rIdx === 7 && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 2,
                        right: 3,
                        fontSize: 10,
                        fontWeight: 700,
                        color: coordColor,
                        opacity: 0.78,
                        pointerEvents: 'none',
                        lineHeight: 1,
                      }}
                    >
                      {file}
                    </span>
                  )}
                  {isLegal && !piece && (
                    <span
                      style={{
                        width: '30%',
                        height: '30%',
                        borderRadius: '50%',
                        background: config.board.moveHighlightColor,
                        opacity: 0.78,
                      }}
                    />
                  )}
                  {isLegal && piece && (
                    <span
                      style={{
                        position: 'absolute',
                        inset: 4,
                        borderRadius: '50%',
                        border: `3px solid ${config.board.moveHighlightColor}`,
                      }}
                    />
                  )}
                  {pieceUrl && (
                    <img
                      src={pieceUrl}
                      alt={pieceCode ?? ''}
                      draggable={canDrag}
                      onDragStart={(e) => {
                        if (!canDrag) {
                          e.preventDefault();
                          return;
                        }
                        dragFromRef.current = sq;
                        setSelectedSq(sq);
                        const moves = chessRef.current.moves({ square: sq, verbose: true });
                        setLegalTargets(moves.map((m) => m.to as Square));
                      }}
                      onDragEnd={() => {
                        dragFromRef.current = null;
                      }}
                      style={{
                        width: `${config.pieces.scale}%`,
                        height: `${config.pieces.scale}%`,
                        objectFit: 'contain',
                        pointerEvents: canDrag ? 'auto' : 'none',
                        cursor: canDrag ? 'grab' : 'default',
                      }}
                    />
                  )}
                </button>
              );
            }),
          )}

          {(arrows.length > 0 || previewArrow) && (
            <svg
              viewBox="0 0 800 800"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            >
              {arrows.map((arrow) => {
                const geom = buildArrowGeometry(arrow.from, arrow.to, flipped);
                return (
                  <g key={`${arrow.from}-${arrow.to}`} opacity={0.82}>
                    <path
                      d={geom.shaftPath}
                      fill="none"
                      stroke="#ffaa00"
                      strokeWidth="22"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                    />
                    <polygon points={geom.headPoints} fill="#ffaa00" />
                  </g>
                );
              })}
              {previewArrow && (() => {
                const geom = buildArrowGeometry(previewArrow.from, previewArrow.to, flipped);
                return (
                  <g opacity={0.52}>
                    <path
                      d={geom.shaftPath}
                      fill="none"
                      stroke="#ffaa00"
                      strokeWidth="22"
                      strokeLinecap="butt"
                      strokeLinejoin="round"
                    />
                    <polygon points={geom.headPoints} fill="#ffaa00" />
                  </g>
                );
              })()}
            </svg>
          )}

          {pendingPromo && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(10, 11, 16, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                zIndex: 5,
              }}
            >
              {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                <button
                  key={promo}
                  type="button"
                  className="bc-btn bc-btn-primary"
                  style={primaryBtnStyle}
                  onClick={() => executePlayerMove(pendingPromo.from, pendingPromo.to, promo)}
                >
                  {promo.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Player Strip below board */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 8,
            borderRadius: 8,
            fontSize: 12,
            ...playerBarStyle,
          }}
        >
          <div>
            <strong style={{ color: '#f8fafc' }}>You</strong>{' '}
            <span style={{ color: '#a8a29e' }}>
              ({playerColor === 'w' ? 'White' : 'Black'})
            </span>
          </div>
          {gameState.over && (
            <span
              className="bc-pill active"
              style={
                embedded
                  ? { background: '#81b64c', color: '#fff', borderColor: '#81b64c' }
                  : undefined
              }
            >
              {gameState.reason}
            </span>
          )}
        </div>
      </div>

      <div>
        {docked && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '7px 10px',
              marginBottom: 10,
              borderRadius: 10,
              ...stripStyle,
            }}
          >
            {onCloseEmbedded ? (
              <button
                type="button"
                className="bc-btn bc-btn-sm"
                style={primaryBtnStyle}
                onClick={onCloseEmbedded}
              >
                <ArrowLeft size={13} /> Back to Bots
              </button>
            ) : (
              <span />
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, color: '#cbd5e1', fontWeight: 600 }}>
                Local Stockfish · Offline Recreation
              </span>
              {onOpenFullTab && (
                <button
                  type="button"
                  title="Open in Full Tab"
                  className="bc-btn bc-btn-sm"
                  onClick={onOpenFullTab}
                >
                  <ExternalLink size={12} />
                </button>
              )}
            </div>
          </div>
        )}

        {!embedded && (
          <div className="bc-alert info" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={15} />
            <span>
              <strong>Offline Training Mode:</strong> Stockfish runs strictly locally here — never on live Chess.com games.
            </span>
          </div>
        )}

        <div className="bc-card" style={cardStyle}>
          {embedded ? (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <img
                src={bot.avatar}
                alt={bot.name}
                style={{ width: 46, height: 46, borderRadius: 10, flexShrink: 0 }}
              />
              <div style={{ position: 'relative', flex: 1 }}>
                <div
                  style={{
                    position: 'absolute',
                    left: -6,
                    top: 12,
                    width: 0,
                    height: 0,
                    borderTop: '6px solid transparent',
                    borderBottom: '6px solid transparent',
                    borderRight: '7px solid #ffffff',
                  }}
                />
                <div
                  style={{
                    background: '#ffffff',
                    color: '#262421',
                    borderRadius: 8,
                    padding: '8px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: 1.35,
                  }}
                >
                  {chatMessage}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img src={bot.avatar} alt={bot.name} style={{ width: 52, height: 52, borderRadius: 12 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{bot.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--bc-text-muted)' }}>
                    Display Rating: {bot.displayElo} · UCI Level {bot.engineStrength}/20 · {bot.style}
                  </div>
                  <div style={{ fontSize: 11, color: '#a5b4fc', marginTop: 2 }}>
                    Engine: {engineLabel} {botThinking ? '· Thinking...' : ''}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--bc-bg)',
                  border: '1px solid var(--bc-border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <MessageSquare size={14} color="var(--bc-purple)" />
                <span>{chatMessage}</span>
              </div>
            </>
          )}

          {chatLog.length > 1 && (
            <div
              style={{
                marginTop: 8,
                maxHeight: 74,
                overflowY: 'auto',
                fontSize: 11,
                color: 'var(--bc-text-muted)',
                paddingLeft: 4,
              }}
            >
              {chatLog.slice(1).map((entry) => (
                <div key={entry.id} style={{ marginBottom: 2 }}>
                  <span>#{entry.moveNum}: </span>
                  <span>{entry.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bc-card" style={cardStyle}>
          <div className="bc-card-title">
            <span>Controls</span>
            {gameState.over && (
              <span
                className="bc-pill active"
                style={
                  embedded
                    ? { background: '#81b64c', color: '#fff', borderColor: '#81b64c' }
                    : undefined
                }
              >
                {gameState.reason}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="bc-btn bc-btn-primary bc-btn-sm"
              style={primaryBtnStyle}
              onClick={() => startNewGame(bot)}
            >
              <RotateCcw size={13} /> New Game
            </button>
            <button className="bc-btn bc-btn-sm" onClick={handleUndo} disabled={botThinking}>
              <Undo2 size={13} /> Undo
            </button>
            <button className="bc-btn bc-btn-sm" onClick={() => setFlipped((f) => !f)}>
              <FlipHorizontal size={13} /> Flip Board
            </button>
            <button className="bc-btn bc-btn-sm" onClick={handleCopyPgn}>
              <Copy size={13} /> {pgnCopied ? 'Copied PGN!' : 'Copy PGN'}
            </button>
            {onCloseEmbedded && (
              <button className="bc-btn bc-btn-sm" onClick={onCloseEmbedded}>
                <ArrowLeft size={13} /> Back to Bots
              </button>
            )}
          </div>
        </div>

        <div className="bc-card" style={cardStyle}>
          <div className="bc-card-title">Moves ({history.length})</div>
          <div
            style={{
              maxHeight: 160,
              overflowY: 'auto',
              fontSize: 12,
              color: 'var(--bc-text-muted)',
            }}
          >
            {movePairs.length === 0 ? (
              <span>Make your first move on the board.</span>
            ) : (
              movePairs.map((pair, idx) => (
                <div
                  key={pair.num}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '32px 1fr 1fr',
                    gap: 6,
                    padding: '3px 6px',
                    borderRadius: 4,
                    background: idx % 2 === 1 ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
                  }}
                >
                  <span style={{ color: '#a8a29e' }}>{pair.num}.</span>
                  <strong style={{ color: 'var(--bc-text)' }}>{pair.white}</strong>
                  <strong style={{ color: 'var(--bc-text)' }}>{pair.black ?? ''}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
