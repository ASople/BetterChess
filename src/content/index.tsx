import { Crown } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChessComAdapter, isPlayComputerPath, type AdapterHealth } from '../adapters/chessComAdapter';
import { DEFAULT_CUSTOM_BOTS } from '../bots/botPresets';
import { BetterChessPanel } from '../components/BetterChessPanel';
import { ComputerPageShelf } from '../components/ComputerPageShelf';
import { StyleManager } from '../customization/styleManager';
import {
  DEFAULT_CONFIG,
  loadConfig,
  loadCustomBots,
  loadCustomThemes,
  loadMatchHistory,
  recordRecentChange,
  saveConfig,
  saveCustomBots,
  saveCustomThemes,
  subscribeConfig,
} from '../storage/chromeStorage';
import designSystemCss from '../styles/designSystem.css?inline';
import { DEFAULT_THEMES } from '../themes/defaultThemes';
import type { CustomBot, FamousPlayer, LegacyBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig } from '../types/config';
import type { BetterChessTheme } from '../types/themes';

const HOST_ID = 'betterchess-shadow-host';

const ContentOverlayApp: React.FC<{
  adapter: ChessComAdapter;
  styleManager: StyleManager;
}> = ({ adapter, styleManager }) => {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<BetterChessConfig>(DEFAULT_CONFIG);
  const [customBots, setCustomBots] = useState<CustomBot[]>(DEFAULT_CUSTOM_BOTS);
  const [customThemes, setCustomThemes] = useState<BetterChessTheme[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [previewTheme, setPreviewTheme] = useState<BetterChessTheme | null>(null);
  const [health, setHealth] = useState<AdapterHealth>(() => adapter.inspectHealth());
  const [onComputerPage, setOnComputerPage] = useState(() =>
    isPlayComputerPath(window.location.pathname),
  );

  const applyEffectiveConfig = (cfg: BetterChessConfig, preview: BetterChessTheme | null) => {
    const effective: BetterChessConfig = preview
      ? {
          ...cfg,
          background: preview.background,
          board: preview.board,
          pieces: preview.pieces,
          animations: preview.animations,
        }
      : cfg;
    styleManager.applyAll(effective);
  };

  useEffect(() => {
    Promise.all([
      loadConfig(),
      loadCustomBots(DEFAULT_CUSTOM_BOTS),
      loadCustomThemes(),
      loadMatchHistory(),
    ]).then(([cfg, bots, themes, history]) => {
      setConfig(cfg);
      setCustomBots(bots);
      setCustomThemes(themes);
      setMatchHistory(history);
      applyEffectiveConfig(cfg, null);
    });

    const unsubStorage = subscribeConfig((nextCfg) => {
      setConfig(nextCfg);
      applyEffectiveConfig(nextCfg, null);
    });

    adapter.startObserving(() => {
      setHealth(adapter.inspectHealth());
      setOnComputerPage(isPlayComputerPath(window.location.pathname));
      loadConfig().then((latest) => applyEffectiveConfig(latest, null));
    });

    const onRuntimeMsg = (
      msg: { type?: string },
      _sender: chrome.runtime.MessageSender,
      sendResponse: (response: { ok: boolean }) => void,
    ) => {
      if (msg?.type === 'TOGGLE_PANEL') {
        setOpen((prev) => !prev);
        sendResponse({ ok: true });
        return true;
      }
      return false;
    };

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(onRuntimeMsg);
    }

    return () => {
      unsubStorage();
      adapter.stopObserving();
      if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(onRuntimeMsg);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyEffectiveConfig(config, previewTheme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, previewTheme]);

  const allThemes = useMemo(() => [...DEFAULT_THEMES, ...customThemes], [customThemes]);

  const handleUpdateConfig = (next: BetterChessConfig, label?: string) => {
    const updated = label ? recordRecentChange(next, label) : next;
    setConfig(updated);
    saveConfig(updated);
  };

  const handleApplyTheme = (theme: BetterChessTheme) => {
    handleUpdateConfig(
      {
        ...config,
        activeThemeId: theme.id,
        background: structuredClone(theme.background),
        board: structuredClone(theme.board),
        pieces: structuredClone(theme.pieces),
        animations: structuredClone(theme.animations),
      },
      `Applied theme: ${theme.name}`,
    );
  };

  const handleCreateTheme = (name: string, description: string) => {
    const created: BetterChessTheme = {
      id: `theme-${Date.now()}`,
      name,
      description,
      accentColor: config.board.moveHighlightColor,
      secondaryColor: config.board.darkSquare,
      isBuiltIn: false,
      background: structuredClone(config.background),
      board: structuredClone(config.board),
      pieces: structuredClone(config.pieces),
      animations: structuredClone(config.animations),
    };
    const next = [created, ...customThemes];
    setCustomThemes(next);
    saveCustomThemes(next);
    handleUpdateConfig({ ...config, activeThemeId: created.id }, `Created theme: ${name}`);
  };

  const handleDeleteTheme = (themeId: string) => {
    const next = customThemes.filter((t) => t.id !== themeId);
    setCustomThemes(next);
    saveCustomThemes(next);
  };

  const handleImportTheme = (theme: BetterChessTheme) => {
    const next = [theme, ...customThemes];
    setCustomThemes(next);
    saveCustomThemes(next);
  };

  const handleSaveBots = (next: CustomBot[]) => {
    setCustomBots(next);
    saveCustomBots(next);
  };

  const openArena = (params?: { botId?: string; famousId?: string; legacyId?: string }) => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'OPEN_ARENA', ...params });
    }
  };

  return (
    <>
      {onComputerPage && config.settings.enabled && !open && (
        <ComputerPageShelf
          customBots={customBots}
          onPlayLegacy={(bot) => openArena({ legacyId: bot.id })}
          onPlayCustom={(bot) => openArena({ botId: bot.id })}
          onPlayFamous={(player) => openArena({ famousId: player.id })}
        />
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Open BetterChess Customization Panel"
          style={{
            position: 'fixed',
            right: 16,
            bottom: 20,
            zIndex: 2147483640,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 14px',
            borderRadius: 999,
            border: '1px solid rgba(139, 92, 246, 0.55)',
            background: 'linear-gradient(135deg, #16142a 0%, #261b4d 100%)',
            color: '#ffffff',
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 13,
            fontWeight: 700,
            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
            cursor: 'pointer',
          }}
        >
          <Crown size={16} color="#a78bfa" />
          <span>BetterChess</span>
        </button>
      )}

      {open && (
        <div
          style={{
            position: 'fixed',
            top: 12,
            right: 12,
            bottom: 12,
            width: 470,
            maxWidth: 'calc(100vw - 24px)',
            zIndex: 2147483645,
            borderRadius: 14,
            overflow: 'hidden',
            border: '1px solid rgba(139, 92, 246, 0.42)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          }}
        >
          <BetterChessPanel
            config={config}
            themes={allThemes}
            customBots={customBots}
            matchHistory={matchHistory}
            adapterHealth={health}
            previewTheme={previewTheme}
            onUpdateConfig={handleUpdateConfig}
            onApplyTheme={handleApplyTheme}
            onPreviewTheme={setPreviewTheme}
            onCreateTheme={handleCreateTheme}
            onDeleteTheme={handleDeleteTheme}
            onImportTheme={handleImportTheme}
            onSaveBots={handleSaveBots}
            onResetAll={() => handleUpdateConfig(DEFAULT_CONFIG, 'Reset all settings')}
            onOpenArena={openArena}
            onPlayCustomBot={(bot: CustomBot) => openArena({ botId: bot.id })}
            onPlayFamousPlayer={(player: FamousPlayer) => openArena({ famousId: player.id })}
            onPlayLegacyBot={(bot: LegacyBot) => openArena({ legacyId: bot.id })}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </>
  );
};

function mountBetterChessOverlay() {
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = designSystemCss;
  shadow.appendChild(style);

  const mountNode = document.createElement('div');
  shadow.appendChild(mountNode);

  const adapter = new ChessComAdapter();
  const styleManager = new StyleManager();

  createRoot(mountNode).render(
    <ContentOverlayApp adapter={adapter} styleManager={styleManager} />,
  );
}

mountBetterChessOverlay();
