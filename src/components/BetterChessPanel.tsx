import {
  Bot,
  Crown,
  Grid2x2,
  History,
  Home,
  Image,
  Palette,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AdapterHealth } from '../adapters/chessComAdapter';
import type { CustomBot, FamousPlayer, LegacyBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig, NavSectionId } from '../types/config';
import type { BetterChessTheme } from '../types/themes';
import { AnimationsSection } from './sections/AnimationsSection';
import { BackgroundSection } from './sections/BackgroundSection';
import { BoardSection } from './sections/BoardSection';
import { CustomBotsSection } from './sections/CustomBotsSection';
import { HomeSection } from './sections/HomeSection';
import { LegacyBotsSection } from './sections/LegacyBotsSection';
import { PiecesSection } from './sections/PiecesSection';
import { SettingsSection } from './sections/SettingsSection';
import { ThemesSection } from './sections/ThemesSection';

interface BetterChessPanelProps {
  config: BetterChessConfig;
  themes: BetterChessTheme[];
  customBots: CustomBot[];
  matchHistory: MatchRecord[];
  adapterHealth: AdapterHealth;
  previewTheme: BetterChessTheme | null;
  onUpdateConfig: (next: BetterChessConfig, label?: string) => void;
  onApplyTheme: (theme: BetterChessTheme) => void;
  onPreviewTheme: (theme: BetterChessTheme | null) => void;
  onCreateTheme: (name: string, description: string) => void;
  onDeleteTheme: (themeId: string) => void;
  onImportTheme: (theme: BetterChessTheme) => void;
  onSaveBots: (bots: CustomBot[]) => void;
  onResetAll: () => void;
  onOpenArena: (params?: { botId?: string; famousId?: string; legacyId?: string }) => void;
  onPlayCustomBot?: (bot: CustomBot) => void;
  onPlayFamousPlayer?: (player: FamousPlayer, strength: number) => void;
  onPlayLegacyBot?: (bot: LegacyBot) => void;
  legacyAvatarOverrides?: Record<string, string>;
  onChangeLegacyAvatar?: (botId: string, dataUrl: string | null) => void;
  onClose?: () => void;
}

const NAV_ITEMS: { id: NavSectionId; label: string; icon: React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: <Home size={14} /> },
  { id: 'background', label: 'Background', icon: <Image size={14} /> },
  { id: 'board', label: 'Board', icon: <Grid2x2 size={14} /> },
  { id: 'pieces', label: 'Pieces', icon: <Crown size={14} /> },
  { id: 'animations', label: 'Animations', icon: <Sparkles size={14} /> },
  { id: 'legacy-bots', label: 'Legacy Bots', icon: <History size={14} /> },
  { id: 'custom-bots', label: 'Custom Bots', icon: <Bot size={14} /> },
  { id: 'themes', label: 'Themes', icon: <Palette size={14} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={14} /> },
];

export const BetterChessPanel: React.FC<BetterChessPanelProps> = ({
  config,
  themes,
  customBots,
  matchHistory,
  adapterHealth,
  previewTheme,
  onUpdateConfig,
  onApplyTheme,
  onPreviewTheme,
  onCreateTheme,
  onDeleteTheme,
  onImportTheme,
  onSaveBots,
  onResetAll,
  onOpenArena,
  onPlayCustomBot,
  onPlayFamousPlayer,
  onPlayLegacyBot,
  legacyAvatarOverrides,
  onChangeLegacyAvatar,
  onClose,
}) => {
  const [activeSection, setActiveSection] = useState<NavSectionId>('home');
  const displayConfig: BetterChessConfig = previewTheme
    ? {
        ...config,
        background: previewTheme.background,
        board: previewTheme.board,
        pieces: previewTheme.pieces,
        animations: previewTheme.animations,
      }
    : config;

  return (
    <div className="bc-shell">
      <header className="bc-header">
        <div className="bc-brand">
          <div className="bc-brand-logo">
            <Crown size={17} />
          </div>
          <div>
            <div className="bc-brand-title">BetterChess</div>
            <div className="bc-brand-sub">v{config.version} · Your Chess. Your Style.</div>
          </div>
        </div>

        <div className="bc-header-actions">
          <span className={`bc-pill ${config.settings.enabled ? 'active' : ''}`}>
            {config.settings.enabled ? 'Active' : 'Paused'}
          </span>
          {onClose && (
            <button
              className="bc-icon-btn"
              onClick={onClose}
              title="Close BetterChess panel"
              aria-label="Close BetterChess panel"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </header>

      <div className="bc-body">
        <nav className="bc-nav" aria-label="BetterChess navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`bc-nav-btn ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => setActiveSection(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <main className="bc-main">
          {activeSection === 'home' && (
            <HomeSection
              config={displayConfig}
              themes={themes}
              onToggleEnabled={(enabled) =>
                onUpdateConfig(
                  { ...config, settings: { ...config.settings, enabled } },
                  enabled ? 'Enabled BetterChess' : 'Paused BetterChess',
                )
              }
              onNavigate={setActiveSection}
              onOpenArena={() => onOpenArena()}
            />
          )}

          {activeSection === 'background' && (
            <BackgroundSection
              background={displayConfig.background}
              performanceMode={config.settings.performanceMode}
              onChange={(background, label) =>
                onUpdateConfig({ ...config, background }, label)
              }
            />
          )}

          {activeSection === 'board' && (
            <BoardSection
              board={displayConfig.board}
              onChange={(board, label) =>
                onUpdateConfig({ ...config, activeThemeId: 'custom', board }, label)
              }
            />
          )}

          {activeSection === 'pieces' && (
            <PiecesSection
              pieces={displayConfig.pieces}
              onChange={(pieces, label) =>
                onUpdateConfig({ ...config, activeThemeId: 'custom', pieces }, label)
              }
            />
          )}

          {activeSection === 'animations' && (
            <AnimationsSection
              animations={displayConfig.animations}
              sounds={displayConfig.sounds}
              performanceMode={config.settings.performanceMode}
              onChange={(animations, label) =>
                onUpdateConfig({ ...config, animations }, label)
              }
              onChangeSounds={(sounds, label) =>
                onUpdateConfig({ ...config, sounds }, label)
              }
            />
          )}

          {activeSection === 'legacy-bots' && (
            <LegacyBotsSection
              avatarOverrides={legacyAvatarOverrides}
              onChangeLegacyAvatar={onChangeLegacyAvatar}
              onPlayLegacy={(bot) =>
                onPlayLegacyBot ? onPlayLegacyBot(bot) : onOpenArena({ legacyId: bot.id })
              }
            />
          )}

          {activeSection === 'custom-bots' && (
            <CustomBotsSection
              bots={customBots}
              matchHistory={matchHistory}
              onSaveBots={onSaveBots}
              onPlayCustomBot={(bot) =>
                onPlayCustomBot ? onPlayCustomBot(bot) : onOpenArena({ botId: bot.id })
              }
              onPlayFamousPlayer={(player, strength) =>
                onPlayFamousPlayer
                  ? onPlayFamousPlayer(player, strength)
                  : onOpenArena({ famousId: player.id })
              }
            />
          )}

          {activeSection === 'themes' && (
            <ThemesSection
              config={config}
              themes={themes}
              previewTheme={previewTheme}
              onApplyTheme={onApplyTheme}
              onPreviewTheme={onPreviewTheme}
              onCreateTheme={onCreateTheme}
              onDeleteTheme={onDeleteTheme}
              onImportTheme={onImportTheme}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              config={config}
              adapterHealth={adapterHealth}
              onChangeConfig={onUpdateConfig}
              onResetAll={onResetAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};
