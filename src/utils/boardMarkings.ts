import type { Square } from 'chess.js';

export interface BoardArrow {
  from: Square;
  to: Square;
}

export interface ArrowGeometry {
  shaftPath: string;
  headPoints: string;
}

export function squareToCoords(
  sq: Square,
  flipped: boolean,
): { col: number; row: number; cx: number; cy: number } {
  const fileIdx = sq.charCodeAt(0) - 97;
  const rankIdx = 8 - Number(sq[1]);
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return {
    col,
    row,
    cx: col * 100 + 50,
    cy: row * 100 + 50,
  };
}

export function isKnightJump(from: Square, to: Square): boolean {
  const dc = Math.abs(from.charCodeAt(0) - to.charCodeAt(0));
  const dr = Math.abs(Number(from[1]) - Number(to[1]));
  return (dc === 2 && dr === 1) || (dc === 1 && dr === 2);
}

function formatHead(
  tipX: number,
  tipY: number,
  ux: number,
  uy: number,
  headLen: number,
  headHalfWidth: number,
): { baseX: number; baseY: number; headPoints: string } {
  const baseX = tipX - ux * headLen;
  const baseY = tipY - uy * headLen;
  const px = -uy * headHalfWidth;
  const py = ux * headHalfWidth;
  return {
    baseX,
    baseY,
    headPoints: `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(baseX + px).toFixed(1)},${(baseY + py).toFixed(1)} ${(baseX - px).toFixed(1)},${(baseY - py).toFixed(1)}`,
  };
}

export function buildArrowGeometry(
  from: Square,
  to: Square,
  flipped: boolean,
): ArrowGeometry {
  const a = squareToCoords(from, flipped);
  const b = squareToCoords(to, flipped);
  const headLen = 36;
  const headHalfWidth = 24;
  const originOffset = 24;

  if (isKnightJump(from, to)) {
    const dx = b.cx - a.cx;
    const dy = b.cy - a.cy;
    const horizontalFirst = Math.abs(dx) > Math.abs(dy);
    const cornerX = horizontalFirst ? b.cx : a.cx;
    const cornerY = horizontalFirst ? a.cy : b.cy;

    const leg1Len = Math.hypot(cornerX - a.cx, cornerY - a.cy) || 1;
    const u1x = (cornerX - a.cx) / leg1Len;
    const u1y = (cornerY - a.cy) / leg1Len;
    const startX = a.cx + u1x * originOffset;
    const startY = a.cy + u1y * originOffset;

    const leg2Len = Math.hypot(b.cx - cornerX, b.cy - cornerY) || 1;
    const u2x = (b.cx - cornerX) / leg2Len;
    const u2y = (b.cy - cornerY) / leg2Len;
    const { baseX, baseY, headPoints } = formatHead(
      b.cx,
      b.cy,
      u2x,
      u2y,
      headLen,
      headHalfWidth,
    );

    return {
      shaftPath: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${cornerX.toFixed(1)} ${cornerY.toFixed(1)} L ${baseX.toFixed(1)} ${baseY.toFixed(1)}`,
      headPoints,
    };
  }

  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;

  const startX = a.cx + ux * originOffset;
  const startY = a.cy + uy * originOffset;
  const { baseX, baseY, headPoints } = formatHead(
    b.cx,
    b.cy,
    ux,
    uy,
    headLen,
    headHalfWidth,
  );

  return {
    shaftPath: `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${baseX.toFixed(1)} ${baseY.toFixed(1)}`,
    headPoints,
  };
}

export function toggleSquareMark(list: Square[], sq: Square): Square[] {
  return list.includes(sq) ? list.filter((s) => s !== sq) : [...list, sq];
}

export function toggleArrowMark(
  list: BoardArrow[],
  from: Square,
  to: Square,
): BoardArrow[] {
  if (from === to) return list;
  const exists = list.some((a) => a.from === from && a.to === to);
  return exists ? list.filter((a) => !(a.from === from && a.to === to)) : [...list, { from, to }];
}
