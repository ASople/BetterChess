export type ExtensionMessage =
  | { type: 'TOGGLE_PANEL' }
  | { type: 'OPEN_ARENA'; botId?: string; famousId?: string; legacyId?: string; tab?: 'arena' | 'studio' }
  | { type: 'PING_CONTENT' };
