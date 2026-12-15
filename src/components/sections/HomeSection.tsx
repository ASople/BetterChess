import { Crown, Grid2x2, Image, Palette, Play, Sparkles } from 'lucide-react';
import React from 'react';
import type { BetterChessConfig, NavSectionId } from '../../types/config';
import type { BetterChessTheme } from '../../types/themes';
import { LiveBoardPreview } from '../LiveBoardPreview';

interface HomeSectionProps {
  config: BetterChessConfig;
  themes: BetterChessTheme[];
  onToggleEnabled: (enabled: boolean) => void;
  onNavigate: (section: NavSectionId) => void;
  onOpenArena: () => void;
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  config,
  themes,
  onToggleEnabled,
  onNavigate,
  onOpenArena,
}) => {
  const activeTheme =
    themes.find((t) => t.id === config.activeThemeId)?.name ?? 'Custom Setup';

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Home Overview</h2>
      <p className="bc-section-desc">
        Your Chess. Your Rules. Your Style. Changes apply live without reloading Chess.com.
      </p>

      <div className="bc-card">
        <div className="bc-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>BetterChess Customization</div>
            <div style={{ fontSize: 11, color: 'var(--bc-text-muted)' }}>
              {config.settings.enabled
                ? 'Active on Chess.com & Studio preview'
                : 'Paused — Chess.com shows default visuals'}
            </div>
          </div>
          <label className="bc-switch" aria-label="Toggle BetterChess">
            <input
              type="checkbox"
              checked={config.settings.enabled}
              onChange={(e) => onToggleEnabled(e.target.checked)}
            />
            <span className="bc-switch-track" />
            <span className="bc-switch-thumb" />
          </label>
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Live Board Preview</span>
          <span className="bc-pill purple">
            <Palette size={12} /> {activeTheme}
          </span>
        </div>
        <LiveBoardPreview config={config} size={208} />
      </div>

      <div className="bc-grid-3" style={{ marginBottom: 12 }}>
        <button className="bc-btn" onClick={() => onNavigate('background')}>
          <Image size={14} /> Background
        </button>
        <button className="bc-btn" onClick={() => onNavigate('board')}>
          <Grid2x2 size={14} /> Board
        </button>
        <button className="bc-btn" onClick={() => onNavigate('pieces')}>
          <Crown size={14} /> Pieces
        </button>
      </div>

      <div className="bc-card">
        <div className="bc-row" style={{ paddingTop: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--bc-text-muted)' }}>Installed Themes</span>
          <span className="bc-pill">{themes.length} themes</span>
        </div>
        <div className="bc-row" style={{ paddingBottom: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--bc-text-muted)' }}>Offline Bot Arena</span>
          <button className="bc-btn bc-btn-primary bc-btn-sm" onClick={onOpenArena}>
            <Play size={12} /> Open Training Arena
          </button>
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Recent Changes</span>
          <Sparkles size={13} color="var(--bc-purple)" />
        </div>
        {config.settings.recentChanges.length === 0 ? (
          <div style={{ fontSize: 11, color: 'var(--bc-text-muted)' }}>No recent edits yet.</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: 'var(--bc-text-muted)' }}>
            {config.settings.recentChanges.map((item) => (
              <li key={item} style={{ marginBottom: 3 }}>
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
