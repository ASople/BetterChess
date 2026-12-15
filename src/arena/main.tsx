import { Crown, Palette, Swords } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DEFAULT_CUSTOM_BOTS } from '../bots/botPresets';
import { FAMOUS_PLAYERS } from '../bots/famousPlayers';
import { LEGACY_BOTS } from '../bots/legacyBots';
import { BetterChessPanel } from '../components/BetterChessPanel';
import { TrainingBoard } from '../components/TrainingBoard';
import {
  appendMatchRecord,
  DEFAULT_CONFIG,
  loadConfig,
  loadCustomBots,
  loadCustomThemes,
  loadLegacyAvatarOverrides,
  loadMatchHistory,
  recordRecentChange,
  saveConfig,
  saveCustomBots,
  saveCustomThemes,
  saveLegacyAvatarOverrides,
  subscribeConfig,
  subscribeLegacyAvatarOverrides,
} from '../storage/chromeStorage';
import '../styles/designSystem.css';
import { DEFAULT_THEMES } from '../themes/defaultThemes';
import type { CustomBot, FamousPlayer, LegacyBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig } from '../types/config';
import type { BetterChessTheme } from '../types/themes';

function famousToCustomBot(player: FamousPlayer, strength?: number): CustomBot {
  const now = new Date().toISOString();
  return {
    id: player.id,
    name: `${player.name} (Fan Style)`,
    avatar: player.avatar,
    description: player.disclaimer,
    displayElo: 2700,
    engineStrength: strength ?? player.defaultStrength,
    style: player.style,
    colorChoice: 'random',
    chatLines: player.chatLines,
    createdAt: now,
    updatedAt: now,
    isPreset: true,
  };
}

