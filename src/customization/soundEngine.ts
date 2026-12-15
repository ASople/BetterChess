import type { SoundConfig, SoundEventType, SoundPackId } from '../types/config';

export const SOUND_PACKS: { id: SoundPackId; name: string; tagline: string }[] = [
  { id: 'off', name: 'Silent / Off', tagline: 'Mute BetterChess sound effects' },
  { id: 'classic-wood', name: 'Classic Wood', tagline: 'Warm wooden piece thud & knock' },
  { id: 'arcade-8bit', name: '8-Bit Arcade', tagline: 'Retro chiptune square-wave bleeps' },
  { id: 'cyber-synth', name: 'Cyber Synth', tagline: 'Futuristic neon synth & sub-bass' },
  { id: 'crystal-glass', name: 'Crystal Glass', tagline: 'Clean bell-like harmonic chimes' },
  { id: 'cat-meow', name: 'Cat Meow', tagline: 'Playful Mittens meow & purr FX' },
];

export function classifySanMoveSound(san: string): SoundEventType {
  const clean = san.trim();
  if (clean.includes('#')) return 'gameEnd';
  if (clean.includes('+')) return 'check';
  if (clean.includes('O-O')) return 'castle';
  if (clean.includes('x')) return 'capture';
  return 'move';
}

