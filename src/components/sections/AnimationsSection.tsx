import { RotateCcw, Sparkles, Upload, Volume2 } from 'lucide-react';
import React, { useState } from 'react';
import { SOUND_PACKS, soundEngine } from '../../customization/soundEngine';
import type {
  AnimationsConfig,
  AppearAnimationStyle,
  CaptureEffectStyle,
  MoveAnimationStyle,
  SoundConfig,
  SoundEventType,
} from '../../types/config';
import { readAudioAsDataUrl } from '../../utils/avatarProcessor';

interface AnimationsSectionProps {
  animations: AnimationsConfig;
  sounds: SoundConfig;
  performanceMode: boolean;
  onChange: (next: AnimationsConfig, label: string) => void;
  onChangeSounds: (next: SoundConfig, label: string) => void;
}

export const AnimationsSection: React.FC<AnimationsSectionProps> = ({
  animations,
  sounds,
  performanceMode,
  onChange,
  onChangeSounds,
}) => {
  const [demoStep, setDemoStep] = useState(0);
  const [soundError, setSoundError] = useState<string | null>(null);

  const handleUploadSound = async (eventType: SoundEventType, file: File | null) => {
    if (!file) return;
    setSoundError(null);
    try {
      const dataUrl = await readAudioAsDataUrl(file);
      const next: SoundConfig = {
        ...sounds,
        enabled: true,
        customSoundDataUrls: { ...sounds.customSoundDataUrls, [eventType]: dataUrl },
        customSoundNames: { ...sounds.customSoundNames, [eventType]: file.name },
      };
      onChangeSounds(next, `Uploaded ${eventType} sound: ${file.name}`);
      soundEngine.play(eventType, next);
    } catch (err) {
      setSoundError(err instanceof Error ? err.message : 'Failed to load audio file.');
    }
  };

  const handleResetSound = (eventType: SoundEventType) => {
    const nextUrls = { ...sounds.customSoundDataUrls };
    const nextNames = { ...sounds.customSoundNames };
    delete nextUrls[eventType];
    delete nextNames[eventType];
    onChangeSounds(
      { ...sounds, customSoundDataUrls: nextUrls, customSoundNames: nextNames },
      `Reset custom ${eventType} sound`,
    );
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Animated Pieces &amp; Effects</h2>
      <p className="bc-section-desc">
        Smooth piece transitions, capture bursts, and hover highlights without touching Chess.com move sync.
      </p>

      {performanceMode && (
        <div className="bc-alert info">
          Performance Mode is enabled in Settings — heavy animations are automatically disabled.
        </div>
      )}

      <div className="bc-card">
        <div className="bc-row">
          <div>
            <div style={{ fontWeight: 600 }}>Enable Piece Animations</div>
            <div style={{ fontSize: 11, color: 'var(--bc-text-muted)' }}>
              Turn off anytime for maximum FPS on low-end PCs.
            </div>
          </div>
          <label className="bc-switch">
            <input
              type="checkbox"
              checked={animations.enabled}
              onChange={(e) =>
                onChange(
                  { ...animations, enabled: e.target.checked },
                  `${e.target.checked ? 'Enabled' : 'Disabled'} animations`,
                )
              }
            />
            <span className="bc-switch-track" />
            <span className="bc-switch-thumb" />
          </label>
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Motion &amp; Capture Styles</div>

        <div className="bc-grid-2" style={{ marginBottom: 10 }}>
          <div>
            <label className="bc-label">Move Curve</label>
            <select
              className="bc-select"
              value={animations.moveStyle}
              onChange={(e) =>
                onChange(
                  { ...animations, moveStyle: e.target.value as MoveAnimationStyle },
                  `Move animation: ${e.target.value}`,
                )
              }
            >
              <option value="smooth">Smooth Ease</option>
              <option value="spring">Spring Bounce</option>
              <option value="glide">Silky Glide</option>
              <option value="instant">Instant</option>
            </select>
          </div>
          <div>
            <label className="bc-label">Piece Appear</label>
            <select
              className="bc-select"
              value={animations.appearStyle}
              onChange={(e) =>
                onChange(
                  { ...animations, appearStyle: e.target.value as AppearAnimationStyle },
                  `Appear style: ${e.target.value}`,
                )
              }
            >
              <option value="pop">Pop In</option>
              <option value="fade">Fade In</option>
              <option value="none">None</option>
            </select>
          </div>
          <div>
            <label className="bc-label">Capture Effect</label>
            <select
              className="bc-select"
              value={animations.captureEffect}
              onChange={(e) =>
                onChange(
                  { ...animations, captureEffect: e.target.value as CaptureEffectStyle },
                  `Capture effect: ${e.target.value}`,
                )
              }
            >
              <option value="burst">Violet Burst</option>
              <option value="shockwave">Shockwave Ring</option>
              <option value="flash">Flash Highlight</option>
              <option value="none">None</option>
            </select>
          </div>
          <div>
            <label className="bc-label">Speed ({animations.speed.toFixed(2)}x)</label>
            <input
              type="range"
              className="bc-slider"
              min={0.5}
              max={2.0}
              step={0.05}
              value={animations.speed}
              onChange={(e) =>
                onChange(
                  { ...animations, speed: Number(e.target.value) },
                  `Animation speed ${e.target.value}x`,
                )
              }
            />
          </div>
        </div>

        {[
          { key: 'moveTrail', label: 'Move Trail Glow' },
          { key: 'pieceHighlight', label: 'Hover Piece Highlight' },
          { key: 'particles', label: 'Capture Particles' },
        ].map((item) => (
          <div className="bc-row" key={item.key}>
            <span style={{ fontSize: 12 }}>{item.label}</span>
            <label className="bc-switch">
              <input
                type="checkbox"
                checked={Boolean(animations[item.key as keyof AnimationsConfig])}
                onChange={(e) =>
                  onChange(
                    { ...animations, [item.key]: e.target.checked },
                    `Toggled ${item.label}`,
                  )
                }
              />
              <span className="bc-switch-track" />
              <span className="bc-switch-thumb" />
            </label>
          </div>
        ))}
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Interactive Motion Test</span>
          <button
            className="bc-btn bc-btn-sm bc-btn-primary"
            onClick={() => setDemoStep((s) => s + 1)}
          >
            <Sparkles size={12} /> Test Move
          </button>
        </div>
        <div
          style={{
            height: 54,
            borderRadius: 8,
            background: '#090b12',
            border: '1px solid var(--bc-border)',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            padding: '0 16px',
          }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
              transform: `translateX(${demoStep % 2 === 0 ? 0 : 190}px)`,
              transition: animations.enabled
                ? `transform ${Math.round(220 / animations.speed)}ms ${
                    animations.moveStyle === 'spring'
                      ? 'cubic-bezier(0.34, 1.56, 0.64, 1)'
                      : 'cubic-bezier(0.22, 1, 0.36, 1)'
                  }`
                : 'none',
              boxShadow: animations.moveTrail ? '0 0 16px rgba(139, 92, 246, 0.8)' : 'none',
            }}
          />
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Volume2 size={15} color="#a78bfa" /> Custom Sound FX Packs
          </span>
          <label className="bc-switch">
            <input
              type="checkbox"
              checked={sounds.enabled}
              onChange={(e) =>
                onChangeSounds(
                  { ...sounds, enabled: e.target.checked },
                  `${e.target.checked ? 'Enabled' : 'Disabled'} Sound FX`,
                )
              }
            />
            <span className="bc-switch-track" />
            <span className="bc-switch-thumb" />
          </label>
        </div>

        <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', marginBottom: 10 }}>
          Plays on both the BetterChess Training Board and live Chess.com moves.
        </div>

        <div className="bc-slider-row">
          <div className="bc-slider-head">
            <span>Volume</span>
            <span>{sounds.volume}%</span>
          </div>
          <input
            type="range"
            className="bc-slider"
            min={0}
            max={100}
            value={sounds.volume}
            onChange={(e) =>
              onChangeSounds(
                { ...sounds, volume: Number(e.target.value) },
                `Sound volume ${e.target.value}%`,
              )
            }
          />
        </div>

        <div className="bc-grid-2" style={{ marginBottom: 10 }}>
          {SOUND_PACKS.map((pack) => {
            const selected = sounds.pack === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                className={`bc-preset-card ${selected ? 'selected' : ''}`}
                onClick={() => {
                  const next: SoundConfig = {
                    ...sounds,
                    pack: pack.id,
                    enabled: pack.id === 'off' ? sounds.enabled : true,
                  };
                  onChangeSounds(next, `Sound pack: ${pack.name}`);
                  if (pack.id !== 'off') {
                    soundEngine.play('move', next);
                  }
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 12 }}>{pack.name}</div>
                <div style={{ fontSize: 10, color: 'var(--bc-text-muted)', marginTop: 2 }}>
                  {pack.tagline}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {(
            [
              ['move', 'Move'],
              ['capture', 'Capture'],
              ['check', 'Check'],
              ['castle', 'Castle'],
              ['gameEnd', 'Game End'],
            ] as [SoundEventType, string][]
          ).map(([ev, label]) => (
            <button
              key={ev}
              type="button"
              className="bc-btn bc-btn-sm"
              onClick={() => soundEngine.play(ev, sounds)}
            >
              <Volume2 size={11} /> {label}
            </button>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--bc-border)', paddingTop: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6 }}>
            Custom Audio Clips (MP3 / WAV / OGG, max 512 KB)
          </div>
          {soundError && <div className="bc-alert error">{soundError}</div>}
          {(['move', 'capture', 'check'] as const).map((ev) => {
            const fileName = sounds.customSoundNames[ev];
            return (
              <div className="bc-row" key={ev} style={{ padding: '4px 0' }}>
                <div style={{ fontSize: 11 }}>
                  <strong style={{ textTransform: 'capitalize' }}>{ev}:</strong>{' '}
                  <span style={{ color: 'var(--bc-text-muted)' }}>
                    {fileName ?? 'Built-in pack'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={11} /> Upload
                    <input
                      type="file"
                      accept=".mp3,.wav,.ogg,audio/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        handleUploadSound(ev, e.target.files?.[0] ?? null);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  {fileName && (
                    <button
                      type="button"
                      className="bc-btn bc-btn-sm"
                      onClick={() => handleResetSound(ev)}
                    >
                      <RotateCcw size={11} /> Reset
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
