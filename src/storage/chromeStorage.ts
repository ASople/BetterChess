import type { CustomBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig } from '../types/config';
import type { BetterChessTheme } from '../types/themes';

const CONFIG_KEY = 'betterchess_config_v1';
const CUSTOM_BOTS_KEY = 'betterchess_custom_bots_v1';
const CUSTOM_THEMES_KEY = 'betterchess_custom_themes_v1';
const MATCH_HISTORY_KEY = 'betterchess_match_history_v1';
const LEGACY_AVATARS_KEY = 'betterchess_legacy_avatars_v1';

export const DEFAULT_CONFIG: BetterChessConfig = {
  version: '1.0.0',
  activeThemeId: 'neon-purple',
  background: {
    type: 'gradient',
    mediaId: null,
    mediaName: null,
    gradient: 'radial-gradient(circle at 20% 20%, #2e1065 0%, #0f172a 55%, #07080d 100%)',
    scale: 100,
    posX: 50,
    posY: 50,
    brightness: 90,
    blur: 0,
    dim: 25,
    opacity: 85,
    muted: true,
    loop: true,
    animate: true,
    pauseOnHidden: true,
  },
  board: {
    preset: 'neon',
    lightSquare: '#e0e7ff',
    darkSquare: '#4c1d95',
    textureMediaId: null,
    textureName: null,
    opacity: 96,
    borderGlow: true,
    effect: 'glow',
    moveHighlightColor: '#a855f7',
    lastMoveColor: 'rgba(139, 92, 246, 0.36)',
  },
  pieces: {
    whiteSet: 'neon',
    blackSet: 'neon',
    customWhiteMediaIds: {},
    customBlackMediaIds: {},
    scale: 94,
    effect: 'glow',
  },
  animations: {
    enabled: true,
    moveStyle: 'smooth',
    appearStyle: 'pop',
    moveTrail: true,
    captureEffect: 'burst',
    pieceHighlight: true,
    particles: true,
    speed: 1.0,
  },
  sounds: {
    enabled: true,
    pack: 'classic-wood',
    volume: 75,
    customSoundDataUrls: {},
    customSoundNames: {},
  },
  settings: {
    enabled: true,
    autoApply: true,
    performanceMode: false,
    disableAnimations: false,
    panelOpen: false,
    recentChanges: ['Initialized Neon Purple starter theme'],
  },
};

function hasChromeStorage(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local !== 'undefined'
  );
}

async function readKey<T>(key: string, fallback: T): Promise<T> {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get([key], (result) => {
          if (chrome.runtime?.lastError || result[key] === undefined) {
            resolve(fallback);
          } else {
            resolve(result[key] as T);
          }
        });
      } catch {
        resolve(fallback);
      }
    });
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeKey<T>(key: string, value: T): Promise<void> {
  if (hasChromeStorage()) {
    await new Promise<void>((resolve) => {
      try {
        chrome.storage.local.set({ [key]: value }, () => resolve());
      } catch {
        resolve();
      }
    });
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('betterchess:storage', { detail: { key, value } }));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

export function mergeWithDefaultConfig(partial?: Partial<BetterChessConfig> | null): BetterChessConfig {
  if (!partial) return structuredClone(DEFAULT_CONFIG);
  return {
    ...DEFAULT_CONFIG,
    ...partial,
    background: { ...DEFAULT_CONFIG.background, ...partial.background },
    board: { ...DEFAULT_CONFIG.board, ...partial.board },
    pieces: {
      ...DEFAULT_CONFIG.pieces,
      ...partial.pieces,
      customWhiteMediaIds: {
        ...DEFAULT_CONFIG.pieces.customWhiteMediaIds,
        ...(partial.pieces?.customWhiteMediaIds ?? {}),
      },
      customBlackMediaIds: {
        ...DEFAULT_CONFIG.pieces.customBlackMediaIds,
        ...(partial.pieces?.customBlackMediaIds ?? {}),
      },
    },
    animations: { ...DEFAULT_CONFIG.animations, ...partial.animations },
    sounds: {
      ...DEFAULT_CONFIG.sounds,
      ...partial.sounds,
      customSoundDataUrls: {
        ...DEFAULT_CONFIG.sounds.customSoundDataUrls,
        ...(partial.sounds?.customSoundDataUrls ?? {}),
      },
      customSoundNames: {
        ...DEFAULT_CONFIG.sounds.customSoundNames,
        ...(partial.sounds?.customSoundNames ?? {}),
      },
    },
    settings: { ...DEFAULT_CONFIG.settings, ...partial.settings },
  };
}

export async function loadConfig(): Promise<BetterChessConfig> {
  const stored = await readKey<Partial<BetterChessConfig> | null>(CONFIG_KEY, null);
  return mergeWithDefaultConfig(stored);
}

export async function saveConfig(config: BetterChessConfig): Promise<void> {
  await writeKey(CONFIG_KEY, config);
}

export function recordRecentChange(
  config: BetterChessConfig,
  label: string,
): BetterChessConfig {
  const nextChanges = [
    label,
    ...config.settings.recentChanges.filter((item) => item !== label),
  ].slice(0, 6);

  return {
    ...config,
    settings: {
      ...config.settings,
      recentChanges: nextChanges,
    },
  };
}

export function subscribeConfig(listener: (config: BetterChessConfig) => void): () => void {
  const onChromeChanged = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === 'local' && changes[CONFIG_KEY]) {
      listener(mergeWithDefaultConfig(changes[CONFIG_KEY].newValue as Partial<BetterChessConfig>));
    }
  };

  const onLocalEvent = (event: Event) => {
    const custom = event as CustomEvent<{ key: string; value: Partial<BetterChessConfig> }>;
    if (custom.detail?.key === CONFIG_KEY) {
      listener(mergeWithDefaultConfig(custom.detail.value));
    }
  };

  if (hasChromeStorage() && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onChromeChanged);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('betterchess:storage', onLocalEvent);
  }

  return () => {
    if (hasChromeStorage() && chrome.storage.onChanged) {
      chrome.storage.onChanged.removeListener(onChromeChanged);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('betterchess:storage', onLocalEvent);
    }
  };
}

