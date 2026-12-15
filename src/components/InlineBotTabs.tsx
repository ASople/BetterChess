import { ChevronDown, ChevronRight, ExternalLink, Play, Search } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { groupLegacyBotsByPack, LEGACY_BOTS } from '../bots/legacyBots';
import type { CustomBot, LegacyBot } from '../types/bots';

type BotTabId = 'Live' | 'All' | '2020' | '2021' | '2022' | '2023' | '2024' | 'Custom';

const TABS: BotTabId[] = ['Live', 'All', '2020', '2021', '2022', '2023', '2024', 'Custom'];

interface InlineBotTabsProps {
  customBots: CustomBot[];
  onModeChange: (isArchiveActive: boolean) => void;
  onPlayLegacy: (bot: LegacyBot) => void;
  onPlayCustom: (bot: CustomBot) => void;
}

export const InlineBotTabs: React.FC<InlineBotTabsProps> = ({
  customBots,
  onModeChange,
  onPlayLegacy,
  onPlayCustom,
}) => {
  const [activeTab, setActiveTab] = useState<BotTabId>('Live');
  const [query, setQuery] = useState('');
  const [openPacks, setOpenPacks] = useState<Record<string, boolean>>({});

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

  // Auto-open the first pack when user switches to a specific year (e.g. 2023 -> Cat Bots)
  useEffect(() => {
    if (packs.length > 0 && activeTab !== 'Live' && activeTab !== 'All' && activeTab !== 'Custom') {
      const firstKey = `${packs[0].year}:${packs[0].packName}`;
      setOpenPacks((prev) => ({ ...prev, [firstKey]: true }));
    }
  }, [activeTab, packs]);

  const togglePack = (key: string) => {
    setOpenPacks((prev) => ({ ...prev, [key]: !prev[key] }));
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
      {/* Inline Tabs Row right under "Все боты" / "All Bots" */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 5,
          alignItems: 'center',
          marginBottom: activeTab === 'Live' ? 0 : 10,
        }}
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                border: isActive
                  ? '1px solid rgba(139, 92, 246, 0.8)'
                  : '1px solid rgba(148, 163, 184, 0.24)',
                background: isActive
                  ? 'linear-gradient(135deg, #8b5cf6, #3b82f6)'
                  : 'rgba(18, 20, 31, 0.78)',
                color: isActive ? '#ffffff' : '#cbd5e1',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* Archive / Pack Browser (replaces native bot accordions when tab != Live) */}
      {activeTab !== 'Live' && (
        <div
          style={{
            background: 'rgba(14, 16, 26, 0.84)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(148, 163, 184, 0.18)',
            borderRadius: 12,
            padding: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
              gap: 8,
            }}
          >
            <span style={{ fontSize: 11, fontWeight: 700, color: '#c4b5fd' }}>
              BetterChess Archive · {activeTab}
            </span>
            <span style={{ fontSize: 10, color: '#94a3b8' }}>
              Local Stockfish · No API Hooks
            </span>
          </div>

          <div style={{ position: 'relative', marginBottom: 8 }}>
            <Search
              size={13}
              style={{
                position: 'absolute',
                left: 9,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bots or packs (e.g. Mittens, Cat Bots)..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 10px 6px 28px',
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.2)',
                background: 'rgba(10, 11, 16, 0.9)',
                color: '#f8fafc',
                fontSize: 12,
                outline: 'none',
              }}
            />
          </div>

          {activeTab === 'Custom' ? (
            filteredCustom.length === 0 ? (
              <div style={{ fontSize: 12, color: '#94a3b8', padding: 8 }}>
                No custom bots found. Create one in the BetterChess panel!
              </div>
            ) : (
              filteredCustom.map((bot) => (
                <div
                  key={bot.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 8,
                    borderRadius: 8,
                    background: 'rgba(25, 28, 43, 0.85)',
                    border: '1px solid rgba(148, 163, 184, 0.14)',
                    marginBottom: 6,
                  }}
                >
                  <img
                    src={bot.avatar}
                    alt={bot.name}
                    style={{ width: 38, height: 38, borderRadius: 8, flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12 }}>
                      {bot.name}{' '}
                      <span style={{ color: '#c4b5fd', fontWeight: 600 }}>({bot.displayElo})</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      UCI {bot.engineStrength}/20 · {bot.style}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayCustom(bot)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '6px 10px',
                      borderRadius: 7,
                      border: 'none',
                      background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Play size={11} /> Play
                  </button>
                </div>
              ))
            )
          ) : packs.length === 0 ? (
            <div style={{ fontSize: 12, color: '#94a3b8', padding: 8 }}>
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
                    borderRadius: 9,
                    background: 'rgba(25, 28, 43, 0.82)',
                    border: '1px solid rgba(148, 163, 184, 0.16)',
                    marginBottom: 6,
                    overflow: 'hidden',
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img
                        src={pack.bots[0].avatar}
                        alt={pack.packName}
                        style={{ width: 28, height: 28, borderRadius: 7 }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 12 }}>
                          {pack.packName}
                        </div>
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>{pack.year}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#94a3b8', fontSize: 11 }}>
                      <span>{pack.bots.length} bots</span>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </div>
                  </button>

                  {isOpen && (
                    <div style={{ padding: '0 8px 8px 8px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {pack.bots.map((bot) => (
                        <div
                          key={bot.id}
                          style={{
                            display: 'flex',
                            gap: 9,
                            alignItems: 'center',
                            padding: 7,
                            borderRadius: 8,
                            background: 'rgba(10, 11, 16, 0.72)',
                            border: '1px solid rgba(148, 163, 184, 0.12)',
                          }}
                        >
                          <img
                            src={bot.avatar}
                            alt={bot.name}
                            style={{ width: 36, height: 36, borderRadius: 8, flexShrink: 0 }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 12 }}>
                              {bot.name}{' '}
                              <span style={{ fontSize: 10, color: '#a78bfa', fontWeight: 600 }}>
                                {bot.estimatedElo}
                              </span>
                            </div>
                            <div
                              style={{
                                fontSize: 10,
                                color: '#cbd5e1',
                                fontStyle: 'italic',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                              title={bot.recreationBot.chatLines.onStart}
                            >
                              &ldquo;{bot.recreationBot.chatLines.onStart}&rdquo;
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                            {bot.status === 'Available' && bot.originalUrl && (
                              <button
                                type="button"
                                onClick={() => window.location.assign(bot.originalUrl!)}
                                title="Open on Chess.com"
                                style={{
                                  padding: '5px 7px',
                                  borderRadius: 6,
                                  border: '1px solid rgba(148, 163, 184, 0.25)',
                                  background: 'rgba(30, 41, 59, 0.8)',
                                  color: '#e2e8f0',
                                  fontSize: 10,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                              >
                                <ExternalLink size={10} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onPlayLegacy(bot)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '5px 9px',
                                borderRadius: 6,
                                border: 'none',
                                background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
                                color: '#fff',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              <Play size={10} /> Play
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
