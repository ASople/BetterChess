import { Bot, ExternalLink, Play, Search, ShieldCheck, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { FAMOUS_PLAYERS } from '../bots/famousPlayers';
import { LEGACY_BOTS } from '../bots/legacyBots';
import type { CustomBot, FamousPlayer, LegacyBot } from '../types/bots';

interface ComputerPageShelfProps {
  customBots: CustomBot[];
  onPlayLegacy: (bot: LegacyBot) => void;
  onPlayCustom: (bot: CustomBot) => void;
  onPlayFamous: (player: FamousPlayer) => void;
}

export const ComputerPageShelf: React.FC<ComputerPageShelfProps> = ({
  customBots,
  onPlayLegacy,
  onPlayCustom,
  onPlayFamous,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'legacy' | 'famous' | 'custom'>('legacy');
  const [query, setQuery] = useState('');

  const filteredLegacy = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEGACY_BOTS.filter(
      (b) => !q || b.name.toLowerCase().includes(q) || String(b.year).includes(q),
    );
  }, [query]);

  const filteredFamous = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAMOUS_PLAYERS.filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [query]);

  const filteredCustom = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customBots.filter((b) => !q || b.name.toLowerCase().includes(q));
  }, [customBots, query]);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        style={{
          position: 'fixed',
          left: 16,
          bottom: 20,
          zIndex: 2147483640,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '9px 14px',
          borderRadius: 999,
          border: '1px solid rgba(139, 92, 246, 0.5)',
          background: 'linear-gradient(135deg, #12141f 0%, #231942 100%)',
          color: '#f8fafc',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: 12,
          fontWeight: 700,
          boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
          cursor: 'pointer',
        }}
      >
        <Bot size={15} color="#a78bfa" />
        <span>BetterChess Archive ({LEGACY_BOTS.length} Bots)</span>
      </button>
    );
  }

  return (
    <div
      className="bc-shell"
      style={{
        position: 'fixed',
        left: 14,
        bottom: 14,
        width: 370,
        maxWidth: 'calc(100vw - 28px)',
        height: 490,
        maxHeight: 'calc(100vh - 28px)',
        zIndex: 2147483644,
        borderRadius: 14,
        border: '1px solid rgba(139, 92, 246, 0.45)',
        boxShadow: '0 22px 54px rgba(0, 0, 0, 0.65)',
      }}
    >
      <div className="bc-header" style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Bot size={16} color="#a78bfa" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>BetterChess Bots Shelf</div>
            <div style={{ fontSize: 10, color: 'var(--bc-text-muted)' }}>
              UI Shelf · No API Hooks
            </div>
          </div>
        </div>
        <button
          type="button"
          className="bc-icon-btn"
          onClick={() => setExpanded(false)}
          aria-label="Collapse bots shelf"
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ padding: '10px 12px', overflowY: 'auto', flex: 1 }}>
        <div className="bc-alert info" style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
          <ShieldCheck size={14} />
          <span>Classic bots link to Chess.com; archived &amp; custom bots launch offline in Training Arena.</span>
        </div>

        <div className="bc-tabs" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className={`bc-tab ${tab === 'legacy' ? 'active' : ''}`}
            onClick={() => setTab('legacy')}
          >
            Legacy ({LEGACY_BOTS.length})
          </button>
          <button
            type="button"
            className={`bc-tab ${tab === 'famous' ? 'active' : ''}`}
            onClick={() => setTab('famous')}
          >
            Famous ({FAMOUS_PLAYERS.length})
          </button>
          <button
            type="button"
            className={`bc-tab ${tab === 'custom' ? 'active' : ''}`}
            onClick={() => setTab('custom')}
          >
            My Bots ({customBots.length})
          </button>
        </div>

        <div style={{ position: 'relative', marginBottom: 10 }}>
          <Search
            size={13}
            style={{
              position: 'absolute',
              left: 9,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--bc-text-muted)',
            }}
          />
          <input
            type="text"
            className="bc-input"
            style={{ paddingLeft: 28 }}
            placeholder="Filter by name or year..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {tab === 'legacy' &&
          filteredLegacy.map((bot) => (
            <div className="bc-card" key={bot.id} style={{ padding: 10, marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={bot.avatar} alt={bot.name} style={{ width: 38, height: 38, borderRadius: 8 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4 }}>
                    <strong style={{ fontSize: 12 }}>{bot.name} ({bot.year})</strong>
                    <span
                      className={`bc-pill ${
                        bot.status === 'Available'
                          ? 'active'
                          : bot.status === 'Custom Recreation'
                            ? 'purple'
                            : 'amber'
                      }`}
                    >
                      {bot.status}
                    </span>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--bc-text-muted)' }}>{bot.estimatedElo}</div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    {bot.status === 'Available' && bot.originalUrl && (
                      <button
                        type="button"
                        className="bc-btn bc-btn-sm"
                        onClick={() => window.location.assign(bot.originalUrl!)}
                      >
                        <ExternalLink size={11} /> Chess.com
                      </button>
                    )}
                    <button
                      type="button"
                      className="bc-btn bc-btn-primary bc-btn-sm"
                      onClick={() => onPlayLegacy(bot)}
                    >
                      <Play size={11} /> Play Local
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

        {tab === 'famous' &&
          filteredFamous.map((player) => (
            <div className="bc-card" key={player.id} style={{ padding: 10, marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={player.avatar} alt={player.name} style={{ width: 38, height: 38, borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 12 }}>{player.name}</strong>
                    <span className="bc-pill purple">{player.style}</span>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--bc-text-muted)', marginBottom: 6 }}>
                    {player.era}
                  </div>
                  <button
                    type="button"
                    className="bc-btn bc-btn-primary bc-btn-sm"
                    onClick={() => onPlayFamous(player)}
                  >
                    <Play size={11} /> Play Local
                  </button>
                </div>
              </div>
            </div>
          ))}

        {tab === 'custom' &&
          filteredCustom.map((bot) => (
            <div className="bc-card" key={bot.id} style={{ padding: 10, marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={bot.avatar} alt={bot.name} style={{ width: 38, height: 38, borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 12 }}>{bot.name}</strong>
                    <span className="bc-pill purple">Label {bot.displayElo}</span>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--bc-text-muted)', marginBottom: 6 }}>
                    UCI {bot.engineStrength}/20 · {bot.style}
                  </div>
                  <button
                    type="button"
                    className="bc-btn bc-btn-primary bc-btn-sm"
                    onClick={() => onPlayCustom(bot)}
                  >
                    <Play size={11} /> Play Local
                  </button>
                </div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
