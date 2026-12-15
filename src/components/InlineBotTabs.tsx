import { ChevronDown, ChevronRight, ExternalLink, Play, Search } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { groupLegacyBotsByPack, LEGACY_BOTS } from '../bots/legacyBots';
import type { CustomBot, LegacyBot } from '../types/bots';

type BotTabId = 'Live' | 'All' | '2024' | '2023' | '2022' | '2021' | '2020' | 'Custom';

const TABS: BotTabId[] = ['Live', 'All', '2024', '2023', '2022', '2021', '2020', 'Custom'];

interface InlineBotTabsProps {
  customBots: CustomBot[];
  onModeChange: (isArchiveActive: boolean) => void;
  onPlayLegacy: (bot: LegacyBot) => void;
  onPlayCustom: (bot: CustomBot) => void;
  onPlayInNewTab: (params: { legacyId?: string; botId?: string }) => void;
  onArchiveSelectionChange?: (selection: { legacyId?: string; botId?: string } | null) => void;
}

export const InlineBotTabs: React.FC<InlineBotTabsProps> = ({
  customBots,
  onModeChange,
  onPlayLegacy,
  onPlayCustom,
  onPlayInNewTab,
  onArchiveSelectionChange,
}) => {
  const [activeTab, setActiveTab] = useState<BotTabId>('Live');
  const [query, setQuery] = useState('');
  const [openPacks, setOpenPacks] = useState<Record<string, boolean>>({});
  const [selectedLegacyId, setSelectedLegacyId] = useState<string>('legacy-mittens');
  const [selectedCustomId, setSelectedCustomId] = useState<string>(customBots[0]?.id ?? '');
  const [hoveredBotId, setHoveredBotId] = useState<string | null>(null);
  const [playHover, setPlayHover] = useState(false);

  useEffect(() => {
    onModeChange(activeTab !== 'Live');
  }, [activeTab, onModeChange]);

  const filteredLegacy = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEGACY_BOTS.filter((bot) => {
      if (activeTab !== 'All' && activeTab !== 'Live' && activeTab !== 'Custom') {
        if (String(bot.year) !== activeTab) return false;
      }
      if (
        q &&
        !bot.name.toLowerCase().includes(q) &&
        !bot.packName.toLowerCase().includes(q) &&
        !bot.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTab, query]);

  const packs = useMemo(() => groupLegacyBotsByPack(filteredLegacy), [filteredLegacy]);

  const filteredCustom = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customBots.filter(
      (b) => !q || b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q),
    );
  }, [customBots, query]);

  // Auto-open the first pack when switching to a specific year and ensure a valid selection
  useEffect(() => {
    if (activeTab === 'Live') return;
    if (activeTab === 'Custom') {
      if (filteredCustom.length > 0 && !filteredCustom.some((b) => b.id === selectedCustomId)) {
        setSelectedCustomId(filteredCustom[0].id);
      }
      return;
    }

    if (packs.length > 0 && activeTab !== 'All') {
      const firstKey = `${packs[0].year}:${packs[0].packName}`;
      setOpenPacks((prev) => ({ ...prev, [firstKey]: true }));
    }

    if (filteredLegacy.length > 0 && !filteredLegacy.some((b) => b.id === selectedLegacyId)) {
      const mittens = filteredLegacy.find((b) => b.id === 'legacy-mittens');
      setSelectedLegacyId((mittens ?? filteredLegacy[0]).id);
    }
  }, [activeTab, packs, filteredLegacy, filteredCustom, selectedLegacyId, selectedCustomId]);

  const selectedLegacy = useMemo(
    () => filteredLegacy.find((b) => b.id === selectedLegacyId) ?? filteredLegacy[0] ?? null,
    [filteredLegacy, selectedLegacyId],
  );

  const selectedCustom = useMemo(
    () => filteredCustom.find((b) => b.id === selectedCustomId) ?? filteredCustom[0] ?? null,
    [filteredCustom, selectedCustomId],
  );

  useEffect(() => {
    if (!onArchiveSelectionChange) return;
    if (activeTab === 'Live') {
      onArchiveSelectionChange(null);
    } else if (activeTab === 'Custom') {
      onArchiveSelectionChange(selectedCustom ? { botId: selectedCustom.id } : null);
    } else {
      onArchiveSelectionChange(selectedLegacy ? { legacyId: selectedLegacy.id } : null);
    }
  }, [activeTab, selectedCustom, selectedLegacy, onArchiveSelectionChange]);

  const activeHero =
    activeTab === 'Custom'
      ? selectedCustom
        ? {
            name: selectedCustom.name,
            avatar: selectedCustom.avatar,
            elo: selectedCustom.displayElo,
            speech: selectedCustom.chatLines.onStart,
            subtitle: `UCI ${selectedCustom.engineStrength}/20 · ${selectedCustom.style}`,
          }
        : null
      : selectedLegacy
        ? {
            name: selectedLegacy.name,
            avatar: selectedLegacy.avatar,
            elo: selectedLegacy.recreationBot.displayElo,
            speech: selectedLegacy.recreationBot.chatLines.onStart,
            subtitle: `${selectedLegacy.packName} · ${selectedLegacy.year}`,
          }
        : null;

  const togglePack = (key: string) => {
    setOpenPacks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderTabStrip = () => (
    <div style={{ marginBottom: activeTab === 'Live' ? 0 : 8 }}>
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.04em',
          color: '#e7e5e4',
          marginBottom: 5,
          textTransform: 'uppercase',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)',
        }}
      >
        Bot Archive
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '4px 9px',
                borderRadius: 6,
                border: isActive
                  ? '1px solid #95cc5c'
                  : '1px solid rgba(255, 255, 255, 0.14)',
                background: isActive ? '#81b64c' : 'rgba(14, 16, 22, 0.48)',
                backdropFilter: isActive ? undefined : 'blur(6px)',
                color: isActive ? '#ffffff' : '#e7e5e4',
                fontSize: 11,
                fontWeight: 700,
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)',
                cursor: 'pointer',
                transition: 'all 0.14s ease',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderTile = (
    id: string,
    name: string,
    avatar: string,
    elo: number,
    isSelected: boolean,
    onSelect: () => void,
    onDoublePlay: () => void,
  ) => {
    const isHovered = hoveredBotId === id;
    return (
      <div key={id} style={{ position: 'relative' }}>
        {isHovered && (
          <div
            style={{
              position: 'absolute',
              bottom: 'calc(100% + 5px)',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#161513',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              borderRadius: 6,
              padding: '3px 7px',
              fontSize: 10,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              zIndex: 20,
              pointerEvents: 'none',
              boxShadow: '0 6px 16px rgba(0, 0, 0, 0.45)',
            }}
          >
            {name} ({elo})
          </div>
        )}
        <button
          type="button"
          onClick={onSelect}
          onDoubleClick={onDoublePlay}
          onMouseEnter={() => setHoveredBotId(id)}
          onMouseLeave={() => setHoveredBotId((prev) => (prev === id ? null : prev))}
          title={`${name} (${elo})`}
          style={{
            width: '100%',
            aspectRatio: '1 / 1',
            padding: 0,
            borderRadius: 6,
            overflow: 'hidden',
            background: '#22201d',
            border: isSelected ? '2px solid #81b64c' : '2px solid rgba(255, 255, 255, 0.08)',
            boxShadow: isSelected ? '0 0 12px rgba(129, 182, 76, 0.45)' : 'none',
            cursor: 'pointer',
            display: 'block',
            transition: 'transform 0.12s ease, border-color 0.12s ease',
            transform: isHovered ? 'translateY(-1px)' : 'none',
          }}
        >
          <img
            src={avatar}
            alt={name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </button>
      </div>
    );
  };

  return (
    <div
      style={{
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        color: '#f8fafc',
        marginTop: 8,
        marginBottom: 10,
      }}
    >
      {activeTab === 'Live' ? (
        renderTabStrip()
      ) : (
        <div
          style={{
            background: 'transparent',
            border: 'none',
            padding: '4px 0',
          }}
        >
          {/* Top Selected Bot Hero Card + White Speech Bubble */}
          {activeHero && (
            <div
              style={{
                background: 'rgba(18, 20, 26, 0.42)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: 8,
                padding: 10,
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <img
                  src={activeHero.avatar}
                  alt={activeHero.name}
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 8,
                    flexShrink: 0,
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                  }}
                />
                <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: -6,
                      top: 14,
                      width: 0,
                      height: 0,
                      borderTop: '6px solid transparent',
                      borderBottom: '6px solid transparent',
                      borderRight: '7px solid #ffffff',
                    }}
                  />
                  <div
                    style={{
                      background: '#ffffff',
                      color: '#262421',
                      borderRadius: 8,
                      padding: '7px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      lineHeight: 1.35,
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                    }}
                  >
                    &ldquo;{activeHero.speech}&rdquo;
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginTop: 8,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 13,
                      color: '#ffffff',
                      textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)',
                    }}
                  >
                    {activeHero.name}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#e7e5e4',
                      background: 'rgba(14, 16, 22, 0.56)',
                      padding: '2px 6px',
                      borderRadius: 5,
                    }}
                  >
                    {activeHero.elo}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: '#d6d3d1',
                      textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)',
                    }}
                  >
                    {activeHero.subtitle}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#a3e635',
                      background: 'rgba(129, 182, 76, 0.14)',
                      border: '1px solid rgba(129, 182, 76, 0.35)',
                      padding: '2px 6px',
                      borderRadius: 999,
                    }}
                  >
                    Local Stockfish
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTab === 'Custom' && selectedCustom) {
                        onPlayCustom(selectedCustom);
                      } else if (selectedLegacy) {
                        onPlayLegacy(selectedLegacy);
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 9px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#81b64c',
                      color: '#ffffff',
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    <Play size={11} fill="#ffffff" /> Play
                  </button>
                </div>
              </div>
            </div>
          )}

          {renderTabStrip()}

          {/* Search Input */}
          <div style={{ position: 'relative', marginBottom: 8 }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 9,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#a8a29e',
              }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bots or groups..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '7px 10px 7px 28px',
                borderRadius: 7,
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(14, 16, 22, 0.48)',
                backdropFilter: 'blur(6px)',
                color: '#f8fafc',
                fontSize: 12,
                outline: 'none',
              }}
            />
          </div>

          {/* Bot Packs / Custom Bots Grid */}
          <div style={{ maxHeight: 280, overflowY: 'auto', paddingRight: 2 }}>
            {activeTab === 'Custom' ? (
              filteredCustom.length === 0 ? (
                <div style={{ fontSize: 12, color: '#a8a29e', padding: 8 }}>
                  No custom bots found. Create one in the BetterChess panel!
                </div>
              ) : (
                <div
                  style={{
                    borderRadius: 8,
                    background: 'rgba(18, 20, 26, 0.42)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    padding: '10px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: 6,
                  }}
                >
                  {filteredCustom.map((bot) =>
                    renderTile(
                      bot.id,
                      bot.name,
                      bot.avatar,
                      bot.displayElo,
                      selectedCustom?.id === bot.id,
                      () => setSelectedCustomId(bot.id),
                      () => onPlayCustom(bot),
                    ),
                  )}
                </div>
              )
            ) : packs.length === 0 ? (
              <div style={{ fontSize: 12, color: '#a8a29e', padding: 8 }}>
                No archived bots match your search.
              </div>
            ) : (
              packs.map((pack) => {
                const key = `${pack.year}:${pack.packName}`;
                const isOpen = Boolean(openPacks[key]);
                return (
                  <div
                    key={key}
                    style={{
                      borderRadius: 8,
                      background: 'rgba(18, 20, 26, 0.42)',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      marginBottom: 6,
                      overflow: 'visible',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => togglePack(key)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        background: 'transparent',
                        border: 'none',
                        color: '#f8fafc',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <img
                          src={pack.bots[0].avatar}
                          alt={pack.packName}
                          style={{ width: 28, height: 28, borderRadius: 6, flexShrink: 0 }}
                        />
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: 12,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            textShadow: '0 1px 2px rgba(0, 0, 0, 0.65)',
                          }}
                        >
                          {pack.packName}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: '#e7e5e4',
                            background: 'rgba(14, 16, 22, 0.56)',
                            padding: '2px 6px',
                            borderRadius: 4,
                            flexShrink: 0,
                          }}
                        >
                          {pack.year}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          color: '#a8a29e',
                          fontSize: 11,
                          flexShrink: 0,
                        }}
                      >
                        <span>{pack.bots.length} bots</span>
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </div>
                    </button>

                    {isOpen && (
                      <div
                        style={{
                          padding: '6px 10px 10px',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                          gap: 6,
                        }}
                      >
                        {pack.bots.map((bot) =>
                          renderTile(
                            bot.id,
                            bot.name,
                            bot.avatar,
                            bot.recreationBot.displayElo,
                            selectedLegacy?.id === bot.id,
                            () => setSelectedLegacyId(bot.id),
                            () => onPlayLegacy(bot),
                          ),
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Signature Chess.com Green Play Row */}
          {(activeTab === 'Custom' ? selectedCustom : selectedLegacy) && (
            <div style={{ display: 'flex', gap: 6, marginTop: 10, alignItems: 'center' }}>
              <button
                type="button"
                onMouseEnter={() => setPlayHover(true)}
                onMouseLeave={() => setPlayHover(false)}
                onClick={() => {
                  if (activeTab === 'Custom' && selectedCustom) {
                    onPlayCustom(selectedCustom);
                  } else if (selectedLegacy) {
                    onPlayLegacy(selectedLegacy);
                  }
                }}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: playHover ? '#95cc5c' : '#81b64c',
                  boxShadow: '0 4px 0 #4f772d',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'background 0.14s ease',
                }}
              >
                <Play size={14} fill="#ffffff" />
                Play vs {activeTab === 'Custom' ? selectedCustom?.name : selectedLegacy?.name}
              </button>

              <button
                type="button"
                title="Open in New Tab"
                onClick={() => {
                  if (activeTab === 'Custom' && selectedCustom) {
                    onPlayInNewTab({ botId: selectedCustom.id });
                  } else if (selectedLegacy) {
                    onPlayInNewTab({ legacyId: selectedLegacy.id });
                  }
                }}
                style={{
                  padding: '9px 10px',
                  borderRadius: 8,
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  background: 'rgba(14, 16, 22, 0.48)',
                  backdropFilter: 'blur(6px)',
                  color: '#e7e5e4',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <ExternalLink size={13} />
              </button>

              {activeTab !== 'Custom' &&
                selectedLegacy?.status === 'Available' &&
                selectedLegacy.originalUrl && (
                  <button
                    type="button"
                    title="Open official Chess.com bot"
                    onClick={() => window.location.assign(selectedLegacy.originalUrl!)}
                    style={{
                      padding: '9px 10px',
                      borderRadius: 8,
                      border: '1px solid rgba(129, 182, 76, 0.35)',
                      background: 'rgba(129, 182, 76, 0.14)',
                      color: '#bef264',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Official
                  </button>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