export async function loadCustomBots(defaultBots: CustomBot[]): Promise<CustomBot[]> {
  const stored = await readKey<CustomBot[] | null>(CUSTOM_BOTS_KEY, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return defaultBots;
  }
  return stored;
}

export async function saveCustomBots(bots: CustomBot[]): Promise<void> {
  await writeKey(CUSTOM_BOTS_KEY, bots);
}

export async function loadCustomThemes(): Promise<BetterChessTheme[]> {
  const stored = await readKey<BetterChessTheme[] | null>(CUSTOM_THEMES_KEY, null);
  return Array.isArray(stored) ? stored : [];
}

export async function saveCustomThemes(themes: BetterChessTheme[]): Promise<void> {
  await writeKey(CUSTOM_THEMES_KEY, themes);
}

export async function loadMatchHistory(): Promise<MatchRecord[]> {
  const stored = await readKey<MatchRecord[] | null>(MATCH_HISTORY_KEY, null);
  return Array.isArray(stored) ? stored : [];
}

export async function appendMatchRecord(record: MatchRecord): Promise<MatchRecord[]> {
  const existing = await loadMatchHistory();
  const next = [record, ...existing].slice(0, 50);
  await writeKey(MATCH_HISTORY_KEY, next);
  return next;
}

export async function loadLegacyAvatarOverrides(): Promise<Record<string, string>> {
  const stored = await readKey<Record<string, string> | null>(LEGACY_AVATARS_KEY, null);
  return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
}

export async function saveLegacyAvatarOverrides(
  overrides: Record<string, string>,
): Promise<void> {
  await writeKey(LEGACY_AVATARS_KEY, overrides);
}

export function subscribeLegacyAvatarOverrides(
  listener: (overrides: Record<string, string>) => void,
): () => void {
  const onChromeChanged = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area === 'local' && changes[LEGACY_AVATARS_KEY]) {
      const val = changes[LEGACY_AVATARS_KEY].newValue;
      listener(val && typeof val === 'object' && !Array.isArray(val) ? val : {});
    }
  };

  const onLocalEvent = (event: Event) => {
    const custom = event as CustomEvent<{ key: string; value: Record<string, string> }>;
    if (custom.detail?.key === LEGACY_AVATARS_KEY) {
      listener(custom.detail.value ?? {});
    }
  };

  if (hasChromeStorage() && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(onChromeChanged);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('betterchess:storage', onLocalEvent);
  }

  return () => {
    if (hasChromeStorage() && chrome.storage.onChanged) {
      chrome.storage.onChanged.removeListener(onChromeChanged);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('betterchess:storage', onLocalEvent);
    }
  };
}
