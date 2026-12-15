import type { CustomBot } from '../types/bots';
import type { BetterChessConfig } from '../types/config';
import type { BetterChessTheme } from '../types/themes';

export function exportJsonString(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([exportJsonString(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseImportedBot(rawJson: string): CustomBot {
  const parsed = JSON.parse(rawJson) as Partial<CustomBot>;
  if (!parsed || typeof parsed !== 'object' || typeof parsed.name !== 'string' || !parsed.name.trim()) {
    throw new Error('Invalid bot JSON: missing bot name.');
  }
  const now = new Date().toISOString();
  const strength = Math.min(20, Math.max(1, Number(parsed.engineStrength ?? 8)));
  const displayElo = Math.min(4000, Math.max(100, Number(parsed.displayElo ?? 1200)));

  return {
    id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: parsed.name.trim().slice(0, 48),
    avatar: typeof parsed.avatar === 'string' ? parsed.avatar : '',
    description: typeof parsed.description === 'string' ? parsed.description.slice(0, 240) : '',
    displayElo,
    engineStrength: strength,
    style: parsed.style ?? 'Balanced',
    colorChoice: parsed.colorChoice ?? 'random',
    chatLines: {
      onStart: parsed.chatLines?.onStart ?? 'Good luck! Let us have a great game.',
      onCapture: parsed.chatLines?.onCapture ?? 'Nice trade—or was it?',
      onCheck: parsed.chatLines?.onCheck ?? 'Check!',
      onBlunder: parsed.chatLines?.onBlunder ?? 'Interesting choice...',
      onWin: parsed.chatLines?.onWin ?? 'Good game! Want a rematch?',
      onLoss: parsed.chatLines?.onLoss ?? 'Well played! You outcalculated me.',
      onDraw: parsed.chatLines?.onDraw ?? 'A fair draw.',
    },
    createdAt: now,
    updatedAt: now,
    isPreset: false,
  };
}

export function parseImportedTheme(rawJson: string): BetterChessTheme {
  const parsed = JSON.parse(rawJson) as Partial<BetterChessTheme>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.name !== 'string' ||
    !parsed.board ||
    !parsed.pieces ||
    !parsed.background ||
    !parsed.animations
  ) {
    throw new Error('Invalid theme JSON: missing required sections.');
  }
  return {
    ...(parsed as BetterChessTheme),
    id: `theme-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: parsed.name.trim().slice(0, 48),
    isBuiltIn: false,
  };
}

export function parseImportedConfig(rawJson: string, fallback: BetterChessConfig): BetterChessConfig {
  const parsed = JSON.parse(rawJson) as Partial<BetterChessConfig>;
  if (!parsed || typeof parsed !== 'object' || !parsed.board || !parsed.pieces) {
    throw new Error('Invalid BetterChess configuration file.');
  }
  return {
    ...fallback,
    ...parsed,
    background: { ...fallback.background, ...parsed.background },
    board: { ...fallback.board, ...parsed.board },
    pieces: { ...fallback.pieces, ...parsed.pieces },
    animations: { ...fallback.animations, ...parsed.animations },
    settings: { ...fallback.settings, ...parsed.settings },
  };
}
