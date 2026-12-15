import { ExternalLink, ImagePlus, Play, RotateCcw, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { LEGACY_BOTS } from '../../bots/legacyBots';
import type { LegacyBot } from '../../types/bots';
import { processLocalAvatarFile } from '../../utils/avatarProcessor';

interface LegacyBotsSectionProps {
  avatarOverrides?: Record<string, string>;
  onChangeLegacyAvatar?: (botId: string, dataUrl: string | null) => void;
  onPlayLegacy: (bot: LegacyBot) => void;
}

export const LegacyBotsSection: React.FC<LegacyBotsSectionProps> = ({
  avatarOverrides,
  onChangeLegacyAvatar,
  onPlayLegacy,
}) => {
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<'all' | number>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadAvatar = async (botId: string, file: File | null) => {
    if (!file || !onChangeLegacyAvatar) return;
    setUploadError(null);
    try {
      const dataUrl = await processLocalAvatarFile(file);
      onChangeLegacyAvatar(botId, dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to process avatar image.');
    }
  };

  const years = useMemo(
    () => Array.from(new Set(LEGACY_BOTS.map((b) => b.year))).sort((a, b) => a - b),
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEGACY_BOTS.filter((bot) => {
      if (q && !bot.name.toLowerCase().includes(q) && !bot.description.toLowerCase().includes(q)) {
        return false;
      }
      if (yearFilter !== 'all' && bot.year !== yearFilter) return false;
      if (categoryFilter !== 'all' && bot.category !== categoryFilter) return false;
      return true;
    });
  }, [query, yearFilter, categoryFilter]);

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Legacy &amp; Event Bots</h2>
      <p className="bc-section-desc">
        Archive of classic and seasonal Chess.com bots. Unavailable server events offer honest local Stockfish recreations.
      </p>

      <div className="bc-alert info">
        BetterChess never spoofs Chess.com private APIs. Archived event bots run locally in your offline Training Arena.
      </div>
      {uploadError && <div className="bc-alert error">{uploadError}</div>}

      <div className="bc-card">
        <div style={{ position: 'relative', marginBottom: 10 }}>
          <Search
            size={14}
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--bc-text-muted)',
            }}
          />
          <input
            type="text"
            className="bc-input"
            style={{ paddingLeft: 30 }}
            placeholder="Search legacy bots by name or description..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="bc-grid-2">
          <div>
            <label className="bc-label">Year</label>
            <select
              className="bc-select"
              value={yearFilter}
              onChange={(e) =>
                setYearFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
            >
              <option value="all">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="bc-label">Category</label>
            <select
              className="bc-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="Classic">Classic</option>
              <option value="Event">Event</option>
              <option value="Holiday">Holiday</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bc-card" style={{ textAlign: 'center', color: 'var(--bc-text-muted)' }}>
          No legacy bots match your filter.
        </div>
      ) : (
        filtered.map((bot) => {
          const resolvedAvatar = avatarOverrides?.[bot.id] ?? bot.avatar;
          const hasOverride = Boolean(avatarOverrides?.[bot.id]);
          return (
          <div className="bc-card" key={bot.id}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <img
                src={resolvedAvatar}
                alt={bot.name}
                style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    {bot.name}{' '}
                    <span style={{ color: 'var(--bc-text-muted)', fontWeight: 500 }}>
                      ({bot.year} · {bot.category})
                    </span>
                  </div>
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

                <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', marginTop: 4 }}>
                  {bot.description}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
                  <strong>Level:</strong> {bot.estimatedElo}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    className="bc-btn bc-btn-primary bc-btn-sm"
                    onClick={() => onPlayLegacy(bot)}
                  >
                    <Play size={12} /> Play Local Recreation
                  </button>
                  {onChangeLegacyAvatar && (
                    <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
                      <ImagePlus size={12} /> Custom Photo
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          handleUploadAvatar(bot.id, e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                  {onChangeLegacyAvatar && hasOverride && (
                    <button
                      type="button"
                      className="bc-btn bc-btn-sm"
                      onClick={() => onChangeLegacyAvatar(bot.id, null)}
                    >
                      <RotateCcw size={12} /> Reset
                    </button>
                  )}
                  {bot.status === 'Available' && bot.originalUrl && (
                    <a
                      href={bot.originalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="bc-btn bc-btn-sm"
                      style={{ textDecoration: 'none' }}
                    >
                      <ExternalLink size={12} /> Open on Chess.com
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
          );
        })
      )}
    </div>
  );
};
