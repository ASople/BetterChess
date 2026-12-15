import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { AdapterHealth } from '../../adapters/chessComAdapter';
import { DEFAULT_CONFIG } from '../../storage/chromeStorage';
import { clearAllMedia, getMediaStorageUsageBytes } from '../../storage/mediaDb';
import type { BetterChessConfig } from '../../types/config';
import { downloadJsonFile, parseImportedConfig } from '../../utils/jsonPort';

interface SettingsSectionProps {
  config: BetterChessConfig;
  adapterHealth: AdapterHealth;
  onChangeConfig: (next: BetterChessConfig, label: string) => void;
  onResetAll: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  config,
  adapterHealth,
  onChangeConfig,
  onResetAll,
}) => {
  const [mediaBytes, setMediaBytes] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getMediaStorageUsageBytes().then(setMediaBytes);
  }, [config.background.mediaId, config.board.textureMediaId, config.pieces]);

  const handleImportConfig = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const imported = parseImportedConfig(text, DEFAULT_CONFIG);
      onChangeConfig(imported, 'Imported full configuration');
      setStatusMsg('Configuration imported successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import configuration.');
    }
  };

  const handleClearMedia = async () => {
    await clearAllMedia();
    setMediaBytes(0);
    onChangeConfig(
      {
        ...config,
        background: { ...config.background, type: 'gradient', mediaId: null, mediaName: null },
        board: { ...config.board, textureMediaId: null, textureName: null },
        pieces: { ...config.pieces, customWhiteMediaIds: {}, customBlackMediaIds: {} },
      },
      'Cleared cached IndexedDB media files',
    );
    setStatusMsg('Cleared all locally stored media files.');
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Settings &amp; Storage</h2>
      <p className="bc-section-desc">
        Manage extension behavior, performance options, backups, and local storage.
      </p>

      {error && <div className="bc-alert error">{error}</div>}
      {statusMsg && <div className="bc-alert info">{statusMsg}</div>}

      <div className="bc-card">
        <div className="bc-card-title">General &amp; Performance</div>
        {[
          { key: 'enabled', label: 'Enable BetterChess Extension' },
          { key: 'autoApply', label: 'Auto-Apply Changes Live' },
          { key: 'performanceMode', label: 'Performance Mode (Pause video & heavy FX)' },
          { key: 'disableAnimations', label: 'Disable All Piece Animations' },
        ].map((item) => (
          <div className="bc-row" key={item.key}>
            <span style={{ fontSize: 12 }}>{item.label}</span>
            <label className="bc-switch">
              <input
                type="checkbox"
                checked={Boolean(config.settings[item.key as keyof BetterChessConfig['settings']])}
                onChange={(e) =>
                  onChangeConfig(
                    {
                      ...config,
                      settings: { ...config.settings, [item.key]: e.target.checked },
                    },
                    `Updated ${item.label}`,
                  )
                }
              />
              <span className="bc-switch-track" />
              <span className="bc-switch-thumb" />
            </label>
          </div>
        ))}
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Backup &amp; Reset</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="bc-btn bc-btn-sm"
            onClick={() => downloadJsonFile('betterchess-config.json', config)}
          >
            <Download size={12} /> Export Config
          </button>
          <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={12} /> Import Config
            <input type="file" accept="application/json,.json" hidden onChange={handleImportConfig} />
          </label>
          <button className="bc-btn bc-btn-danger bc-btn-sm" onClick={onResetAll}>
            <RotateCcw size={12} /> Reset Defaults
          </button>
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Local Media Storage (IndexedDB)</span>
          <span className="bc-pill">{(mediaBytes / (1024 * 1024)).toFixed(2)} MB used</span>
        </div>
        <button className="bc-btn bc-btn-danger bc-btn-sm" onClick={handleClearMedia}>
          <Trash2 size={12} /> Clear Uploaded Media
        </button>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Privacy, Fair-Play &amp; Diagnostics</span>
          <ShieldCheck size={14} color="var(--bc-green)" />
        </div>
        <div style={{ fontSize: 11, color: 'var(--bc-text-muted)', lineHeight: 1.55 }}>
          <div>
            <strong>Version:</strong> BetterChess v{config.version} (Manifest V3)
          </div>
          <div>
            <strong>Chess.com Adapter:</strong>{' '}
            {adapterHealth.isChessCom
              ? adapterHealth.boardFound
                ? `Connected (${adapterHealth.boardSelectorMatched})`
                : 'On Chess.com (waiting for board element)'
              : 'Standalone Studio Mode'}
          </div>
          <div style={{ marginTop: 6 }}>
            All media files stay locally in your browser. BetterChess never collects cookies or passwords and never runs Stockfish analysis on live Chess.com games.
          </div>
        </div>
      </div>
    </div>
  );
};
