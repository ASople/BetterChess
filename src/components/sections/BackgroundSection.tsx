import { Film, Image, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { deleteMediaBlob, saveMediaBlob } from '../../storage/mediaDb';
import type { BackgroundConfig } from '../../types/config';
import { validateMediaFile } from '../../utils/fileValidation';

interface BackgroundSectionProps {
  background: BackgroundConfig;
  performanceMode: boolean;
  onChange: (next: BackgroundConfig, label: string) => void;
}

const PRESET_GRADIENTS = [
  {
    name: 'Obsidian Violet',
    css: 'radial-gradient(circle at 20% 20%, #2e1065 0%, #0f172a 55%, #07080d 100%)',
  },
  {
    name: 'Cyber Horizon',
    css: 'linear-gradient(135deg, #090d16 0%, #1e1035 52%, #091e2c 100%)',
  },
  {
    name: 'Deep Space',
    css: 'radial-gradient(circle at 75% 25%, #312e81 0%, #1e1b4b 38%, #05050a 100%)',
  },
  {
    name: 'Midnight Steel',
    css: 'linear-gradient(160deg, #020617 0%, #0f172a 60%, #172554 100%)',
  },
];

export const BackgroundSection: React.FC<BackgroundSectionProps> = ({
  background,
  performanceMode,
  onChange,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'background-image' | 'background-video',
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const check = await validateMediaFile(file, kind);
      if (!check.valid || !check.sanitizedBlob) {
        setError(check.error ?? 'Invalid media file.');
        return;
      }

      if (background.mediaId) {
        await deleteMediaBlob(background.mediaId);
      }

      const id = `bg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, check.sanitizedBlob, {
        name: file.name,
        mimeType: check.mimeType ?? file.type,
        kind,
      });

      onChange(
        {
          ...background,
          type: kind === 'background-video' ? 'video' : 'image',
          mediaId: id,
          mediaName: file.name,
        },
        `Updated background ${kind === 'background-video' ? 'video' : 'image'}: ${file.name}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to store background in IndexedDB.');
    } finally {
      setUploading(false);
    }
  };

  const clearUploadedMedia = async () => {
    if (background.mediaId) {
      await deleteMediaBlob(background.mediaId);
    }
    onChange(
      {
        ...background,
        type: 'gradient',
        mediaId: null,
        mediaName: null,
      },
      'Cleared custom background media',
    );
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Background &amp; Video</h2>
      <p className="bc-section-desc">
        Upload local images or muted MP4/WebM video wallpapers. Stored locally in IndexedDB (never synced or uploaded).
      </p>

      {error && <div className="bc-alert error">{error}</div>}
      {performanceMode && background.type === 'video' && (
        <div className="bc-alert info">
          Performance Mode is active: video playback is paused to save CPU/GPU.
        </div>
      )}

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Media Source</span>
          {background.mediaName && (
            <span className="bc-pill purple">{background.mediaName}</span>
          )}
        </div>

        <div className="bc-grid-2" style={{ marginBottom: 10 }}>
          <label className="bc-btn" style={{ cursor: 'pointer' }}>
            <Image size={14} /> {uploading ? 'Saving...' : 'Upload Image'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={(e) => handleFileUpload(e, 'background-image')}
            />
          </label>
          <label className="bc-btn bc-btn-primary" style={{ cursor: 'pointer' }}>
            <Film size={14} /> {uploading ? 'Saving...' : 'Upload Video (MP4/WebM)'}
            <input
              type="file"
              accept="video/mp4,video/webm"
              hidden
              onChange={(e) => handleFileUpload(e, 'background-video')}
            />
          </label>
        </div>

        <div className="bc-grid-2">
          {PRESET_GRADIENTS.map((g) => (
            <button
              key={g.name}
              className={`bc-preset-card ${
                background.type === 'gradient' && background.gradient === g.css ? 'selected' : ''
              }`}
              onClick={() =>
                onChange(
                  { ...background, type: 'gradient', gradient: g.css },
                  `Selected background gradient: ${g.name}`,
                )
              }
            >
              <div
                style={{
                  height: 20,
                  borderRadius: 5,
                  background: g.css,
                  marginBottom: 5,
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              />
              <div style={{ fontSize: 11, fontWeight: 600 }}>{g.name}</div>
            </button>
          ))}
        </div>

        <div className="bc-row" style={{ marginTop: 8, paddingBottom: 0 }}>
          <button
            className="bc-btn bc-btn-sm"
            onClick={() => onChange({ ...background, type: 'none' }, 'Disabled custom background')}
          >
            Default Chess.com
          </button>
          {background.mediaId && (
            <button className="bc-btn bc-btn-danger bc-btn-sm" onClick={clearUploadedMedia}>
              <Trash2 size={12} /> Remove File
            </button>
          )}
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Visual Tuning</div>

        {[
          { key: 'scale', label: 'Scale', min: 100, max: 180, unit: '%' },
          { key: 'posX', label: 'Horizontal Position', min: 0, max: 100, unit: '%' },
          { key: 'posY', label: 'Vertical Position', min: 0, max: 100, unit: '%' },
          { key: 'brightness', label: 'Brightness', min: 30, max: 140, unit: '%' },
          { key: 'blur', label: 'Blur', min: 0, max: 20, unit: 'px' },
          { key: 'dim', label: 'Dim Overlay', min: 0, max: 85, unit: '%' },
          { key: 'opacity', label: 'Opacity', min: 15, max: 100, unit: '%' },
        ].map((slider) => {
          const val = background[slider.key as keyof BackgroundConfig] as number;
          return (
            <div className="bc-slider-row" key={slider.key}>
              <div className="bc-slider-head">
                <span>{slider.label}</span>
                <span>
                  {val}
                  {slider.unit}
                </span>
              </div>
              <input
                type="range"
                className="bc-slider"
                min={slider.min}
                max={slider.max}
                value={val}
                onChange={(e) =>
                  onChange(
                    { ...background, [slider.key]: Number(e.target.value) },
                    `Adjusted background ${slider.label.toLowerCase()}`,
                  )
                }
              />
            </div>
          );
        })}
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Video Playback &amp; Performance</div>
        {[
          { key: 'animate', label: 'Enable Background Video Playback (Muted)' },
          { key: 'loop', label: 'Loop Video Seamlessly' },
          { key: 'pauseOnHidden', label: 'Auto-Pause When Tab Is Hidden' },
        ].map((toggle) => (
          <div className="bc-row" key={toggle.key}>
            <span style={{ fontSize: 12 }}>{toggle.label}</span>
            <label className="bc-switch">
              <input
                type="checkbox"
                checked={Boolean(background[toggle.key as keyof BackgroundConfig])}
                onChange={(e) =>
                  onChange(
                    { ...background, [toggle.key]: e.target.checked },
                    `Toggled ${toggle.label}`,
                  )
                }
              />
              <span className="bc-switch-track" />
              <span className="bc-switch-thumb" />
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};
