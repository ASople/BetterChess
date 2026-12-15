import { validateMediaFile } from './fileValidation';

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(blob);
  });
}

export async function processLocalAvatarFile(file: File): Promise<string> {
  const validation = await validateMediaFile(file, 'avatar');
  if (!validation.valid || !validation.sanitizedBlob) {
    throw new Error(validation.error ?? 'Invalid avatar image.');
  }

  const rawDataUrl = await readBlobAsDataUrl(validation.sanitizedBlob);
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return rawDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - side) / 2));
        const sy = Math.max(0, Math.floor((img.height - side) / 2));
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const webp = canvas.toDataURL('image/webp', 0.86);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
          return;
        }
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export async function readAudioAsDataUrl(file: File): Promise<string> {
  const validation = await validateMediaFile(file, 'audio');
  if (!validation.valid || !validation.sanitizedBlob) {
    throw new Error(validation.error ?? 'Invalid audio file.');
  }
  return readBlobAsDataUrl(validation.sanitizedBlob);
}
