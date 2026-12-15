import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOM_BOTS } from '../src/bots/botPresets';
import { DEFAULT_CONFIG, mergeWithDefaultConfig, recordRecentChange } from '../src/storage/chromeStorage';
import { DEFAULT_THEMES } from '../src/themes/defaultThemes';
import { exportJsonString, parseImportedBot, parseImportedConfig, parseImportedTheme } from '../src/utils/jsonPort';

describe('Storage, Themes & JSON Import/Export', () => {
  it('provides all 8 required built-in themes', () => {
    const names = DEFAULT_THEMES.map((t) => t.name);
    expect(names).toEqual([
      'Cyberpunk',
      'Neon Purple',
      'Midnight',
      'Galaxy',
      'Glass',
      'Retro Chess',
      'Minimal White',
      'Dark Royal',
    ]);
  });

  it('merges partial config cleanly with defaults and tracks recent changes', () => {
    const merged = mergeWithDefaultConfig({
      board: { ...DEFAULT_CONFIG.board, lightSquare: '#123456' },
    });
    expect(merged.board.lightSquare).toBe('#123456');
    expect(merged.pieces.whiteSet).toBe('neon');

    const updated = recordRecentChange(merged, 'Updated board light square');
    expect(updated.settings.recentChanges[0]).toBe('Updated board light square');
  });

  it('round-trips CustomBot JSON export and import safely', () => {
    const bot = DEFAULT_CUSTOM_BOTS[0];
    const json = exportJsonString(bot);
    const imported = parseImportedBot(json);
    expect(imported.name).toBe(bot.name);
    expect(imported.engineStrength).toBe(bot.engineStrength);
    expect(imported.id).not.toBe(bot.id);
  });

  it('round-trips BetterChessTheme JSON export and import', () => {
    const theme = DEFAULT_THEMES[0];
    const imported = parseImportedTheme(exportJsonString(theme));
    expect(imported.name).toBe('Cyberpunk');
    expect(imported.isBuiltIn).toBe(false);
  });

  it('rejects malformed configuration JSON', () => {
    expect(() => parseImportedConfig('{"invalid":true}', DEFAULT_CONFIG)).toThrow();
  });
});
