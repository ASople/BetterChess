export interface FileValidationResult {
  valid: boolean;
  error?: string;
  sanitizedBlob?: Blob;
  mimeType?: string;
}

export const FILE_LIMITS = {
  backgroundImageBytes: 15 * 1024 * 1024,
  backgroundVideoBytes: 150 * 1024 * 1024,
  boardTextureBytes: 15 * 1024 * 1024,
  pieceImageBytes: 5 * 1024 * 1024,
  soundClipBytes: 512 * 1024,
  avatarImageBytes: 5 * 1024 * 1024,
} as const;

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const TEXTURE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const PIECE_MIMES = new Set(['image/svg+xml', 'image/png']);
const AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
]);

/**
 * Strips potentially dangerous elements and event-handler attributes from uploaded SVG text.
 */
export function sanitizeSvgContent(svgText: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError || !doc.documentElement || doc.documentElement.tagName.toLowerCase() !== 'svg') {
    throw new Error('Invalid SVG file.');
  }

  const forbiddenTags = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed']);
  const walker = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_ELEMENT);
  const toRemove: Element[] = [];

  let current = walker.currentNode as Element | null;
  while (current) {
    if (forbiddenTags.has(current.tagName.toLowerCase())) {
      toRemove.push(current);
    } else {
      const attrs = Array.from(current.attributes);
      for (const attr of attrs) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          current.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'xlink:href' || name === 'src') &&
          (val.startsWith('javascript:') || val.startsWith('data:text/html'))
        ) {
          current.removeAttribute(attr.name);
        }
      }
    }
    current = walker.nextNode() as Element | null;
  }

  for (const el of toRemove) {
    el.remove();
  }

  return new XMLSerializer().serializeToString(doc.documentElement);
}

export async function validateMediaFile(
  file: File,
  kind: 'background-image' | 'background-video' | 'board-texture' | 'piece' | 'audio' | 'avatar',
): Promise<FileValidationResult> {
  const mime = file.type.toLowerCase();

  if (kind === 'audio') {
    if (!AUDIO_MIMES.has(mime)) {
      return { valid: false, error: 'Unsupported audio format. Use MP3, WAV, or OGG.' };
    }
    if (file.size > FILE_LIMITS.soundClipBytes) {
      return { valid: false, error: 'Audio clip exceeds the 512 KB limit.' };
    }
    return { valid: true, sanitizedBlob: file, mimeType: mime };
  }

  if (kind === 'avatar') {
    if (!TEXTURE_MIMES.has(mime)) {
      return { valid: false, error: 'Unsupported avatar format. Use PNG, JPEG, or WEBP.' };
    }
    if (file.size > FILE_LIMITS.avatarImageBytes) {
      return { valid: false, error: 'Avatar image exceeds the 5 MB limit.' };
    }
    return { valid: true, sanitizedBlob: file, mimeType: mime };
  }

  if (kind === 'background-image') {
    if (!IMAGE_MIMES.has(mime)) {
      return { valid: false, error: 'Unsupported image format. Use PNG, JPEG, WEBP, or GIF.' };
    }
    if (file.size > FILE_LIMITS.backgroundImageBytes) {
      return { valid: false, error: 'Image exceeds the 15 MB limit.' };
    }
    return { valid: true, sanitizedBlob: file, mimeType: mime };
  }

  if (kind === 'background-video') {
    if (!VIDEO_MIMES.has(mime)) {
      return { valid: false, error: 'Unsupported video format. Use MP4 or WebM.' };
    }
    if (file.size > FILE_LIMITS.backgroundVideoBytes) {
      return { valid: false, error: 'Video exceeds the 150 MB limit.' };
    }
    return { valid: true, sanitizedBlob: file, mimeType: mime };
  }

  if (kind === 'board-texture') {
    if (!TEXTURE_MIMES.has(mime)) {
      return { valid: false, error: 'Unsupported texture format. Use PNG, JPEG, or WEBP.' };
    }
    if (file.size > FILE_LIMITS.boardTextureBytes) {
      return { valid: false, error: 'Texture exceeds the 15 MB limit.' };
    }
    return { valid: true, sanitizedBlob: file, mimeType: mime };
  }

  // Piece image (SVG or PNG)
  if (!PIECE_MIMES.has(mime)) {
    return { valid: false, error: 'Piece files must be SVG or PNG.' };
  }
  if (file.size > FILE_LIMITS.pieceImageBytes) {
    return { valid: false, error: 'Piece file exceeds the 5 MB limit.' };
  }

  if (mime === 'image/svg+xml') {
    try {
      const rawText = await file.text();
      const safeSvg = sanitizeSvgContent(rawText);
      const blob = new Blob([safeSvg], { type: 'image/svg+xml' });
      return { valid: true, sanitizedBlob: blob, mimeType: 'image/svg+xml' };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Failed to validate SVG file.',
      };
    }
  }

  return { valid: true, sanitizedBlob: file, mimeType: mime };
}
