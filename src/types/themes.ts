import type { AnimationsConfig, BackgroundConfig, BoardConfig, PiecesConfig } from './config';

export interface BetterChessTheme {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  isBuiltIn: boolean;
  background: BackgroundConfig;
  board: BoardConfig;
  pieces: PiecesConfig;
  animations: AnimationsConfig;
}
