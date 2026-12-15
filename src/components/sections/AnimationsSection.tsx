import { Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import type {
  AnimationsConfig,
  AppearAnimationStyle,
  CaptureEffectStyle,
  MoveAnimationStyle,
} from '../../types/config';

interface AnimationsSectionProps {
  animations: AnimationsConfig;
  performanceMode: boolean;
  onChange: (next: AnimationsConfig, label: string) => void;
}

export const AnimationsSection: React.FC<AnimationsSectionProps> = ({
  animations,
  performanceMode,
  onChange,
}) => {
  const [demoStep, setDemoStep] = useState(0);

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
    </div>
  );
};
