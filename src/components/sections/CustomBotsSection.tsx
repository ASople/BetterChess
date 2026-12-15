import { Copy, Download, Edit3, Play, Plus, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { createAvatarSvg } from '../../bots/botAvatars';
import { FAMOUS_PLAYERS } from '../../bots/famousPlayers';
import type {
  BotColorChoice,
  BotPlayStyle,
  CustomBot,
  FamousPlayer,
  MatchRecord,
} from '../../types/bots';
import { downloadJsonFile, parseImportedBot } from '../../utils/jsonPort';

interface CustomBotsSectionProps {
  bots: CustomBot[];
  matchHistory: MatchRecord[];
  onSaveBots: (next: CustomBot[]) => void;
  onPlayCustomBot: (bot: CustomBot) => void;
  onPlayFamousPlayer: (player: FamousPlayer, strength: number) => void;
}

const STYLES: BotPlayStyle[] = [
  'Aggressive',
  'Defensive',
  'Balanced',
  'Positional',
  'Random',
  'Tactical',
  'Fischer Style',
];

function createEmptyBot(): CustomBot {
  const now = new Date().toISOString();
  return {
    id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'New Sparring Bot',
    avatar: createAvatarSvg('NB', '#311042', '#0f172a', '#8b5cf6'),
    description: 'Custom Stockfish training opponent.',
    displayElo: 1400,
    engineStrength: 8,
    style: 'Balanced',
    colorChoice: 'random',
    chatLines: {
      onStart: 'Good luck! Let us play a sharp game.',
      onCapture: 'Nice capture!',
      onCheck: 'Check!',
      onBlunder: 'Interesting move...',
      onWin: 'Good game! Ready for a rematch?',
      onLoss: 'Well played! You outcalculated me.',
      onDraw: 'A fair draw.',
    },
    createdAt: now,
    updatedAt: now,
  };
}

export const CustomBotsSection: React.FC<CustomBotsSectionProps> = ({
  bots,
  matchHistory,
  onSaveBots,
  onPlayCustomBot,
  onPlayFamousPlayer,
}) => {
  const [subTab, setSubTab] = useState<'my-bots' | 'famous' | 'history'>('my-bots');
  const [editingBot, setEditingBot] = useState<CustomBot | null>(null);
  const [famousStrengths, setFamousStrengths] = useState<Record<string, number>>(() =>
    Object.fromEntries(FAMOUS_PLAYERS.map((p) => [p.id, p.defaultStrength])),
  );
  const [error, setError] = useState<string | null>(null);

  const handleSaveEditor = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingBot || !editingBot.name.trim()) {
      setError('Bot name cannot be empty.');
      return;
    }
    const updated: CustomBot = {
      ...editingBot,
      name: editingBot.name.trim(),
      updatedAt: new Date().toISOString(),
    };
    const exists = bots.some((b) => b.id === updated.id);
    const next = exists
      ? bots.map((b) => (b.id === updated.id ? updated : b))
      : [updated, ...bots];
    onSaveBots(next);
    setEditingBot(null);
    setError(null);
  };

  const handleDuplicate = (bot: CustomBot) => {
    const now = new Date().toISOString();
    const copy: CustomBot = {
      ...structuredClone(bot),
      id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${bot.name} (Copy)`,
      isPreset: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveBots([copy, ...bots]);
  };

  const handleDelete = (botId: string) => {
    onSaveBots(bots.filter((b) => b.id !== botId));
  };

  const handleImportBot = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const imported = parseImportedBot(text);
      onSaveBots([imported, ...bots]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import bot JSON.');
    }
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Custom Bots &amp; Legends</h2>
      <p className="bc-section-desc">
        Create Stockfish training opponents with separate cosmetic rating and real engine strength.
      </p>

      <div className="bc-tabs">
        <button
          className={`bc-tab ${subTab === 'my-bots' ? 'active' : ''}`}
          onClick={() => setSubTab('my-bots')}
        >
          My Bots ({bots.length})
        </button>
        <button
          className={`bc-tab ${subTab === 'famous' ? 'active' : ''}`}
          onClick={() => setSubTab('famous')}
        >
          Famous Players ({FAMOUS_PLAYERS.length})
        </button>
        <button
          className={`bc-tab ${subTab === 'history' ? 'active' : ''}`}
          onClick={() => setSubTab('history')}
        >
          History ({matchHistory.length})
        </button>
      </div>

      {error && <div className="bc-alert error">{error}</div>}

      {subTab === 'my-bots' && editingBot && (
        <form className="bc-card" onSubmit={handleSaveEditor}>
          <div className="bc-card-title">
            <span>{bots.some((b) => b.id === editingBot.id) ? 'Edit Bot' : 'Create Custom Bot'}</span>
            <button
              type="button"
              className="bc-btn bc-btn-sm"
              onClick={() => setEditingBot(null)}
            >
              Cancel
            </button>
          </div>

          <div className="bc-grid-2" style={{ marginBottom: 10 }}>
            <div>
              <label className="bc-label">Bot Name</label>
              <input
                type="text"
                className="bc-input"
                value={editingBot.name}
                maxLength={48}
                onChange={(e) => setEditingBot({ ...editingBot, name: e.target.value })}
              />
            </div>
            <div>
              <label className="bc-label">Play Style (Affects Moves)</label>
              <select
                className="bc-select"
                value={editingBot.style}
                onChange={(e) =>
                  setEditingBot({ ...editingBot, style: e.target.value as BotPlayStyle })
                }
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 10 }}>
            <label className="bc-label">Description</label>
            <input
              type="text"
              className="bc-input"
              value={editingBot.description}
              maxLength={200}
              onChange={(e) => setEditingBot({ ...editingBot, description: e.target.value })}
            />
          </div>

          <div className="bc-grid-2" style={{ marginBottom: 10 }}>
            <div>
              <label className="bc-label">Display Rating (Cosmetic Label)</label>
              <input
                type="number"
                className="bc-input"
                min={1}
                max={4000}
                value={editingBot.displayElo}
                onChange={(e) =>
                  setEditingBot({
                    ...editingBot,
                    displayElo: Math.max(1, Math.min(4000, Number(e.target.value) || 1200)),
                  })
                }
              />
            </div>
            <div>
              <label className="bc-label">Bot Plays As</label>
              <select
                className="bc-select"
                value={editingBot.colorChoice}
                onChange={(e) =>
                  setEditingBot({
                    ...editingBot,
                    colorChoice: e.target.value as BotColorChoice,
                  })
                }
              >
                <option value="random">Random Color</option>
                <option value="white">White</option>
                <option value="black">Black</option>
              </select>
            </div>
          </div>

          <div className="bc-slider-row">
            <div className="bc-slider-head">
              <span>Real Stockfish Engine Strength (UCI Skill)</span>
              <span>Level {editingBot.engineStrength} / 20</span>
            </div>
            <input
              type="range"
              className="bc-slider"
              min={1}
              max={20}
              value={editingBot.engineStrength}
              onChange={(e) =>
                setEditingBot({ ...editingBot, engineStrength: Number(e.target.value) })
              }
            />
          </div>

          <div className="bc-grid-2" style={{ marginBottom: 10 }}>
            <div>
              <label className="bc-label">Start Greeting</label>
              <input
                type="text"
                className="bc-input"
                value={editingBot.chatLines.onStart}
                onChange={(e) =>
                  setEditingBot({
                    ...editingBot,
                    chatLines: { ...editingBot.chatLines, onStart: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="bc-label">On Win Line</label>
              <input
                type="text"
                className="bc-input"
                value={editingBot.chatLines.onWin}
                onChange={(e) =>
                  setEditingBot({
                    ...editingBot,
                    chatLines: { ...editingBot.chatLines, onWin: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <button type="submit" className="bc-btn bc-btn-primary" style={{ width: '100%' }}>
            Save Bot
          </button>
        </form>
      )}

      {subTab === 'my-bots' && !editingBot && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <button
              className="bc-btn bc-btn-primary"
              onClick={() => setEditingBot(createEmptyBot())}
            >
              <Plus size={14} /> Create Bot
            </button>
            <label className="bc-btn" style={{ cursor: 'pointer' }}>
              <Upload size={14} /> Import Bot JSON
              <input type="file" accept="application/json,.json" hidden onChange={handleImportBot} />
            </label>
          </div>

          {bots.map((bot) => (
            <div className="bc-card" key={bot.id}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <img
                  src={bot.avatar}
                  alt={bot.name}
                  style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ fontWeight: 700 }}>{bot.name}</div>
                    <span className="bc-pill purple">
                      Label {bot.displayElo} · UCI {bot.engineStrength}/20 · {bot.style}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', marginTop: 4 }}>
                    {bot.description}
                  </div>
                  <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                    <button
                      className="bc-btn bc-btn-primary bc-btn-sm"
                      onClick={() => onPlayCustomBot(bot)}
                    >
                      <Play size={12} /> Play
                    </button>
                    <button
                      className="bc-btn bc-btn-sm"
                      onClick={() => setEditingBot(structuredClone(bot))}
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                    <button className="bc-btn bc-btn-sm" onClick={() => handleDuplicate(bot)}>
                      <Copy size={12} /> Duplicate
                    </button>
                    <button
                      className="bc-btn bc-btn-sm"
                      onClick={() => downloadJsonFile(`${bot.name.toLowerCase().replace(/\s+/g, '-')}.bot.json`, bot)}
                    >
                      <Download size={12} /> Export
                    </button>
                    <button
                      className="bc-btn bc-btn-danger bc-btn-sm"
                      onClick={() => handleDelete(bot.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {subTab === 'famous' && (
        <>
          <div className="bc-alert info">
            Fan-made Stockfish style reconstructions inspired by historical champions — not real human opponents.
          </div>
          {FAMOUS_PLAYERS.map((player) => {
            const strength = famousStrengths[player.id] ?? player.defaultStrength;
            return (
              <div className="bc-card" key={player.id}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <img
                    src={player.avatar}
                    alt={player.name}
                    style={{ width: 48, height: 48, borderRadius: 10, flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{player.name}</div>
                      <span className="bc-pill purple">{player.style}</span>
                    </div>
                    <div style={{ fontSize: 11, color: '#cbd5e1' }}>{player.era}</div>
                    <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', marginTop: 4 }}>
                      {player.bio}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                      {player.styleTraits.map((trait) => (
                        <span key={trait} className="bc-pill">
                          {trait}
                        </span>
                      ))}
                    </div>
                    <div className="bc-slider-row" style={{ marginTop: 10, marginBottom: 6 }}>
                      <div className="bc-slider-head">
                        <span>Adjustable Engine Strength</span>
                        <span>Level {strength} / 20</span>
                      </div>
                      <input
                        type="range"
                        className="bc-slider"
                        min={1}
                        max={20}
                        value={strength}
                        onChange={(e) =>
                          setFamousStrengths({
                            ...famousStrengths,
                            [player.id]: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <button
                      className="bc-btn bc-btn-primary bc-btn-sm"
                      onClick={() => onPlayFamousPlayer(player, strength)}
                    >
                      <Play size={12} /> Play {player.name} Recreation
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {subTab === 'history' && (
        <>
          {matchHistory.length === 0 ? (
            <div className="bc-card" style={{ textAlign: 'center', color: 'var(--bc-text-muted)' }}>
              No offline training games recorded yet. Play a match in the Training Arena!
            </div>
          ) : (
            matchHistory.map((m) => (
              <div className="bc-card" key={m.id}>
                <div className="bc-row" style={{ paddingTop: 0 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      vs {m.botName} ({m.botDisplayElo})
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--bc-text-muted)' }}>
                      Played as {m.playerColor} · {m.movesCount} moves · {m.reason}
                    </div>
                  </div>
                  <span
                    className={`bc-pill ${
                      m.result === 'win' ? 'active' : m.result === 'loss' ? 'amber' : 'purple'
                    }`}
                  >
                    {m.result.toUpperCase()}
                  </span>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
};
