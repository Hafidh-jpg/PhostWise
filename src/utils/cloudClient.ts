import type {
  AppLanguage,
  CloudHealthStatus,
  ContentItem,
  DriveFileRecord,
  NotificationItem,
  NotificationPreferences,
} from '../types';

export interface WorkspaceAccountUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  timezone: string;
  theme: 'light' | 'dark';
  language: AppLanguage;
  photoURL: string;
  providerId: 'password';
  authType: 'workspace';
}

export type AuthMeResponseUser =
  | WorkspaceAccountUser
  | {
      uid: string;
      email: string;
      displayName: string;
      authType: 'firebase';
    };

export interface DriveFilesResponse {
  files: DriveFileRecord[];
  totalBytes: number;
  maxFileBytes: number;
}

export interface WorkspaceSyncPayload {
  contents: ContentItem[];
  notifications: NotificationItem[];
  notificationPrefs: NotificationPreferences;
}

export class CloudClientError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const CSRF_HEADER = { 'X-Requested-With': 'POSTWISE' } as const;

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) {
    throw new CloudClientError(
      'CLOUD_SERVER_UNAVAILABLE',
      'Workspace Cloud server is unavailable on this static host.',
      res.status || 503
    );
  }
  const data = (await res.json()) as T & { error?: string; message?: string };
  if (!res.ok) {
    throw new CloudClientError(
      data?.error || 'REQUEST_FAILED',
      data?.message || `Request failed (${res.status})`,
      res.status
    );
  }
  return data;
}

export async function fetchCloudHealth(): Promise<CloudHealthStatus> {
  try {
    const res = await fetch('/api/health', { credentials: 'same-origin' });
    const data = await parseJsonResponse<Partial<CloudHealthStatus>>(res);
    return {
      ok: Boolean(data.ok),
      cloudDriveEnabled: Boolean(data.cloudDriveEnabled),
      workspaceAuthEnabled: Boolean(data.workspaceAuthEnabled),
      maxFileBytes:
        typeof data.maxFileBytes === 'number'
          ? data.maxFileBytes
          : 150 * 1024 * 1024,
    };
  } catch {
    return {
      ok: false,
      cloudDriveEnabled: false,
      workspaceAuthEnabled: false,
      maxFileBytes: 150 * 1024 * 1024,
    };
  }
}

export async function fetchAuthMe(): Promise<{
  cloudAvailable: boolean;
  user: AuthMeResponseUser | null;
}> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    const data = await parseJsonResponse<{ user: AuthMeResponseUser | null }>(res);
    return { cloudAvailable: true, user: data.user ?? null };
  } catch {
    return { cloudAvailable: false, user: null };
  }
}

export async function registerWorkspaceAccount(input: {
  email: string;
  password: string;
  displayName?: string;
  role?: string;
  timezone?: string;
  theme?: 'light' | 'dark';
  language?: AppLanguage;
}): Promise<WorkspaceAccountUser> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ user: WorkspaceAccountUser }>(res);
  return data.user;
}

export async function loginWorkspaceAccount(input: {
  email: string;
  password: string;
}): Promise<WorkspaceAccountUser> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify(input),
  });
  const data = await parseJsonResponse<{ user: WorkspaceAccountUser }>(res);
  return data.user;
}

export async function bridgeFirebaseToken(idToken: string): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/firebase-bridge', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...CSRF_HEADER,
      },
      body: JSON.stringify({ idToken }),
    });
    await parseJsonResponse<{ ok: boolean }>(res);
    return true;
  } catch {
    return false;
  }
}

export async function patchWorkspaceProfile(
  patch: Partial<
    Pick<
      WorkspaceAccountUser,
      'displayName' | 'role' | 'timezone' | 'theme' | 'language' | 'photoURL'
    >
  >
): Promise<WorkspaceAccountUser> {
  const res = await fetch('/api/auth/profile', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify(patch),
  });
  const data = await parseJsonResponse<{ user: WorkspaceAccountUser }>(res);
  return data.user;
}

export async function logoutCloudSession(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { ...CSRF_HEADER },
    });
  } catch {
    // ignore offline/static host errors on logout
  }
}

