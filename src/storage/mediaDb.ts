const DB_NAME = 'BetterChessMediaDB';
const DB_VERSION = 1;
const STORE_NAME = 'media';

export interface StoredMediaEntry {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'background-image' | 'background-video' | 'board-texture' | 'piece';
  blob: Blob;
  createdAt: string;
}

export type StoredMediaMeta = Omit<StoredMediaEntry, 'blob'>;

const objectUrlCache = new Map<string, string>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export async function saveMediaBlob(
  id: string,
  blob: Blob,
  meta: {
    name: string;
    mimeType: string;
    kind: StoredMediaEntry['kind'];
  },
): Promise<StoredMediaMeta> {
  const db = await openDatabase();
  const entry: StoredMediaEntry = {
    id,
    name: meta.name,
    mimeType: meta.mimeType,
    size: blob.size,
    kind: meta.kind,
    blob,
    createdAt: new Date().toISOString(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(entry);
    req.onsuccess = () => {
      revokeCachedObjectUrl(id);
      const { blob: _b, ...onlyMeta } = entry;
      resolve(onlyMeta);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to save media to IndexedDB.'));
  });
}

export async function getMediaEntry(id: string): Promise<StoredMediaEntry | null> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as StoredMediaEntry | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to read media.'));
    });
  } catch {
    return null;
  }
}

export async function getMediaObjectUrl(id: string): Promise<string | null> {
  if (!id) return null;
  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  const entry = await getMediaEntry(id);
  if (!entry) return null;

  const url = URL.createObjectURL(entry.blob);
  objectUrlCache.set(id, url);
  return url;
}

export function revokeCachedObjectUrl(id: string): void {
  const url = objectUrlCache.get(id);
  if (url) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Ignore revoke errors
    }
    objectUrlCache.delete(id);
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  revokeCachedObjectUrl(id);
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore delete failure if DB missing
  }
}

export async function listMediaMeta(): Promise<StoredMediaMeta[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as StoredMediaEntry[]) ?? [];
        resolve(
          items.map(({ blob: _b, ...meta }) => meta),
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getMediaStorageUsageBytes(): Promise<number> {
  const metas = await listMediaMeta();
  return metas.reduce((sum, item) => sum + (item.size || 0), 0);
}

export async function clearAllMedia(): Promise<void> {
  for (const id of Array.from(objectUrlCache.keys())) {
    revokeCachedObjectUrl(id);
  }
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}
