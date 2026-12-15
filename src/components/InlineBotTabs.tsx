import { ChevronDown, ChevronRight, ExternalLink, ImagePlus, RotateCcw, Search } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { groupLegacyBotsByPack, LEGACY_BOTS } from '../bots/legacyBots';
import type { CustomBot, LegacyBot } from '../types/bots';
import { processLocalAvatarFile } from '../utils/avatarProcessor';

type BotTabId = 'Live' | 'All' | '2024' | '2023' | '2022' | '2021' | '2020' | 'Custom';

const TABS: BotTabId[] = ['Live', 'All', '2024', '2023', '2022', '2021', '2020', 'Custom'];

interface InlineBotTabsProps {
  customBots: CustomBot[];
  avatarOverrides?: Record<string, string>;
  onChangeLegacyAvatar?: (botId: string, dataUrl: string | null) => void;
  onModeChange: (isArchiveActive: boolean) => void;
  onPlayLegacy: (bot: LegacyBot) => void;
  onPlayCustom: (bot: CustomBot) => void;
  onPlayInNewTab: (params: { legacyId?: string; botId?: string }) => void;
  onArchiveSelectionChange?: (selection: { legacyId?: string; botId?: string } | null) => void;
}

export const InlineBotTabs: React.FC<InlineBotTabsProps> = ({
  customBots,
  avatarOverrides,
  onChangeLegacyAvatar,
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
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const resolveAvatar = (bot: LegacyBot) => avatarOverrides?.[bot.id] ?? bot.avatar;

  const handleUploadPhoto = async (botId: string, file: File | null) => {
    if (!file || !onChangeLegacyAvatar) return;
    setAvatarError(null);
    try {
      const dataUrl = await processLocalAvatarFile(file);
      onChangeLegacyAvatar(botId, dataUrl);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Failed to load photo.');
    }
  };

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
            avatar: resolveAvatar(selectedLegacy),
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
          fontSize: 12,
          fontWeight: 700,
          color: '#e5e5e5',
          marginBottom: 6,
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
        }}
      >
        Bot Archive
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'center' }}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '4px 8px',
                borderRadius: 4,
                border: 'none',
                background: isActive ? '#81b64c' : 'rgba(18, 18, 22, 0.38)',
                backdropFilter: isActive ? undefined : 'blur(6px)',
                color: isActive ? '#ffffff' : '#d4d4d4',
                fontSize: 11,
                fontWeight: isActive ? 800 : 600,
                textShadow: isActive ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.65)',
                cursor: 'pointer',
                transition: 'background 0.14s ease, color 0.14s ease',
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
              bottom: 'calc(100% + 7px)',
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#1c1b19',
              color: '#ffffff',
              borderRadius: 5,
              padding: '4px 8px',
              fontSize: 11,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              zIndex: 25,
              pointerEvents: 'none',
              boxShadow: '0 6px 16px rgba(0, 0, 0, 0.5)',
            }}
          >
            {name} ({elo})
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 0,
                height: 0,
                borderLeft: '5px solid transparent',
                borderRight: '5px solid transparent',
                borderTop: '5px solid #1c1b19',
              }}
            />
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
            background: '#262421',
            border: isSelected ? '3px solid #81b64c' : '2px solid transparent',
            boxSizing: 'border-box',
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
        marginTop: 6,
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
            padding: '2px 0',
          }}
        >
          {/* Clean Chess.com-style Selected Bot Hero */}
          {activeHero && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <img
                  src={activeHero.avatar}
                  alt={activeHero.name}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 6,
                    objectFit: 'cover',
                    flexShrink: 0,
                  }}
                />
                <div style={{ position: 'relative', flex: 1, minWidth: 0, marginTop: 2 }}>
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
                      color: '#312e2b',
                      borderRadius: 8,
                      padding: '9px 12px',
                      fontSize: 13,
                      fontWeight: 600,
                      lineHeight: 1.35,
                      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.28)',
                    }}
                  >
                    {activeHero.speech}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: 15,
                      color: '#ffffff',
                      textShadow: '0 1px 3px rgba(0, 0, 0, 0.75)',
                    }}
                  >
                    {activeHero.name}
                  </span>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#c9c8c6',
                      textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
                    }}
                  >
                    {activeHero.elo}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    color: '#b5b5b5',
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
                  }}
                >
                  {activeHero.subtitle}
                </span>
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
                left: 10,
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
                padding: '7px 10px 7px 30px',
                borderRadius: 6,
                border: '1px solid rgba(255, 255, 255, 0.12)',
                background: 'rgba(0, 0, 0, 0.28)',
                backdropFilter: 'blur(6px)',
                color: '#f8fafc',
                fontSize: 12,
                outline: 'none',
              }}
            />
          </div>

          {/* Bot Packs / Custom Bots Grid */}
          <div style={{ maxHeight: 300, overflowY: 'auto', paddingRight: 2 }}>
            {activeTab === 'Custom' ? (
              filteredCustom.length === 0 ? (
                <div style={{ fontSize: 12, color: '#d6d3d1', padding: 8 }}>
                  No custom bots found. Create one in the BetterChess panel!
                </div>
              ) : (
                <div
                  style={{
                    padding: '6px 2px',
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
              <div style={{ fontSize: 12, color: '#d6d3d1', padding: 8 }}>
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
                      borderRadius: 6,
                      background: isOpen ? 'transparent' : 'rgba(18, 18, 22, 0.34)',
                      backdropFilter: isOpen ? undefined : 'blur(6px)',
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
                        padding: isOpen ? '6px 2px' : '7px 9px',
                        background: 'transparent',
                        border: 'none',
                        color: '#f8fafc',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <img
                          src={resolveAvatar(pack.bots[0])}
                          alt={pack.packName}
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 5,
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
                          }}
                        >
                          {pack.packName}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: '#d6d3d1',
                            background: 'rgba(18, 18, 22, 0.45)',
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
                          color: '#c9c8c6',
                          fontSize: 11,
                          textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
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
                          padding: '6px 2px 8px',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                          gap: 6,
                        }}
                      >
                        {pack.bots.map((bot) =>
                          renderTile(
                            bot.id,
                            bot.name,
                            resolveAvatar(bot),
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

          {/* Bottom Iconic Chess.com Green Play Button */}
          {(activeTab === 'Custom' ? selectedCustom : selectedLegacy) && (
            <div style={{ marginTop: 10 }}>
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
                  width: '100%',
                  height: 42,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 8,
                  border: 'none',
                  background: playHover ? '#95cc5c' : '#81b64c',
                  boxShadow: '0 4px 0 #45753c',
                  color: '#ffffff',
                  fontSize: 15,
                  fontWeight: 800,
                  cursor: 'pointer',
                  transition: 'background 0.14s ease',
                }}
              >
                Play
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 8,
                  fontSize: 10,
                  color: '#b5b5b5',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
                  gap: 6,
                  flexWrap: 'wrap',
                }}
              >
                <span>Local Stockfish Recreation</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {activeTab !== 'Custom' && selectedLegacy && onChangeLegacyAvatar && (
                    <>
                      <label
                        style={{
                          color: '#d4d4d4',
                          fontSize: 10,
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <ImagePlus size={10} /> Custom Photo
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleUploadPhoto(selectedLegacy.id, e.target.files?.[0] ?? null);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {avatarOverrides?.[selectedLegacy.id] && (
                        <button
                          type="button"
                          onClick={() => onChangeLegacyAvatar(selectedLegacy.id, null)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#fca5a5',
                            fontSize: 10,
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: 0,
                          }}
                        >
                          <RotateCcw size={10} /> Reset Photo
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTab === 'Custom' && selectedCustom) {
                        onPlayInNewTab({ botId: selectedCustom.id });
                      } else if (selectedLegacy) {
                        onPlayInNewTab({ legacyId: selectedLegacy.id });
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#d4d4d4',
                      fontSize: 10,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      padding: 0,
                    }}
                  >
                    Full Tab <ExternalLink size={10} />
                  </button>
                  {activeTab !== 'Custom' &&
                    selectedLegacy?.status === 'Available' &&
                    selectedLegacy.originalUrl && (
                      <button
                        type="button"
                        onClick={() => window.location.assign(selectedLegacy.originalUrl!)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#a3e635',
                          fontSize: 10,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: 0,
                        }}
                      >
                        Official <ExternalLink size={10} />
                      </button>
                    )}
                </div>
              </div>
              {avatarError && (
                <div style={{ fontSize: 10, color: '#fca5a5', marginTop: 4 }}>{avatarError}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