export async function fetchWorkspaceData(): Promise<WorkspaceSyncPayload> {
  const res = await fetch('/api/workspace', { credentials: 'same-origin' });
  return parseJsonResponse<WorkspaceSyncPayload>(res);
}

export async function saveWorkspaceData(
  payload: WorkspaceSyncPayload
): Promise<void> {
  const res = await fetch('/api/workspace', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify(payload),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function fetchDriveFiles(): Promise<DriveFilesResponse> {
  const res = await fetch('/api/drive/files', { credentials: 'same-origin' });
  return parseJsonResponse<DriveFilesResponse>(res);
}

export async function uploadDriveVideoChunked(
  contentId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<DriveFileRecord> {
  onProgress?.(2);
  const initRes = await fetch('/api/drive/upload-init', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify({
      contentId,
      fileName: file.name,
      mimeType: file.type || 'video/mp4',
      size: file.size,
    }),
  });
  const initData = await parseJsonResponse<{
    uploadId: string;
    chunkBytes?: number;
  }>(initRes);

  const chunkSize =
    typeof initData.chunkBytes === 'number' && initData.chunkBytes > 0
      ? initData.chunkBytes
      : 2 * 1024 * 1024;
  const totalBytes = Math.max(1, file.size);
  let offset = 0;

  while (offset < file.size) {
    const end = Math.min(file.size, offset + chunkSize);
    const slice = file.slice(offset, end);
    const buffer = await slice.arrayBuffer();

    const chunkRes = await fetch(
      `/api/drive/upload-chunk?uploadId=${encodeURIComponent(initData.uploadId)}`,
      {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/octet-stream',
          ...CSRF_HEADER,
        },
        body: buffer,
      }
    );
    await parseJsonResponse<{ ok: boolean; receivedBytes: number }>(chunkRes);
    offset = end;
    onProgress?.(Math.min(96, Math.max(5, Math.round((offset / totalBytes) * 95))));
  }

  const completeRes = await fetch('/api/drive/upload-complete', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify({ uploadId: initData.uploadId }),
  });
  const completeData = await parseJsonResponse<{ file: DriveFileRecord }>(
    completeRes
  );
  onProgress?.(100);
  return completeData.file;
}

export async function saveDriveVideoLink(
  contentId: string,
  url: string,
  fileName: string
): Promise<DriveFileRecord> {
  const res = await fetch('/api/drive/link', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...CSRF_HEADER,
    },
    body: JSON.stringify({ contentId, url, fileName }),
  });
  const data = await parseJsonResponse<{ file: DriveFileRecord }>(res);
  return data.file;
}

export async function deleteDriveFileByContent(
  contentId: string
): Promise<void> {
  try {
    const res = await fetch(
      `/api/drive/by-content/${encodeURIComponent(contentId)}`,
      {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { ...CSRF_HEADER },
      }
    );
    if (res.ok) {
      await parseJsonResponse<{ ok: boolean }>(res);
    }
  } catch {
    // ignore cleanup errors if offline or static host
  }
}

export interface CloudVideoLinkInfo {
  isValid: boolean;
  isGoogleDrive: boolean;
  embedUrl: string | null;
  directVideoUrl: string | null;
  openUrl: string;
}

export function parseGoogleDrivePreviewUrl(rawUrl: string): CloudVideoLinkInfo {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        isValid: false,
        isGoogleDrive: false,
        embedUrl: null,
        directVideoUrl: null,
        openUrl: '',
      };
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'drive.google.com' || host.endsWith('.drive.google.com')) {
      const pathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const idParam = parsed.searchParams.get('id');
      const fileId =
        pathMatch?.[1] ||
        (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam) ? idParam : null);

      if (fileId) {
        return {
          isValid: true,
          isGoogleDrive: true,
          embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
          directVideoUrl: null,
          openUrl: parsed.toString(),
        };
      }
    }

    return {
      isValid: true,
      isGoogleDrive: false,
      embedUrl: null,
      directVideoUrl: parsed.toString(),
      openUrl: parsed.toString(),
    };
  } catch {
    return {
      isValid: false,
      isGoogleDrive: false,
      embedUrl: null,
      directVideoUrl: null,
      openUrl: '',
    };
  }
}
