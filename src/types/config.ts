export type NavSectionId =
  | 'home'
  | 'background'
  | 'board'
  | 'pieces'
  | 'animations'
  | 'legacy-bots'
  | 'custom-bots'
  | 'themes'
  | 'settings';

export type BackgroundType = 'none' | 'gradient' | 'image' | 'video';

export interface BackgroundConfig {
  type: BackgroundType;
  mediaId: string | null;
  mediaName: string | null;
  gradient: string;
  scale: number;
  posX: number;
  posY: number;
  brightness: number;
  blur: number;
  dim: number;
  opacity: number;
  muted: boolean;
  loop: boolean;
  animate: boolean;
  pauseOnHidden: boolean;
}

export type BoardPresetId =
  | 'neon'
  | 'cyberpunk'
  | 'classic'
  | 'glass'
  | 'galaxy'
  | 'minimal'
  | 'retro'
  | 'midnight';

export type BoardEffect = 'none' | 'glow' | 'glass' | 'scanlines';

export interface BoardConfig {
  preset: BoardPresetId;
  lightSquare: string;
  darkSquare: string;
  textureMediaId: string | null;
  textureName: string | null;
  opacity: number;
  borderGlow: boolean;
  effect: BoardEffect;
  moveHighlightColor: string;
  lastMoveColor: string;
}

export type PieceSetId =
  | 'classic'
  | 'neon'
  | 'cyberpunk'
  | 'glass'
  | 'pixel'
  | 'minimal'
  | 'royal';

export type PieceEffect = 'none' | 'glow' | 'neon-outline' | 'drop-shadow';

export type PieceCode =
  | 'wp'
  | 'wn'
  | 'wb'
  | 'wr'
  | 'wq'
  | 'wk'
  | 'bp'
  | 'bn'
  | 'bb'
  | 'br'
  | 'bq'
  | 'bk';

export interface PiecesConfig {
  whiteSet: PieceSetId;
  blackSet: PieceSetId;
  customWhiteMediaIds: Partial<Record<PieceCode, string>>;
  customBlackMediaIds: Partial<Record<PieceCode, string>>;
  scale: number;
  effect: PieceEffect;
}

export type MoveAnimationStyle = 'smooth' | 'spring' | 'instant' | 'glide';
export type AppearAnimationStyle = 'fade' | 'pop' | 'none';
export type CaptureEffectStyle = 'burst' | 'shockwave' | 'flash' | 'none';

export interface AnimationsConfig {
  enabled: boolean;
  moveStyle: MoveAnimationStyle;
  appearStyle: AppearAnimationStyle;
  moveTrail: boolean;
  captureEffect: CaptureEffectStyle;
  pieceHighlight: boolean;
  particles: boolean;
  speed: number;
}

export type SoundPackId =
  | 'off'
  | 'classic-wood'
  | 'arcade-8bit'
  | 'cyber-synth'
  | 'crystal-glass'
  | 'cat-meow';

export type SoundEventType = 'move' | 'capture' | 'check' | 'castle' | 'gameEnd';

export interface SoundConfig {
  enabled: boolean;
  pack: SoundPackId;
  volume: number;
  customSoundDataUrls: Partial<Record<SoundEventType, string>>;
  customSoundNames: Partial<Record<SoundEventType, string>>;
}

export interface SettingsConfig {
  enabled: boolean;
  autoApply: boolean;
  performanceMode: boolean;
  disableAnimations: boolean;
  panelOpen: boolean;
  recentChanges: string[];
}

export interface BetterChessConfig {
  version: string;
  activeThemeId: string;
  background: BackgroundConfig;
  board: BoardConfig;
  pieces: PiecesConfig;
  animations: AnimationsConfig;
  sounds: SoundConfig;
  settings: SettingsConfig;
}
