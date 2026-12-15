import type { PieceCode, PieceSetId } from '../types/config';

type PieceTypeLetter = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

interface SetPalette {
  whiteFill: string;
  whiteStroke: string;
  whiteAccent: string;
  blackFill: string;
  blackStroke: string;
  blackAccent: string;
  strokeWidth: number;
  glowColor?: string;
}

export const PIECE_SET_LABELS: Record<PieceSetId, string> = {
  classic: 'Classic',
  neon: 'Neon',
  cyberpunk: 'Cyberpunk',
  glass: 'Glass',
  pixel: 'Pixel',
  minimal: 'Minimal',
  royal: 'Royal',
};

const SET_PALETTES: Record<PieceSetId, SetPalette> = {
  classic: {
    whiteFill: '#F8FAFC',
    whiteStroke: '#1E293B',
    whiteAccent: '#CBD5E1',
    blackFill: '#1E293B',
    blackStroke: '#0F172A',
    blackAccent: '#64748B',
    strokeWidth: 2.2,
  },
  neon: {
    whiteFill: '#0F172A',
    whiteStroke: '#38BDF8',
    whiteAccent: '#BAE6FD',
    blackFill: '#09090B',
    blackStroke: '#A855F7',
    blackAccent: '#E9D5FF',
    strokeWidth: 2.5,
    glowColor: '#8B5CF6',
  },
  cyberpunk: {
    whiteFill: '#18181B',
    whiteStroke: '#22D3EE',
    whiteAccent: '#FACC15',
    blackFill: '#140C1C',
    blackStroke: '#EC4899',
    blackAccent: '#F472B6',
    strokeWidth: 2.6,
    glowColor: '#EC4899',
  },
  glass: {
    whiteFill: 'rgba(241, 245, 249, 0.72)',
    whiteStroke: '#E2E8F0',
    whiteAccent: '#FFFFFF',
    blackFill: 'rgba(15, 23, 42, 0.72)',
    blackStroke: '#64748B',
    blackAccent: '#94A3B8',
    strokeWidth: 1.8,
  },
  pixel: {
    whiteFill: '#F1F5F9',
    whiteStroke: '#334155',
    whiteAccent: '#94A3B8',
    blackFill: '#1E1B4B',
    blackStroke: '#0F172A',
    blackAccent: '#818CF8',
    strokeWidth: 2.0,
  },
  minimal: {
    whiteFill: '#FFFFFF',
    whiteStroke: '#334155',
    whiteAccent: '#E2E8F0',
    blackFill: '#1E293B',
    blackStroke: '#94A3B8',
    blackAccent: '#475569',
    strokeWidth: 1.8,
  },
  royal: {
    whiteFill: '#FEF9C3',
    whiteStroke: '#854D0E',
    whiteAccent: '#FDE047',
    blackFill: '#2E1065',
    blackStroke: '#FBBF24',
    blackAccent: '#C084FC',
    strokeWidth: 2.3,
  },
};

