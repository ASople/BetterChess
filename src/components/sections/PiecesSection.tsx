import { RotateCcw, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { getPieceSvgDataUri, PIECE_SET_LABELS } from '../../customization/pieceSvgFactory';
import { deleteMediaBlob, saveMediaBlob } from '../../storage/mediaDb';
import type { PieceCode, PieceEffect, PiecesConfig, PieceSetId } from '../../types/config';
import { validateMediaFile } from '../../utils/fileValidation';

interface PiecesSectionProps {
  pieces: PiecesConfig;
  onChange: (next: PiecesConfig, label: string) => void;
}

const PIECE_SETS = Object.keys(PIECE_SET_LABELS) as PieceSetId[];
const WHITE_CODES: PieceCode[] = ['wk', 'wq', 'wr', 'wb', 'wn', 'wp'];
const BLACK_CODES: PieceCode[] = ['bk', 'bq', 'br', 'bb', 'bn', 'bp'];

export const PiecesSection: React.FC<PiecesSectionProps> = ({ pieces, onChange }) => {
  const [uploadTarget, setUploadTarget] = useState<PieceCode>('wk');
  const [error, setError] = useState<string | null>(null);

  const handleCustomPieceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    const check = await validateMediaFile(file, 'piece');
    if (!check.valid || !check.sanitizedBlob) {
      setError(check.error ?? 'Invalid piece file.');
      return;
    }

    const isWhite = uploadTarget.startsWith('w');
    const prevId = isWhite
      ? pieces.customWhiteMediaIds[uploadTarget]
      : pieces.customBlackMediaIds[uploadTarget];
    if (prevId) {
      await deleteMediaBlob(prevId);
    }

    const id = `piece-${uploadTarget}-${Date.now()}`;
    await saveMediaBlob(id, check.sanitizedBlob, {
      name: file.name,
      mimeType: check.mimeType ?? file.type,
      kind: 'piece',
    });

    if (isWhite) {
      onChange(
        {
          ...pieces,
          customWhiteMediaIds: { ...pieces.customWhiteMediaIds, [uploadTarget]: id },
        },
        `Uploaded custom SVG/PNG for ${uploadTarget.toUpperCase()}`,
      );
    } else {
      onChange(
        {
          ...pieces,
          customBlackMediaIds: { ...pieces.customBlackMediaIds, [uploadTarget]: id },
        },
        `Uploaded custom SVG/PNG for ${uploadTarget.toUpperCase()}`,
      );
    }
  };

  const resetPieces = async () => {
    const ids = [
      ...Object.values(pieces.customWhiteMediaIds),
      ...Object.values(pieces.customBlackMediaIds),
    ].filter((v): v is string => Boolean(v));
    await Promise.all(ids.map((id) => deleteMediaBlob(id)));

    onChange(
      {
        whiteSet: 'classic',
        blackSet: 'classic',
        customWhiteMediaIds: {},
        customBlackMediaIds: {},
        scale: 94,
        effect: 'none',
      },
      'Reset pieces to Classic default',
    );
  };

  return (
    <div className="bc-section-enter">
      <h2 className="bc-section-title">Custom Pieces</h2>
      <p className="bc-section-desc">
        Mix &amp; match White and Black piece sets independently, or upload custom sanitized SVG/PNG graphics.
      </p>

      {error && <div className="bc-alert error">{error}</div>}

      <div className="bc-card">
        <div className="bc-card-title">
          <span>White Pieces Set</span>
          <span className="bc-pill purple">{PIECE_SET_LABELS[pieces.whiteSet]}</span>
        </div>
        <div className="bc-grid-4" style={{ marginBottom: 10 }}>
          {PIECE_SETS.map((setId) => (
            <button
              key={`w-${setId}`}
              className={`bc-preset-card ${pieces.whiteSet === setId ? 'selected' : ''}`}
              onClick={() =>
                onChange(
                  { ...pieces, whiteSet: setId },
                  `White pieces: ${PIECE_SET_LABELS[setId]}`,
                )
              }
            >
              <img
                src={getPieceSvgDataUri('wn', setId)}
                alt={setId}
                style={{ width: 28, height: 28, display: 'block', margin: '0 auto 4px' }}
              />
              <div style={{ fontSize: 11, fontWeight: 600, textAlign: 'center' }}>
                {PIECE_SET_LABELS[setId]}
              </div>
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-around', paddingTop: 4 }}>
          {WHITE_CODES.map((code) => (
            <img
              key={code}
              src={getPieceSvgDataUri(code, pieces.whiteSet)}
              alt={code}
              style={{ width: 28, height: 28 }}
            />
          ))}
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">
          <span>Black Pieces Set</span>
          <span className="bc-pill purple">{PIECE_SET_LABELS[pieces.blackSet]}</span>
        </div>
        <div className="bc-grid-4" style={{ marginBottom: 10 }}>
          {PIECE_SETS.map((setId) => (
            <button
              key={`b-${setId}`}
              className={`bc-preset-card ${pieces.blackSet === setId ? 'selected' : ''}`}
              onClick={() =>
                onChange(
                  { ...pieces, blackSet: setId },
                  `Black pieces: ${PIECE_SET_LABELS[setId]}`,
                )
              }
            >
              <img
                src={getPieceSvgDataUri('bn', setId)}
                alt={setId}
                style={{ width: 28, height: 28, display: 'block', margin: '0 auto 4px' }}
              />
              <div style={{ fontSize: 11, fontWeight: 600, textAlign: 'center' }}>
                {PIECE_SET_LABELS[setId]}
              </div>
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-around', paddingTop: 4 }}>
          {BLACK_CODES.map((code) => (
            <img
              key={code}
              src={getPieceSvgDataUri(code, pieces.blackSet)}
              alt={code}
              style={{ width: 28, height: 28 }}
            />
          ))}
        </div>
      </div>

      <div className="bc-card">
        <div className="bc-card-title">Size, Effects &amp; Custom Upload</div>

        <div className="bc-slider-row">
          <div className="bc-slider-head">
            <span>Piece Scale</span>
            <span>{pieces.scale}%</span>
          </div>
          <input
            type="range"
            className="bc-slider"
            min={70}
            max={105}
            value={pieces.scale}
            onChange={(e) =>
              onChange({ ...pieces, scale: Number(e.target.value) }, 'Adjusted piece size')
            }
          />
        </div>

        <div className="bc-grid-2" style={{ marginBottom: 10 }}>
          <div>
            <label className="bc-label">Piece Effect</label>
            <select
              className="bc-select"
              value={pieces.effect}
              onChange={(e) =>
                onChange(
                  { ...pieces, effect: e.target.value as PieceEffect },
                  `Set piece effect: ${e.target.value}`,
                )
              }
            >
              <option value="none">None</option>
              <option value="glow">Violet Glow</option>
              <option value="neon-outline">Cyan Neon</option>
              <option value="drop-shadow">Drop Shadow</option>
            </select>
          </div>
          <div>
            <label className="bc-label">Custom Piece Slot</label>
            <select
              className="bc-select"
              value={uploadTarget}
              onChange={(e) => setUploadTarget(e.target.value as PieceCode)}
            >
              {[...WHITE_CODES, ...BLACK_CODES].map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bc-row" style={{ paddingBottom: 0 }}>
          <label className="bc-btn bc-btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={13} /> Upload SVG / PNG for {uploadTarget.toUpperCase()}
            <input
              type="file"
              accept="image/svg+xml,image/png"
              hidden
              onChange={handleCustomPieceUpload}
            />
          </label>
          <button className="bc-btn bc-btn-danger bc-btn-sm" onClick={resetPieces}>
            <RotateCcw size={12} /> Reset Default
          </button>
        </div>
      </div>
    </div>
  );
};