export class SoundEngine {
  private ctx: AudioContext | null = null;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public play(event: SoundEventType, config: SoundConfig): void {
    if (!config.enabled || config.pack === 'off' || config.volume <= 0) return;

    const vol = Math.max(0, Math.min(1, config.volume / 100));
    const customUrl = config.customSoundDataUrls?.[event];
    if (customUrl && typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(customUrl);
        audio.volume = vol;
        audio.play().catch(() => undefined);
        return;
      } catch {
        // Fallback to synth if custom clip fails
      }
    }

    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      this.synthesize(ctx, config.pack, event, vol);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    durationSec: number,
    gainPeak: number,
    delaySec = 0,
  ): void {
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.02);
  }

  private synthesize(
    ctx: AudioContext,
    pack: Exclude<SoundPackId, 'off'>,
    event: SoundEventType,
    vol: number,
  ): void {
    const g = vol * 0.32;

    if (pack === 'classic-wood') {
      if (event === 'move') this.tone(ctx, 'triangle', 210, 95, 0.08, g);
      else if (event === 'capture') this.tone(ctx, 'triangle', 320, 110, 0.12, g * 1.15);
      else if (event === 'check') {
        this.tone(ctx, 'triangle', 520, 440, 0.1, g);
        this.tone(ctx, 'sine', 780, 620, 0.14, g * 0.7, 0.06);
      } else if (event === 'castle') {
        this.tone(ctx, 'triangle', 200, 95, 0.07, g);
        this.tone(ctx, 'triangle', 240, 110, 0.08, g, 0.08);
      } else {
        this.tone(ctx, 'triangle', 330, 330, 0.12, g);
        this.tone(ctx, 'triangle', 494, 494, 0.22, g, 0.1);
      }
      return;
    }

    if (pack === 'arcade-8bit') {
      if (event === 'move') this.tone(ctx, 'square', 440, 520, 0.06, g * 0.65);
      else if (event === 'capture') this.tone(ctx, 'square', 660, 220, 0.12, g * 0.75);
      else if (event === 'check') {
        this.tone(ctx, 'square', 880, 880, 0.07, g * 0.7);
        this.tone(ctx, 'square', 1175, 1175, 0.1, g * 0.7, 0.07);
      } else if (event === 'castle') {
        this.tone(ctx, 'square', 392, 523, 0.07, g * 0.65);
        this.tone(ctx, 'square', 523, 659, 0.09, g * 0.65, 0.07);
      } else {
        this.tone(ctx, 'square', 523, 523, 0.09, g * 0.7);
        this.tone(ctx, 'square', 659, 659, 0.09, g * 0.7, 0.09);
        this.tone(ctx, 'square', 784, 1046, 0.2, g * 0.75, 0.18);
      }
      return;
    }

    if (pack === 'cyber-synth') {
      if (event === 'move') this.tone(ctx, 'sawtooth', 180, 360, 0.09, g * 0.6);
      else if (event === 'capture') this.tone(ctx, 'sawtooth', 480, 110, 0.16, g * 0.8);
      else if (event === 'check') {
        this.tone(ctx, 'sawtooth', 540, 810, 0.11, g * 0.75);
        this.tone(ctx, 'sine', 1080, 540, 0.15, g * 0.6, 0.06);
      } else if (event === 'castle') {
        this.tone(ctx, 'sawtooth', 220, 330, 0.09, g * 0.6);
        this.tone(ctx, 'sawtooth', 330, 440, 0.11, g * 0.6, 0.08);
      } else {
        this.tone(ctx, 'sawtooth', 220, 440, 0.14, g * 0.7);
        this.tone(ctx, 'sine', 660, 880, 0.26, g * 0.7, 0.1);
      }
      return;
    }

    if (pack === 'crystal-glass') {
      if (event === 'move') this.tone(ctx, 'sine', 980, 860, 0.11, g * 0.85);
      else if (event === 'capture') {
        this.tone(ctx, 'sine', 1320, 990, 0.14, g * 0.9);
        this.tone(ctx, 'sine', 660, 520, 0.16, g * 0.6, 0.03);
      } else if (event === 'check') {
        this.tone(ctx, 'sine', 1480, 1480, 0.12, g * 0.85);
        this.tone(ctx, 'sine', 1975, 1760, 0.18, g * 0.75, 0.07);
      } else if (event === 'castle') {
        this.tone(ctx, 'sine', 880, 880, 0.1, g * 0.8);
        this.tone(ctx, 'sine', 1175, 1175, 0.14, g * 0.8, 0.08);
      } else {
        this.tone(ctx, 'sine', 1046, 1046, 0.16, g * 0.85);
        this.tone(ctx, 'sine', 1568, 1568, 0.28, g * 0.85, 0.11);
      }
      return;
    }

    // cat-meow
    if (event === 'move') {
      this.tone(ctx, 'triangle', 520, 740, 0.07, g * 0.8);
      this.tone(ctx, 'triangle', 740, 490, 0.09, g * 0.7, 0.07);
    } else if (event === 'capture') {
      this.tone(ctx, 'sawtooth', 620, 920, 0.08, g * 0.75);
      this.tone(ctx, 'triangle', 920, 440, 0.14, g * 0.75, 0.07);
    } else if (event === 'check') {
      this.tone(ctx, 'sawtooth', 780, 1150, 0.09, g * 0.8);
      this.tone(ctx, 'triangle', 1150, 620, 0.15, g * 0.75, 0.08);
    } else if (event === 'castle') {
      this.tone(ctx, 'triangle', 460, 620, 0.08, g * 0.75);
      this.tone(ctx, 'triangle', 620, 780, 0.1, g * 0.75, 0.08);
    } else {
      this.tone(ctx, 'triangle', 580, 880, 0.11, g * 0.8);
      this.tone(ctx, 'triangle', 880, 420, 0.22, g * 0.8, 0.1);
    }
  }

  public startObservingChessComMoves(
    getConfig: () => SoundConfig,
    isPaused: () => boolean,
    doc: Document = document,
  ): () => void {
    if (typeof MutationObserver === 'undefined' || !doc.body) {
      return () => undefined;
    }

    const MOVE_LIST_SELECTOR = '.vertical-move-list, wc-simple-move-list, [class*="move-list"]';
    const MOVE_NODE_SELECTOR = '.node, .move-text-component, [data-ply], .move';

    let lastCount = 0;
    let lastSan = '';
    let initialized = false;

    const readMoves = (): string[] => {
      const listEl = doc.querySelector(MOVE_LIST_SELECTOR);
      if (!listEl) return [];
      const nodes = listEl.querySelectorAll(MOVE_NODE_SELECTOR);
      const out: string[] = [];
      for (const n of Array.from(nodes)) {
        const text = (n.textContent ?? '').trim();
        if (text && !/^\d+\.+$/.test(text)) {
          out.push(text);
        }
      }
      return out;
    };

    const initial = readMoves();
    if (initial.length > 0) {
      lastCount = initial.length;
      lastSan = initial[initial.length - 1];
      initialized = true;
    }

    const observer = new MutationObserver((mutations) => {
      if (isPaused()) return;
      const touchesMoveList = mutations.some((m) => {
        if (!(m.target instanceof Element)) return false;
        if (m.target.closest('#betterchess-shadow-host, #betterchess-inline-bots-host')) return false;
        return Boolean(m.target.closest(MOVE_LIST_SELECTOR) || m.target.querySelector?.(MOVE_LIST_SELECTOR));
      });
      if (!touchesMoveList) return;

      const moves = readMoves();
      if (moves.length === 0) {
        lastCount = 0;
        lastSan = '';
        initialized = false;
        return;
      }

      const latest = moves[moves.length - 1];
      if (!initialized) {
        initialized = true;
        lastCount = moves.length;
        lastSan = latest;
        return;
      }

      if (moves.length > lastCount && latest !== lastSan) {
        lastCount = moves.length;
        lastSan = latest;
        this.play(classifySanMoveSound(latest), getConfig());
      } else {
        lastCount = moves.length;
        lastSan = latest;
      }
    });

    observer.observe(doc.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }
}

export const soundEngine = new SoundEngine();
