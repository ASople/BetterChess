import React, { useEffect, useState } from 'react';
import { getPieceSvgDataUri } from '../customization/pieceSvgFactory';
import { getMediaObjectUrl } from '../storage/mediaDb';
import type { BetterChessConfig, PieceCode } from '../types/config';

interface LiveBoardPreviewProps {
  config: BetterChessConfig;
  size?: number;
}

const PREVIEW_BOARD: (PieceCode | null)[][] = [
  ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
  ['bp', 'bp', 'bp', 'bp', null, 'bp', 'bp', 'bp'],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, 'bp', null, null, null],
  [null, null, null, null, 'wp', null, null, null],
  [null, null, null, null, null, 'wn', null, null],
  ['wp', 'wp', 'wp', 'wp', null, 'wp', 'wp', 'wp'],
  ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', null, 'wr'],
];

export const LiveBoardPreview: React.FC<LiveBoardPreviewProps> = ({ config, size = 216 }) => {
  const [bgMediaUrl, setBgMediaUrl] = useState<string | null>(null);
  const [boardTexUrl, setBoardTexUrl] = useState<string | null>(null);
  const [customPieces, setCustomPieces] = useState<Partial<Record<PieceCode, string>>>({});
  const [pulseSquare, setPulseSquare] = useState(false);

  useEffect(() => {
    let active = true;
    if ((config.background.type === 'image' || config.background.type === 'video') && config.background.mediaId) {
      getMediaObjectUrl(config.background.mediaId).then((url) => {
        if (active) setBgMediaUrl(url);
      });
    } else {
      setBgMediaUrl(null);
    }

    if (config.board.textureMediaId) {
      getMediaObjectUrl(config.board.textureMediaId).then((url) => {
        if (active) setBoardTexUrl(url);
      });
    } else {
      setBoardTexUrl(null);
    }

    return () => {
      active = false;
    };
  }, [config.background.type, config.background.mediaId, config.board.textureMediaId]);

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
  }, [config.pieces.customWhiteMediaIds, config.pieces.customBlackMediaIds]);

  const bgStyle: React.CSSProperties =
    config.background.type === 'gradient'
      ? { background: config.background.gradient }
      : config.background.type === 'image' && bgMediaUrl
        ? {
            backgroundImage: `url("${bgMediaUrl}")`,
            backgroundSize: 'cover',
            backgroundPosition: `${config.background.posX}% ${config.background.posY}%`,
          }
        : { background: '#090b12' };

  const pieceFilter =
    config.pieces.effect === 'glow'
      ? 'drop-shadow(0 0 4px rgba(139, 92, 246, 0.85))'
      : config.pieces.effect === 'neon-outline'
        ? 'drop-shadow(0 0 3px rgba(56, 189, 248, 0.95))'
        : config.pieces.effect === 'drop-shadow'
          ? 'drop-shadow(0 2px 3px rgba(0,0,0,0.75))'
          : undefined;

  return (
    <div
      onClick={() => setPulseSquare((p) => !p)}
      title="Click to test live highlight preview"
      style={{
        position: 'relative',
        width: size + 24,
        height: size + 24,
        padding: 12,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid rgba(148, 163, 184, 0.2)',
        cursor: 'pointer',
        margin: '0 auto',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          ...bgStyle,
          filter: `brightness(${config.background.brightness}%) blur(${Math.min(6, config.background.blur)}px)`,
          opacity: config.background.opacity / 100,
        }}
      />
      {config.background.type === 'video' && bgMediaUrl && (
        <video
          src={bgMediaUrl}
          autoPlay={config.background.animate && !config.settings.performanceMode}
          muted
          loop
          playsInline
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: `brightness(${config.background.brightness}%) blur(${Math.min(6, config.background.blur)}px)`,
            opacity: config.background.opacity / 100,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `rgba(5, 7, 14, ${Math.min(0.88, config.background.dim / 100)})`,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: size,
          height: size,
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          gridTemplateRows: 'repeat(8, 1fr)',
          borderRadius: 8,
          overflow: 'hidden',
          opacity: config.board.opacity / 100,
          boxShadow: config.board.borderGlow
            ? `0 0 18px ${config.board.moveHighlightColor}66`
            : '0 6px 18px rgba(0,0,0,0.5)',
          backgroundImage: boardTexUrl ? `url("${boardTexUrl}")` : undefined,
          backgroundSize: 'cover',
        }}
      >
        {PREVIEW_BOARD.map((row, r) =>
          row.map((piece, c) => {
            const isDark = (r + c) % 2 === 1;
            const isLastMove = (r === 4 && c === 4) || (r === 6 && c === 4);
            const isLegalDot = (r === 3 && c === 6) || (r === 4 && c === 3 && pulseSquare);

            const bg = isLastMove
              ? config.board.lastMoveColor
              : isDark
                ? config.board.darkSquare
                : config.board.lightSquare;

            const pieceSrc = piece
              ? customPieces[piece] ??
                getPieceSvgDataUri(
                  piece,
                  piece.startsWith('w') ? config.pieces.whiteSet : config.pieces.blackSet,
                )
              : null;

            return (
              <div
                key={`${r}-${c}`}
                style={{
                  backgroundColor: boardTexUrl ? 'transparent' : bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                {isLegalDot && (
                  <span
                    style={{
                      width: '32%',
                      height: '32%',
                      borderRadius: '50%',
                      background: config.board.moveHighlightColor,
                      opacity: 0.78,
                    }}
                  />
                )}
                {pieceSrc && (
                  <img
                    src={pieceSrc}
                    alt={piece ?? ''}
                    style={{
                      width: `${config.pieces.scale}%`,
                      height: `${config.pieces.scale}%`,
                      objectFit: 'contain',
                      filter: pieceFilter,
                      transition: config.animations.enabled
                        ? `transform ${Math.round(160 / config.animations.speed)}ms ease`
                        : undefined,
                    }}
                  />
                )}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
};
