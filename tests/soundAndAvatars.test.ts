import { describe, expect, it } from 'vitest';
import { classifySanMoveSound, SOUND_PACKS, SoundEngine } from '../src/customization/soundEngine';
import {
  DEFAULT_CONFIG,
  loadLegacyAvatarOverrides,
  mergeWithDefaultConfig,
  saveLegacyAvatarOverrides,
} from '../src/storage/chromeStorage';
import { validateMediaFile } from '../src/utils/fileValidation';

describe('Custom Sound FX & Local Legacy Avatar Overrides', () => {
  it('classifies SAN move strings into accurate SoundEventTypes', () => {
    expect(classifySanMoveSound('e4')).toBe('move');
    expect(classifySanMoveSound('exd5')).toBe('capture');
    expect(classifySanMoveSound('Qh5+')).toBe('check');
    expect(classifySanMoveSound('O-O')).toBe('castle');
    expect(classifySanMoveSound('O-O-O')).toBe('castle');
    expect(classifySanMoveSound('Qxf7#')).toBe('gameEnd');
  });

  it('plays safely without throwing in non-AudioContext environments', () => {
    const engine = new SoundEngine();
    expect(SOUND_PACKS.length).toBe(6);
    expect(() => engine.play('move', DEFAULT_CONFIG.sounds)).not.toThrow();
    expect(() =>
      engine.play('capture', { ...DEFAULT_CONFIG.sounds, enabled: false }),
    ).not.toThrow();
    expect(() =>
      engine.play('check', { ...DEFAULT_CONFIG.sounds, pack: 'off' }),
    ).not.toThrow();
  });

  it('fills default sounds when merging older saved configs without sounds', () => {
    const { sounds: _omitted, ...legacyShape } = DEFAULT_CONFIG;
    const merged = mergeWithDefaultConfig(legacyShape);
    expect(merged.sounds).toEqual(DEFAULT_CONFIG.sounds);
  });

  it('round-trips legacy avatar overrides via storage fallback', async () => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    expect(await loadLegacyAvatarOverrides()).toEqual({});
    const sample = { 'legacy-mittens': 'data:image/webp;base64,UklGRg==' };
    await saveLegacyAvatarOverrides(sample);
    expect(await loadLegacyAvatarOverrides()).toEqual(sample);
  });

  it('validates custom audio clips and avatar images strictly', async () => {
    const okMp3 = new File([new Uint8Array(1024)], 'move.mp3', { type: 'audio/mpeg' });
    expect((await validateMediaFile(okMp3, 'audio')).valid).toBe(true);

    const bigMp3 = new File([new Uint8Array(600 * 1024)], 'huge.mp3', { type: 'audio/mpeg' });
    expect((await validateMediaFile(bigMp3, 'audio')).valid).toBe(false);

    const badAudio = new File(['abc'], 'note.txt', { type: 'text/plain' });
    expect((await validateMediaFile(badAudio, 'audio')).valid).toBe(false);

    const okPng = new File([new Uint8Array(128)], 'cat.png', { type: 'image/png' });
    expect((await validateMediaFile(okPng, 'avatar')).valid).toBe(true);

    const badAvatar = new File(['<svg/>'], 'bad.svg', { type: 'image/svg+xml' });
    expect((await validateMediaFile(badAvatar, 'avatar')).valid).toBe(false);
  });
});
