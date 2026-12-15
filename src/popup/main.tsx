import { Crown, ExternalLink, Palette, Sliders, Swords } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_CONFIG, loadConfig, saveConfig } from '../storage/chromeStorage';
import '../styles/designSystem.css';
import { DEFAULT_THEMES } from '../themes/defaultThemes';
import type { BetterChessConfig } from '../types/config';

const PopupApp: React.FC = () => {
  const [config, setConfig] = useState<BetterChessConfig>(DEFAULT_CONFIG);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    loadConfig().then(setConfig);
  }, []);

  const toggleEnabled = async (enabled: boolean) => {
    const next: BetterChessConfig = {
      ...config,
      settings: { ...config.settings, enabled },
    };
    setConfig(next);
    await saveConfig(next);
  };

  const openArena = (tab: 'arena' | 'studio') => {
    const url = chrome.runtime.getURL(`arena.html?tab=${tab}`);
    chrome.tabs.create({ url });
  };

  const toggleChessComPanel = () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_PANEL' }, (res) => {
      if (chrome.runtime.lastError || !res?.ok) {
        setStatusNote('Open chess.com first to toggle the live sidebar panel.');
      } else {
        window.close();
      }
    });
  };

  const themeName =
    DEFAULT_THEMES.find((t) => t.id === config.activeThemeId)?.name ?? 'Custom Theme';

  return (
    <div style={{ width: 340, background: 'var(--bc-bg)', color: 'var(--bc-text)', padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div className="bc-brand">
          <div className="bc-brand-logo">
            <Crown size={16} />
          </div>
          <div>
            <div className="bc-brand-title">BetterChess</div>
            <div className="bc-brand-sub">v{config.version} · Your Chess. Your Style.</div>
          </div>
        </div>

        <label className="bc-switch" aria-label="Toggle BetterChess">
          <input
            type="checkbox"
            checked={config.settings.enabled}
            onChange={(e) => toggleEnabled(e.target.checked)}
          />
          <span className="bc-switch-track" />
          <span className="bc-switch-thumb" />
        </label>
      </div>

      <div className="bc-card" style={{ marginBottom: 10 }}>
        <div className="bc-row" style={{ padding: 0 }}>
          <span style={{ fontSize: 12, color: 'var(--bc-text-muted)' }}>Active Theme</span>
          <span className="bc-pill purple">
            <Palette size={12} /> {themeName}
          </span>
        </div>
      </div>

      {statusNote && <div className="bc-alert info">{statusNote}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="bc-btn bc-btn-primary" onClick={toggleChessComPanel}>
          <Sliders size={14} /> Toggle Panel on Chess.com
        </button>
        <button className="bc-btn" onClick={() => openArena('arena')}>
          <Swords size={14} /> Open Training Arena (Bots)
        </button>
        <button className="bc-btn" onClick={() => openArena('studio')}>
          <Palette size={14} /> Open Customization Studio
        </button>
        <a
          href="https://www.chess.com/play"
          target="_blank"
          rel="noreferrer"
          className="bc-btn"
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} /> Go to Chess.com
        </a>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<PopupApp />);
