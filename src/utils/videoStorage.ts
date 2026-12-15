import type { UploadedVideoMeta } from '../types';

const DB_NAME = 'postwise_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'videos';

interface StoredVideoRecord {
  contentId: string;
  blob: Blob;
  meta: UploadedVideoMeta;
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'contentId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open media database.'));
  });
}

export async function saveContentVideo(
  contentId: string,
  file: File
): Promise<UploadedVideoMeta> {
  const db = await openMediaDb();
  const meta: UploadedVideoMeta = {
    fileName: file.name,
    mimeType: file.type || 'video/mp4',
    size: file.size,
    updatedAt: new Date().toISOString(),
  };
  const record: StoredVideoRecord = {
    contentId,
    blob: file,
    meta,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve(meta);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save video file.'));
    };
  });
}

export async function getContentVideoBlob(
  contentId: string
): Promise<StoredVideoRecord | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(contentId);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as StoredVideoRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to load video file.'));
    };
  });
}

export async function getAllContentVideos(): Promise<
  Record<string, StoredVideoRecord>
> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      db.close();
      const map: Record<string, StoredVideoRecord> = {};
      const list = (req.result as StoredVideoRecord[] | undefined) ?? [];
      for (const rec of list) {
        map[rec.contentId] = rec;
      }
      resolve(map);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to load stored videos.'));
    };
  });
}

export async function deleteContentVideo(contentId: string): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(contentId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to delete video file.'));
      };
    });
  } catch {
    // Ignore cleanup errors if IndexedDB is unavailable
  }
}

export function formatVideoBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}

const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|mkv|avi|3gp|ogv|mpeg|mpg)$/i;

export function isValidVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || VIDEO_EXT_RE.test(file.name);
}

export function deriveTitleFromVideoFile(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Uploaded Video';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