function pieceGeometry(
  piece: PieceTypeLetter,
  setId: PieceSetId,
  fill: string,
  stroke: string,
  accent: string,
  sw: number,
): string {
  if (setId === 'pixel') {
    const pixelShapes: Record<PieceTypeLetter, string> = {
      p: `
        <rect x="20" y="12" width="8" height="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="17" y="21" width="14" height="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="13" y="32" width="22" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="16" y="34" width="16" height="2.5" fill="${accent}" shape-rendering="crispEdges"/>
      `,
      r: `
        <rect x="12" y="9" width="6" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="21" y="9" width="6" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="30" y="9" width="6" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="14" y="16" width="20" height="16" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="16" y="20" width="16" height="2.5" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="11" y="32" width="26" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
      `,
      n: `
        <rect x="17" y="8" width="5" height="5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="15" y="12" width="16" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="10" y="17" width="13" height="6" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="19" y="19" width="14" height="13" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="18" y="14" width="3" height="3" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="12" y="32" width="24" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
      `,
      b: `
        <rect x="21" y="7" width="6" height="5" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.8}" shape-rendering="crispEdges"/>
        <rect x="17" y="12" width="14" height="12" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="22" y="14" width="4" height="8" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="19" y="16" width="10" height="3" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="15" y="24" width="18" height="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="12" y="32" width="24" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
      `,
      q: `
        <rect x="9" y="12" width="5" height="6" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.7}" shape-rendering="crispEdges"/>
        <rect x="17" y="9" width="5" height="8" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.7}" shape-rendering="crispEdges"/>
        <rect x="26" y="9" width="5" height="8" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.7}" shape-rendering="crispEdges"/>
        <rect x="34" y="12" width="5" height="6" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.7}" shape-rendering="crispEdges"/>
        <rect x="12" y="17" width="24" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="16" y="24" width="16" height="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="11" y="32" width="26" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
      `,
      k: `
        <rect x="22" y="6" width="4" height="10" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="18" y="9" width="12" height="4" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="13" y="16" width="22" height="16" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
        <rect x="16" y="21" width="16" height="2.5" fill="${accent}" shape-rendering="crispEdges"/>
        <rect x="11" y="32" width="26" height="7" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" shape-rendering="crispEdges"/>
      `,
    };
    return pixelShapes[piece];
  }

  if (setId === 'minimal') {
    const minShapes: Record<PieceTypeLetter, string> = {
      p: `<circle cx="24" cy="17" r="6"/><path d="M16 36 C16 27 32 27 32 36 Z"/>`,
      r: `<rect x="15" y="13" width="18" height="23" rx="2"/><path d="M13 13 H35"/>`,
      n: `<path d="M16 36 L17 20 L25 12 L33 17 L28 24 L32 36 Z"/>`,
      b: `<path d="M24 10 L32 23 L29 36 H19 L16 23 Z"/><circle cx="24" cy="9" r="2.2"/>`,
      q: `<path d="M12 16 L18 28 L24 13 L30 28 L36 16 L33 36 H15 Z"/>`,
      k: `<path d="M24 9 V17 M20 13 H28" stroke-linecap="round"/><rect x="15" y="18" width="18" height="18" rx="4"/>`,
    };
    return `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round">${minShapes[piece]}</g>`;
  }

  // Rich detailed vector pieces for Classic, Neon, Cyberpunk, Glass, Royal
  const shapes: Record<PieceTypeLetter, string> = {
    p: `
      <circle cx="24" cy="14" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
      <path d="M18 21 C18 19 30 19 30 21 L32 32 H16 Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <rect x="13" y="33" width="22" height="5" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
      <line x1="18" y1="35.5" x2="30" y2="35.5" stroke="${accent}" stroke-width="1.3" stroke-linecap="round"/>
    `,
    r: `
      <path d="M14 11 H18 V14 H22 V11 H26 V14 H30 V11 H34 V18 L31 20 V32 L34 34 V38 H14 V34 L17 32 V20 L14 18 Z"
            fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <line x1="18" y1="21" x2="30" y2="21" stroke="${accent}" stroke-width="1.5"/>
      <line x1="17" y1="32" x2="31" y2="32" stroke="${accent}" stroke-width="1.5"/>
    `,
    n: `
      <path d="M15 38 L16 33 C17 28 19 25 22 23 C19 23 16 24 14 22 C13 20 15 15 19 12 L21 9 L24 11 C29 11 33 15 34 22 C35 28 33 32 33 34 L34 38 Z"
            fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <circle cx="21.5" cy="16" r="1.4" fill="${accent}"/>
      <path d="M27 17 C29 20 29 26 27 31" fill="none" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>
    `,
    b: `
      <circle cx="24" cy="9" r="2.6" fill="${accent}" stroke="${stroke}" stroke-width="${sw * 0.8}"/>
      <path d="M24 12 C30 16 32 23 29 30 L32 34 V38 H16 V34 L19 30 C16 23 18 16 24 12 Z"
            fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <line x1="21" y1="19" x2="27" y2="25" stroke="${accent}" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="19" y1="31" x2="29" y2="31" stroke="${accent}" stroke-width="1.5"/>
    `,
    q: `
      <circle cx="12" cy="14" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <circle cx="18" cy="10" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <circle cx="24" cy="9" r="2.5" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <circle cx="30" cy="10" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <circle cx="36" cy="14" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1.3"/>
      <path d="M13 17 L18 26 L19 13 L24 25 L29 13 L30 26 L35 17 L32 33 H16 Z"
            fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <rect x="14" y="33" width="20" height="5" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
    `,
    k: `
      <path d="M24 7 V14 M20.5 10.5 H27.5" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M16 32 C12 25 13 17 20 16 C22.5 16 24 18 24 18 C24 18 25.5 16 28 16 C35 17 36 25 32 32 Z"
            fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
      <rect x="14" y="33" width="20" height="5" rx="2.5" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
      <line x1="17" y1="30" x2="31" y2="30" stroke="${accent}" stroke-width="1.5"/>
    `,
  };

  return shapes[piece];
}

const svgCache = new Map<string, string>();

export function getPieceSvgDataUri(piece: PieceCode, setId: PieceSetId): string {
  const key = `${setId}:${piece}`;
  const cached = svgCache.get(key);
  if (cached) return cached;

  const isWhite = piece.startsWith('w');
  const typeLetter = piece[1] as PieceTypeLetter;
  const palette = SET_PALETTES[setId] ?? SET_PALETTES.classic;

  const fill = isWhite ? palette.whiteFill : palette.blackFill;
  const stroke = isWhite ? palette.whiteStroke : palette.blackStroke;
  const accent = isWhite ? palette.whiteAccent : palette.blackAccent;

  const body = pieceGeometry(typeLetter, setId, fill, stroke, accent, palette.strokeWidth);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${body}</svg>`;
  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  svgCache.set(key, dataUri);
  return dataUri;
}
