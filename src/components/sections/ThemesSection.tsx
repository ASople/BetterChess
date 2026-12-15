import { Check, Download, Eye, Plus, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import type { BetterChessConfig } from '../../types/config';
import type { BetterChessTheme } from '../../types/themes';
import { downloadJsonFile, parseImportedTheme } from '../../utils/jsonPort';

interface ThemesSectionProps {
  config: BetterChessConfig;
  themes: BetterChessTheme[];
  previewTheme: BetterChessTheme | null;
  onApplyTheme: (theme: BetterChessTheme) => void;
  onPreviewTheme: (theme: BetterChessTheme | null) => void;
  onCreateTheme: (name: string, description: string) => void;
  onDeleteTheme: (themeId: string) => void;
  onImportTheme: (theme: BetterChessTheme) => void;
}

export const ThemesSection: React.FC<ThemesSectionProps> = ({
  config,
  themes,
  previewTheme,
  onApplyTheme,
  onPreviewTheme,
  onCreateTheme,
  onDeleteTheme,
  onImportTheme,
}) => {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      setError('Enter a name for your custom theme.');
      return;
    }
    onCreateTheme(newName.trim(), newDesc.trim() || 'Custom user theme');
    setNewName('');
    setNewDesc('');
    setError(null);
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const imported = parseImportedTheme(text);
      onImportTheme(imported);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import theme.');
    }
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Themes Library</h2>
      <p className="bc-section-desc">
        One-click theme packs updating background, board, pieces, and animations together.
      </p>

      {error && <div className="bc-alert error">{error}</div>}

      {previewTheme && (
        <div className="bc-alert info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span>Previewing: <strong>{previewTheme.name}</strong></span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="bc-btn bc-btn-primary bc-btn-sm"
              onClick={() => {
                onApplyTheme(previewTheme);
                onPreviewTheme(null);
              }}
            >
              Keep Theme
            </button>
            <button className="bc-btn bc-btn-sm" onClick={() => onPreviewTheme(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <form className="bc-card" onSubmit={handleCreate}>
        <div className="bc-card-title">
          <span>Save Current Look as Theme</span>
          <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={12} /> Import JSON
            <input type="file" accept="application/json,.json" hidden onChange={handleImport} />
          </label>
        </div>
        <div className="bc-grid-2" style={{ marginBottom: 8 }}>
          <input
            type="text"
            className="bc-input"
            placeholder="Theme name (e.g. Purple Storm)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            type="text"
            className="bc-input"
            placeholder="Short description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
        </div>
        <button type="submit" className="bc-btn bc-btn-primary bc-btn-sm">
          <Plus size={12} /> Create Theme from Current Settings
        </button>
      </form>

      <div className="bc-grid-2">
        {themes.map((theme) => {
          const isActive = config.activeThemeId === theme.id;
          return (
            <div
              key={theme.id}
              className={`bc-preset-card ${isActive ? 'selected' : ''}`}
              style={{ padding: 11 }}
            >
              <div className="bc-swatch-pair" style={{ height: 26 }}>
                <span style={{ background: theme.board.lightSquare }} />
                <span style={{ background: theme.board.darkSquare }} />
                <span style={{ background: theme.accentColor }} />
                <span style={{ background: theme.secondaryColor }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                <strong style={{ fontSize: 12 }}>{theme.name}</strong>
                {isActive && <span className="bc-pill active">Active</span>}
              </div>

              <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', margin: '4px 0 8px' }}>
                {theme.description}
              </div>

              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                <button
                  className="bc-btn bc-btn-primary bc-btn-sm"
                  onClick={() => onApplyTheme(theme)}
                >
                  <Check size={11} /> Apply
                </button>
                <button
                  className="bc-btn bc-btn-sm"
                  onClick={() => onPreviewTheme(theme)}
                >
                  <Eye size={11} /> Preview
                </button>
                <button
                  className="bc-btn bc-btn-sm"
                  onClick={() => downloadJsonFile(`${theme.id}.theme.json`, theme)}
                >
                  <Download size={11} />
                </button>
                {!theme.isBuiltIn && (
                  <button
                    className="bc-btn bc-btn-danger bc-btn-sm"
                    onClick={() => onDeleteTheme(theme.id)}
                  >
                    <Trash2 size={11} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
