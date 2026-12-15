import type { CustomBot } from '../types/bots';
import { createAvatarSvg } from './botAvatars';

export const DEFAULT_CUSTOM_BOTS: CustomBot[] = [
  {
    id: 'preset-spark',
    name: 'Nova Spark',
    avatar: createAvatarSvg('NS', '#311042', '#1e1b4b', '#a855f7'),
    description: 'Friendly club sparring partner that plays balanced openings and punishes hanging pieces.',
    displayElo: 1350,
    engineStrength: 8,
    style: 'Balanced',
    colorChoice: 'random',
    chatLines: {
      onStart: 'Ready for a sharp training game? Good luck!',
      onCapture: 'Clean capture! Keep an eye on your tactics.',
      onCheck: 'Check! Watch your king safety.',
      onBlunder: 'Ooh, that square looked risky!',
      onWin: 'Good game! Let us review the tactics and go again.',
      onLoss: 'Nice calculation—you got me this time!',
      onDraw: 'Dead even! Solid defense.',
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
  },
  {
    id: 'preset-vortex',
    name: 'Vortex Tactician',
    avatar: createAvatarSvg('VT', '#0f172a', '#1e3a8a', '#38bdf8'),
    description: 'Loves checks, sacrifices, and open diagonals. Built for tactical sharpness training.',
    displayElo: 2100,
    engineStrength: 14,
    style: 'Aggressive',
    colorChoice: 'black',
    chatLines: {
      onStart: 'No quiet draws today—let the complications begin!',
      onCapture: 'Material is temporary, initiative is forever!',
      onCheck: 'Check! Can you find the only defense?',
      onBlunder: 'Target locked.',
      onWin: 'The attack broke through!',
      onLoss: 'Impressive counterattack—well played!',
      onDraw: 'You survived the storm!',
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    isPreset: true,
  },
];
