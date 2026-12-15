import { Image, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { BOARD_PRESETS } from '../../customization/boardEngine';
import { deleteMediaBlob, saveMediaBlob } from '../../storage/mediaDb';
import type { BoardConfig, BoardEffect } from '../../types/config';
import { validateMediaFile } from '../../utils/fileValidation';

interface BoardSectionProps {
  board: BoardConfig;
  onChange: (next: BoardConfig, label: string) => void;
}

export const BoardSection: React.FC<BoardSectionProps> = ({ board, onChange }) => {
  const [error, setError] = useState<string | null>(null);

  const handleTextureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    const check = await validateMediaFile(file, 'board-texture');
    if (!check.valid || !check.sanitizedBlob) {
      setError(check.error ?? 'Invalid texture file.');
      return;
    }

    if (board.textureMediaId) {
      await deleteMediaBlob(board.textureMediaId);
    }

    const id = `tex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await saveMediaBlob(id, check.sanitizedBlob, {
      name: file.name,
      mimeType: check.mimeType ?? file.type,
      kind: 'board-texture',
    });

    onChange(
      { ...board, textureMediaId: id, textureName: file.name },
      `Uploaded board texture: ${file.name}`,
    );
  };

  const clearTexture = async () => {
    if (board.textureMediaId) {
      await deleteMediaBlob(board.textureMediaId);
    }
    onChange(
      { ...board, textureMediaId: null, textureName: null },
      'Removed custom board texture',
    );
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Custom Board</h2>
      <p className="bc-section-desc">
        Pick one of 8 presets or customize square colors, uploaded textures, opacity, and move highlights.
      </p>

      {error && <div className="bc-alert error">{error}</div>}

      <div className="bc-card">
        <div className="bc-card-title">Board Presets</div>
        <div className="bc-grid-4">
          {BOARD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={`bc-preset-card ${board.preset === preset.id ? 'selected' : ''}`}
              onClick={() =>
                onChange(
                  {
                    ...board,
                    preset: preset.id,
                    lightSquare: preset.lightSquare,
                    darkSquare: preset.darkSquare,
                    moveHighlightColor: preset.moveHighlightColor,
                    lastMoveColor: preset.lastMoveColor,
                    borderGlow: preset.borderGlow,
                    effect: preset.effect,
                  },
                  `Applied ${preset.name} board style`,
                )
              }
            >
              <div className="bc-swatch-pair">
                <span style={{ background: preset.lightSquare }} />
                <span style={{ background: preset.darkSquare }} />
              </div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>{preset.name}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Square Colors &amp; Highlights</div>
        <div className="bc-grid-2">
          <div>
            <label className="bc-label">Light Squares</label>
            <input
              type="color"
              className="bc-input"
              style={{ height: 36, padding: 3 }}
              value={board.lightSquare.startsWith('#') ? board.lightSquare : '#e0e7ff'}
              onChange={(e) =>
                onChange({ ...board, lightSquare: e.target.value }, 'Changed light square color')
              }
            />
          </div>
          <div>
            <label className="bc-label">Dark Squares</label>
            <input
              type="color"
              className="bc-input"
              style={{ height: 36, padding: 3 }}
              value={board.darkSquare.startsWith('#') ? board.darkSquare : '#4c1d95'}
              onChange={(e) =>
                onChange({ ...board, darkSquare: e.target.value }, 'Changed dark square color')
              }
            />
          </div>
          <div>
            <label className="bc-label">Legal Move Highlight</label>
            <input
              type="color"
              className="bc-input"
              style={{ height: 36, padding: 3 }}
              value={board.moveHighlightColor.startsWith('#') ? board.moveHighlightColor : '#a855f7'}
              onChange={(e) =>
                onChange(
                  { ...board, moveHighlightColor: e.target.value },
                  'Changed move highlight color',
                )
              }
            />
          </div>
          <div>
            <label className="bc-label">Board Effect</label>
            <select
              className="bc-select"
              value={board.effect}
              onChange={(e) =>
                onChange(
                  { ...board, effect: e.target.value as BoardEffect },
                  `Set board effect: ${e.target.value}`,
                )
              }
            >
              <option value="none">None</option>
              <option value="glow">Neon Glow</option>
              <option value="glass">Frosted Glass</option>
              <option value="scanlines">Cyber Scanlines</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Custom Texture &amp; Opacity</span>
          {board.textureName && <span className="bc-pill purple">{board.textureName}</span>}
        </div>

        <div className="bc-slider-row">
          <div className="bc-slider-head">
            <span>Board Opacity</span>
            <span>{board.opacity}%</span>
          </div>
          <input
            type="range"
            className="bc-slider"
            min={35}
            max={100}
            value={board.opacity}
            onChange={(e) =>
              onChange({ ...board, opacity: Number(e.target.value) }, 'Adjusted board opacity')
            }
          />
        </div>

        <div className="bc-row">
          <span style={{ fontSize: 12 }}>Outer Border Glow</span>
          <label className="bc-switch">
            <input
              type="checkbox"
              checked={board.borderGlow}
              onChange={(e) =>
                onChange({ ...board, borderGlow: e.target.checked }, 'Toggled board border glow')
              }
            />
            <span className="bc-switch-track" />
            <span className="bc-switch-thumb" />
          </label>
        </div>

        <div className="bc-row" style={{ paddingBottom: 0 }}>
          <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
            <Image size={13} /> Upload Board Texture
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={handleTextureUpload}
            />
          </label>
          {board.textureMediaId && (
            <button className="bc-btn bc-btn-danger bc-btn-sm" onClick={clearTexture}>
              <Trash2 size={12} /> Clear Texture
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
