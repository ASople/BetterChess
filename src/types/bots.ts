export type BotPlayStyle =
  | 'Aggressive'
  | 'Defensive'
  | 'Balanced'
  | 'Positional'
  | 'Random'
  | 'Tactical'
  | 'Fischer Style';

export type BotColorChoice = 'white' | 'black' | 'random';

export interface BotChatLines {
  onStart: string;
  onCapture: string;
  onCheck: string;
  onBlunder: string;
  onWin: string;
  onLoss: string;
  onDraw: string;
  quietMoves?: string[];
}

export interface CustomBot {
  id: string;
  name: string;
  avatar: string; // SVG data URI or IndexedDB mediaId prefix "idb:"
  description: string;
  displayElo: number; // Cosmetic label only (e.g. 100..4000)
  engineStrength: number; // Real UCI strength 1..20
  style: BotPlayStyle;
  colorChoice: BotColorChoice;
  chatLines: BotChatLines;
  createdAt: string;
  updatedAt: string;
  isPreset?: boolean;
}

export type LegacyBotStatus = 'Available' | 'Archived' | 'Custom Recreation';

export interface LegacyBot {
  id: string;
  name: string;
  year: number;
  packName: string;
  category: 'Classic' | 'Event' | 'Creator' | 'Holiday';
  avatar: string;
  description: string;
  estimatedElo: string; // Marked clearly if approximate/unverified
  status: LegacyBotStatus;
  originalUrl?: string; // Only for verified Available bots
  recreationBot: CustomBot;
}

export interface FamousPlayer {
  id: string;
  name: string;
  era: string;
  avatar: string;
  bio: string;
  styleTraits: string[];
  defaultStrength: number;
  style: BotPlayStyle;
  disclaimer: string;
  chatLines: BotChatLines;
}

export interface MatchRecord {
  id: string;
  botId: string;
  botName: string;
  botDisplayElo: number;
  playerColor: 'white' | 'black';
  result: 'win' | 'loss' | 'draw';
  reason: string;
  movesCount: number;
  pgn: string;
  playedAt: string;
}
