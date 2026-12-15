import { ArrowLeft, Crown, ExternalLink } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  ChessComAdapter,
  findAllBotsAnchor,
  isPlayComputerPath,
  isSidebarPlayCtaClick,
  measureChessComStage,
  toggleNativeBotSiblings,
  type AdapterHealth,
  type ChessComStageRect,
} from '../adapters/chessComAdapter';
import { DEFAULT_CUSTOM_BOTS } from '../bots/botPresets';
import { BetterChessPanel } from '../components/BetterChessPanel';
import { ComputerPageShelf } from '../components/ComputerPageShelf';
import { InlineBotTabs } from '../components/InlineBotTabs';
import { soundEngine } from '../customization/soundEngine';
import { StyleManager } from '../customization/styleManager';
import {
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
import designSystemCss from '../styles/designSystem.css?inline';
import { DEFAULT_THEMES } from '../themes/defaultThemes';
import type { CustomBot, FamousPlayer, LegacyBot, MatchRecord } from '../types/bots';
import type { BetterChessConfig } from '../types/config';
import type { BetterChessTheme } from '../types/themes';

const HOST_ID = 'betterchess-shadow-host';
const INLINE_BOTS_HOST_ID = 'betterchess-inline-bots-host';

const ContentOverlayApp: React.FC<{
  adapter: ChessComAdapter;
  styleManager: StyleManager;
}> = ({ adapter, styleManager }) => {
  const [open, setOpen] = useState(false);
  const [config, setConfig] = useState<BetterChessConfig>(DEFAULT_CONFIG);
  const [customBots, setCustomBots] = useState<CustomBot[]>(DEFAULT_CUSTOM_BOTS);
  const [customThemes, setCustomThemes] = useState<BetterChessTheme[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchRecord[]>([]);
  const [legacyAvatarOverrides, setLegacyAvatarOverrides] = useState<Record<string, string>>({});
  const [previewTheme, setPreviewTheme] = useState<BetterChessTheme | null>(null);
  const [health, setHealth] = useState<AdapterHealth>(() => adapter.inspectHealth());
  const [onComputerPage, setOnComputerPage] = useState(() =>
    isPlayComputerPath(window.location.pathname),
  );
  const [inlineMounted, setInlineMounted] = useState(false);
  const [embeddedMatch, setEmbeddedMatch] = useState<{
    botId?: string;
    famousId?: string;
    legacyId?: string;
  } | null>(null);
  const [stageRect, setStageRect] = useState<ChessComStageRect | null>(null);
  const inlineRootRef = useRef<Root | null>(null);
  const archiveSelectionRef = useRef<{ legacyId?: string; botId?: string } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const configRef = useRef<BetterChessConfig>(DEFAULT_CONFIG);
  const embeddedMatchRef = useRef(embeddedMatch);
  const avatarOverridesRef = useRef<Record<string, string>>({});
  const initialStageMetricsRef = useRef<{
    docked: boolean;
    boardPx?: number;
    gap?: number;
  }>({ docked: false });

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    embeddedMatchRef.current = embeddedMatch;
  }, [embeddedMatch]);

  useEffect(() => {
    avatarOverridesRef.current = legacyAvatarOverrides;
  }, [legacyAvatarOverrides]);

  const handleChangeLegacyAvatar = (botId: string, dataUrl: string | null) => {
    const next = { ...avatarOverridesRef.current };
    if (dataUrl) next[botId] = dataUrl;
    else delete next[botId];
    avatarOverridesRef.current = next;
    setLegacyAvatarOverrides(next);
    saveLegacyAvatarOverrides(next);
  };

  const openArena = (params?: { botId?: string; famousId?: string; legacyId?: string }) => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'OPEN_ARENA', ...params });
    }
  };

  const launchMatch = (params: { botId?: string; famousId?: string; legacyId?: string }) => {
    if (
      isPlayComputerPath(window.location.pathname) &&
      typeof chrome !== 'undefined' &&
      typeof chrome.runtime?.getURL === 'function'
    ) {
      const measured = measureChessComStage(adapter, document, window);
      initialStageMetricsRef.current = measured
        ? { docked: true, boardPx: measured.boardPx, gap: measured.gap }
        : { docked: false };
      setStageRect(measured);
      setOpen(false);
      setEmbeddedMatch(params);
      return;
    }
    openArena(params);
  };

  const syncInlineTabs = (enabled: boolean, botsList: CustomBot[]) => {
    const existing = document.getElementById(INLINE_BOTS_HOST_ID);
    const shouldShow = enabled && isPlayComputerPath(window.location.pathname);

    if (!shouldShow) {
      archiveSelectionRef.current = null;
      if (inlineRootRef.current) {
        inlineRootRef.current.unmount();
        inlineRootRef.current = null;
      }
      if (existing) {
        toggleNativeBotSiblings(existing, false);
        existing.remove();
      }
      setInlineMounted(false);
      return;
    }

    if (existing && inlineRootRef.current) {
      inlineRootRef.current.render(
        <InlineBotTabs
          customBots={botsList}
          avatarOverrides={avatarOverridesRef.current}
          onChangeLegacyAvatar={handleChangeLegacyAvatar}
          onModeChange={(archiveActive) => toggleNativeBotSiblings(existing, archiveActive)}
          onPlayLegacy={(bot) => launchMatch({ legacyId: bot.id })}
          onPlayCustom={(bot) => launchMatch({ botId: bot.id })}
          onPlayInNewTab={openArena}
          onArchiveSelectionChange={(sel) => {
            archiveSelectionRef.current = sel;
          }}
        />,
      );
      setInlineMounted(true);
      return;
    }

    if (existing) {
      existing.remove();
    }

    const anchor = findAllBotsAnchor(document);
    if (!anchor || !anchor.parentElement) {
      setInlineMounted(false);
      return;
    }

    const host = document.createElement('div');
    host.id = INLINE_BOTS_HOST_ID;
    anchor.insertAdjacentElement('afterend', host);

    const shadow = host.attachShadow({ mode: 'open' });
    const mount = document.createElement('div');
    shadow.appendChild(mount);

    const root = createRoot(mount);
    inlineRootRef.current = root;
    root.render(
      <InlineBotTabs
        customBots={botsList}
        avatarOverrides={avatarOverridesRef.current}
        onChangeLegacyAvatar={handleChangeLegacyAvatar}
        onModeChange={(archiveActive) => toggleNativeBotSiblings(host, archiveActive)}
        onPlayLegacy={(bot) => launchMatch({ legacyId: bot.id })}
        onPlayCustom={(bot) => launchMatch({ botId: bot.id })}
        onPlayInNewTab={openArena}
        onArchiveSelectionChange={(sel) => {
          archiveSelectionRef.current = sel;
        }}
      />,
    );
    setInlineMounted(true);
  };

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
      loadLegacyAvatarOverrides(),
    ]).then(([cfg, bots, themes, history, overrides]) => {
      configRef.current = cfg;
      avatarOverridesRef.current = overrides;
      setConfig(cfg);
      setCustomBots(bots);
      setCustomThemes(themes);
      setMatchHistory(history);
      setLegacyAvatarOverrides(overrides);
      applyEffectiveConfig(cfg, null);
    });

    const unsubStorage = subscribeConfig((nextCfg) => {
      configRef.current = nextCfg;
      setConfig(nextCfg);
      applyEffectiveConfig(nextCfg, null);
    });

    const unsubAvatars = subscribeLegacyAvatarOverrides((overrides) => {
      avatarOverridesRef.current = overrides;
      setLegacyAvatarOverrides(overrides);
    });

    const stopSoundObserver = soundEngine.startObservingChessComMoves(
      () => configRef.current.sounds,
      () => Boolean(embeddedMatchRef.current) || !configRef.current.settings.enabled,
      document,
    );

    adapter.startObserving(() => {
      setHealth(adapter.inspectHealth());
      setOnComputerPage(isPlayComputerPath(window.location.pathname));
      loadConfig().then((latest) => {
        applyEffectiveConfig(latest, null);
        loadCustomBots(DEFAULT_CUSTOM_BOTS).then((bots) =>
          syncInlineTabs(latest.settings.enabled, bots),
        );
      });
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
      unsubAvatars();
      stopSoundObserver();
      adapter.stopObserving();
      if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(onRuntimeMsg);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyEffectiveConfig(config, previewTheme);
    syncInlineTabs(config.settings.enabled, customBots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, previewTheme, customBots, legacyAvatarOverrides, onComputerPage]);

  // Strict guardrail: never keep embedded arena mounted outside /play/computer or when disabled
  useEffect(() => {
    if (!onComputerPage || !config.settings.enabled) {
      archiveSelectionRef.current = null;
      setEmbeddedMatch(null);
      setStageRect(null);
    }
  }, [onComputerPage, config.settings.enabled]);

  // Redirect Chess.com's own bottom green Play/Выбрать CTA while Bot Archive is active
  useEffect(() => {
    if (!config.settings.enabled || !onComputerPage) return;
    const onCaptureClick = (event: MouseEvent) => {
      const sel = archiveSelectionRef.current;
      if (sel && isSidebarPlayCtaClick(event.target, document)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        launchMatch(sel);
      }
    };
    document.addEventListener('click', onCaptureClick, true);
    return () => document.removeEventListener('click', onCaptureClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.settings.enabled, onComputerPage]);

  // Measure Chess.com board + sidebar stage and temporarily hide native board/sidebar during docked match
  useEffect(() => {
    if (!embeddedMatch || !onComputerPage || !config.settings.enabled) {
      setStageRect(null);
      return;
    }

    const hiddenPrev = new Map<HTMLElement, string>();

    const updateStage = () => {
      const next = measureChessComStage(adapter, document, window);
      setStageRect(next);
      const nextSet = new Set(next?.elementsToHide ?? []);

      // Restore elements no longer in hide set
      for (const [el, prevVis] of Array.from(hiddenPrev.entries())) {
        if (!nextSet.has(el)) {
          el.style.visibility = prevVis;
          hiddenPrev.delete(el);
        }
      }

      // Hide current stage elements cleanly (keeping layout geometry intact)
      for (const el of nextSet) {
        if (!hiddenPrev.has(el)) {
          hiddenPrev.set(el, el.style.visibility);
        }
        el.style.visibility = 'hidden';
      }
    };

    updateStage();
    window.addEventListener('resize', updateStage);

    const boardEl = adapter.findBoardElement(document);
    let resizeObs: ResizeObserver | null = null;
    if (boardEl && typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(updateStage);
      resizeObs.observe(boardEl);
    }

    return () => {
      window.removeEventListener('resize', updateStage);
      resizeObs?.disconnect();
      for (const [el, prevVis] of hiddenPrev.entries()) {
        el.style.visibility = prevVis;
      }
      hiddenPrev.clear();
    };
  }, [embeddedMatch, onComputerPage, config.settings.enabled, adapter]);

  useEffect(() => {
    if (!embeddedMatch) return;
    const extOrigin =
      typeof chrome !== 'undefined' && chrome.runtime?.getURL
        ? new URL(chrome.runtime.getURL('arena.html')).origin
        : '';

    const onMessage = (event: MessageEvent) => {
      if (!extOrigin || event.origin !== extOrigin) return;
      if (event.data?.type === 'BETTERCHESS_CLOSE_EMBEDDED_ARENA') {
        setEmbeddedMatch(null);
      } else if (event.data?.type === 'BETTERCHESS_OPEN_FULL_TAB') {
        const params = embeddedMatch;
        setEmbeddedMatch(null);
        openArena(params);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEmbeddedMatch(null);
      }
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [embeddedMatch]);

  const embeddedIframeUrl = useMemo(() => {
    if (!embeddedMatch || typeof chrome === 'undefined' || !chrome.runtime?.getURL) {
      return '';
    }
    const query = new URLSearchParams({ embedded: '1' });
    const initial = initialStageMetricsRef.current;
    if (initial.docked) {
      query.set('docked', '1');
      if (initial.boardPx) query.set('boardPx', String(initial.boardPx));
      if (initial.gap) query.set('gap', String(initial.gap));
    }
    if (embeddedMatch.botId) query.set('botId', embeddedMatch.botId);
    if (embeddedMatch.famousId) query.set('famousId', embeddedMatch.famousId);
    if (embeddedMatch.legacyId) query.set('legacyId', embeddedMatch.legacyId);
    return chrome.runtime.getURL(`arena.html?${query.toString()}`);
  }, [embeddedMatch]);

  useEffect(() => {
    if (!embeddedMatch || !stageRect || !iframeRef.current?.contentWindow) return;
    if (typeof chrome === 'undefined' || !chrome.runtime?.getURL) return;
    const extOrigin = new URL(chrome.runtime.getURL('arena.html')).origin;
    iframeRef.current.contentWindow.postMessage(
      {
        type: 'BETTERCHESS_STAGE_METRICS',
        boardPx: stageRect.boardPx,
        gap: stageRect.gap,
      },
      extOrigin,
    );
  }, [embeddedMatch, stageRect]);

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

  return (
    <>
      {onComputerPage && config.settings.enabled && !open && !inlineMounted && (
        <ComputerPageShelf
          customBots={customBots}
          onPlayLegacy={(bot) => launchMatch({ legacyId: bot.id })}
          onPlayCustom={(bot) => launchMatch({ botId: bot.id })}
          onPlayFamous={(player) => launchMatch({ famousId: player.id })}
        />
      )}

      {embeddedMatch &&
        embeddedIframeUrl &&
        onComputerPage &&
        config.settings.enabled &&
        (stageRect ? (
          <iframe
            ref={iframeRef}
            src={embeddedIframeUrl}
            title="BetterChess Docked Training Board"
            style={{
              position: 'fixed',
              left: stageRect.left,
              top: stageRect.top,
              width: stageRect.width,
              height: stageRect.height,
              zIndex: 2147483641,
              border: 'none',
              colorScheme: 'dark',
              background: 'transparent',
              backgroundColor: 'transparent',
            }}
            allow="clipboard-write"
          />
        ) : (
          <div
            onClick={() => setEmbeddedMatch(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 2147483642,
              background: 'rgba(10, 11, 16, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 'min(1000px, calc(100vw - 32px))',
                height: 'min(690px, calc(100vh - 32px))',
                borderRadius: 14,
                overflow: 'hidden',
                background: 'rgba(24, 26, 34, 0.88)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(129, 182, 76, 0.45)',
                boxShadow: '0 24px 70px rgba(0, 0, 0, 0.6)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  height: 40,
                  background: 'rgba(18, 20, 26, 0.82)',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  padding: '0 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexShrink: 0,
                  fontFamily: 'Inter, system-ui, sans-serif',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: '#f8fafc' }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: '#81b64c',
                      boxShadow: '0 0 8px #81b64c',
                    }}
                  />
                  <span>BetterChess On-Page Arena · Local Stockfish (Offline Training)</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const params = embeddedMatch;
                      setEmbeddedMatch(null);
                      openArena(params);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '5px 9px',
                      borderRadius: 6,
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      background: 'rgba(48, 46, 43, 0.72)',
                      color: '#e7e5e4',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <ExternalLink size={12} /> Open Full Tab
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmbeddedMatch(null)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '5px 10px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#81b64c',
                      color: '#ffffff',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <ArrowLeft size={12} /> Back to Bots
                  </button>
                </div>
              </div>
              <iframe
                src={embeddedIframeUrl}
                title="BetterChess On-Page Training Arena"
                style={{
                  flex: 1,
                  width: '100%',
                  border: 'none',
                  colorScheme: 'dark',
                  background: 'transparent',
                  backgroundColor: 'transparent',
                }}
                allow="clipboard-write"
              />
            </div>
          </div>
        ))}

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
            onPlayCustomBot={(bot: CustomBot) => launchMatch({ botId: bot.id })}
            onPlayFamousPlayer={(player: FamousPlayer) => launchMatch({ famousId: player.id })}
            onPlayLegacyBot={(bot: LegacyBot) => launchMatch({ legacyId: bot.id })}
            legacyAvatarOverrides={legacyAvatarOverrides}
            onChangeLegacyAvatar={handleChangeLegacyAvatar}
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