const ArenaApp: React.FC = () => {
  const [config, setConfig] = useState<BetterChessConfig>(DEFAULT_CONFIG);
  const [customBots, setCustomBots] = useState<CustomBot[]>(DEFAULT_CUSTOM_BOTS);
  const [customThemes, setCustomThemes] = useState<BetterChessTheme[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [legacyAvatarOverrides, setLegacyAvatarOverrides] = useState<Record<string, string>>({});
  const [previewTheme, setPreviewTheme] = useState<BetterChessTheme | null>(null);

  const params = new URLSearchParams(window.location.search);
  const isEmbedded = params.get('embedded') === '1';
  const isDocked = params.get('docked') === '1';
  const [boardPx, setBoardPx] = useState<number | undefined>(
    () => Number(params.get('boardPx')) || undefined,
  );
  const [sidebarGap, setSidebarGap] = useState<number | undefined>(
    () => Number(params.get('gap')) || undefined,
  );
  const initialTab = params.get('tab') === 'studio' ? 'studio' : 'arena';
  const [activeTab, setActiveTab] = useState<'arena' | 'studio'>(initialTab);
  const [activeBot, setActiveBot] = useState<CustomBot>(DEFAULT_CUSTOM_BOTS[0]);

  useEffect(() => {
    if (!isDocked) return;
    const onMetricsMessage = (event: MessageEvent) => {
      if (
        (event.origin.endsWith('.chess.com') || event.origin === 'https://chess.com') &&
        event.data?.type === 'BETTERCHESS_STAGE_METRICS'
      ) {
        if (typeof event.data.boardPx === 'number') setBoardPx(event.data.boardPx);
        if (typeof event.data.gap === 'number') setSidebarGap(event.data.gap);
      }
    };
    window.addEventListener('message', onMetricsMessage);
    return () => window.removeEventListener('message', onMetricsMessage);
  }, [isDocked]);

  useEffect(() => {
    if (!isDocked) return;
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    const prevBodyMargin = document.body.style.margin;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.margin = '0';
    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
      document.body.style.margin = prevBodyMargin;
    };
  }, [isDocked]);

  useEffect(() => {
    if (!isEmbedded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.parent.postMessage({ type: 'BETTERCHESS_CLOSE_EMBEDDED_ARENA' }, '*');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEmbedded]);

  useEffect(() => {
    Promise.all([
      loadConfig(),
      loadCustomBots(DEFAULT_CUSTOM_BOTS),
      loadCustomThemes(),
      loadMatchHistory(),
      loadLegacyAvatarOverrides(),
    ]).then(([cfg, bots, themes, history, avatarOverrides]) => {
      setConfig(cfg);
      setCustomBots(bots);
      setCustomThemes(themes);
      setMatchHistory(history);
      setLegacyAvatarOverrides(avatarOverrides);

      const botId = params.get('botId');
      const famousId = params.get('famousId');
      const legacyId = params.get('legacyId');

      if (botId) {
        const found = bots.find((b) => b.id === botId);
        if (found) setActiveBot(found);
      } else if (famousId) {
        const fp = FAMOUS_PLAYERS.find((p) => p.id === famousId);
        if (fp) setActiveBot(famousToCustomBot(fp));
      } else if (legacyId) {
        const lb = LEGACY_BOTS.find((l) => l.id === legacyId);
        if (lb) {
          setActiveBot({
            ...lb.recreationBot,
            avatar: avatarOverrides[lb.id] ?? lb.recreationBot.avatar,
          });
        }
      } else if (bots.length > 0) {
        setActiveBot(bots[0]);
      }
    });

    const unsubCfg = subscribeConfig(setConfig);
    const unsubAvatars = subscribeLegacyAvatarOverrides(setLegacyAvatarOverrides);
    return () => {
      unsubCfg();
      unsubAvatars();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const legacyMatch = LEGACY_BOTS.find((lb) => lb.recreationBot.id === activeBot.id);
    if (!legacyMatch) return;
    const nextAvatar = legacyAvatarOverrides[legacyMatch.id] ?? legacyMatch.recreationBot.avatar;
    if (nextAvatar !== activeBot.avatar) {
      setActiveBot((prev) => ({ ...prev, avatar: nextAvatar }));
    }
  }, [legacyAvatarOverrides, activeBot.id, activeBot.avatar]);

  const handleChangeLegacyAvatar = (botId: string, dataUrl: string | null) => {
    const next = { ...legacyAvatarOverrides };
    if (dataUrl) next[botId] = dataUrl;
    else delete next[botId];
    setLegacyAvatarOverrides(next);
    saveLegacyAvatarOverrides(next);
  };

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

  const handleRecordMatch = async (record: MatchRecord) => {
    const next = await appendMatchRecord(record);
    setMatchHistory(next);
  };

  if (isEmbedded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: isDocked ? 'transparent' : '#262421',
          color: 'var(--bc-text)',
          padding: isDocked ? '0' : '12px 16px',
          boxSizing: 'border-box',
        }}
      >
        <TrainingBoard
          bot={activeBot}
          config={
            previewTheme
              ? { ...config, board: previewTheme.board, pieces: previewTheme.pieces }
              : config
          }
          onRecordMatch={handleRecordMatch}
          embedded
          docked={isDocked}
          boardPx={boardPx}
          sidebarGap={sidebarGap}
          onCloseEmbedded={() =>
            window.parent.postMessage({ type: 'BETTERCHESS_CLOSE_EMBEDDED_ARENA' }, '*')
          }
          onOpenFullTab={() =>
            window.parent.postMessage({ type: 'BETTERCHESS_OPEN_FULL_TAB' }, '*')
          }
        />
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at top right, #1d1138 0%, #0a0b10 55%)',
        color: 'var(--bc-text)',
        padding: '20px 28px',
      }}
    >
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div className="bc-brand">
            <div className="bc-brand-logo" style={{ width: 38, height: 38 }}>
              <Crown size={20} />
            </div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 800 }}>BetterChess Studio &amp; Arena</div>
              <div style={{ fontSize: 12, color: 'var(--bc-text-muted)' }}>
                Your Chess. Your Rules. Your Style.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`bc-btn ${activeTab === 'arena' ? 'bc-btn-primary' : ''}`}
              onClick={() => setActiveTab('arena')}
            >
              <Swords size={15} /> Training Arena
            </button>
            <button
              className={`bc-btn ${activeTab === 'studio' ? 'bc-btn-primary' : ''}`}
              onClick={() => setActiveTab('studio')}
            >
              <Palette size={15} /> Customization Studio
            </button>
          </div>
        </div>

        {activeTab === 'arena' && (
          <>
            <div className="bc-card" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Choose Opponent:</span>
              {customBots.map((b) => (
                <button
                  key={b.id}
                  className={`bc-btn bc-btn-sm ${activeBot.id === b.id ? 'bc-btn-primary' : ''}`}
                  onClick={() => setActiveBot(b)}
                >
                  {b.name} ({b.displayElo})
                </button>
              ))}
              {FAMOUS_PLAYERS.map((fp) => (
                <button
                  key={fp.id}
                  className={`bc-btn bc-btn-sm ${activeBot.id === fp.id ? 'bc-btn-primary' : ''}`}
                  onClick={() => setActiveBot(famousToCustomBot(fp))}
                >
                  {fp.name}
                </button>
              ))}
            </div>

            <TrainingBoard
              bot={activeBot}
              config={previewTheme ? { ...config, board: previewTheme.board, pieces: previewTheme.pieces } : config}
              onRecordMatch={handleRecordMatch}
            />
          </>
        )}

        {activeTab === 'studio' && (
          <div
            style={{
              height: 680,
              borderRadius: 14,
              overflow: 'hidden',
              border: '1px solid var(--bc-border)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
            }}
          >
            <BetterChessPanel
              config={config}
              themes={allThemes}
              customBots={customBots}
              matchHistory={matchHistory}
              adapterHealth={{
                isChessCom: false,
                boardFound: false,
                boardSelectorMatched: null,
                lastCheckedAt: new Date().toISOString(),
              }}
              previewTheme={previewTheme}
              onUpdateConfig={handleUpdateConfig}
              onApplyTheme={handleApplyTheme}
              onPreviewTheme={setPreviewTheme}
              onCreateTheme={handleCreateTheme}
              onDeleteTheme={handleDeleteTheme}
              onImportTheme={handleImportTheme}
              onSaveBots={handleSaveBots}
              onResetAll={() => handleUpdateConfig(DEFAULT_CONFIG, 'Reset all settings to defaults')}
              onOpenArena={() => setActiveTab('arena')}
              onPlayCustomBot={(bot: CustomBot) => {
                setActiveBot(bot);
                setActiveTab('arena');
              }}
              onPlayFamousPlayer={(player: FamousPlayer, strength: number) => {
                setActiveBot(famousToCustomBot(player, strength));
                setActiveTab('arena');
              }}
              onPlayLegacyBot={(bot: LegacyBot) => {
                setActiveBot({
                  ...bot.recreationBot,
                  avatar: legacyAvatarOverrides[bot.id] ?? bot.recreationBot.avatar,
                });
                setActiveTab('arena');
              }}
              legacyAvatarOverrides={legacyAvatarOverrides}
              onChangeLegacyAvatar={handleChangeLegacyAvatar}
            />
          </div>
        )}
      </div>
    </div>
  );
};

if (new URLSearchParams(window.location.search).get('docked') === '1') {
  document.documentElement.classList.add('bc-docked');
  document.documentElement.style.colorScheme = 'dark';
  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
  document.body.style.margin = '0';
}

createRoot(document.getElementById('root')!).render(<ArenaApp />);
