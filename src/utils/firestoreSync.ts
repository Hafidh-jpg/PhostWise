import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  type FieldValue,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isValidFirebaseUid,
  OperationType,
  sanitizeString,
} from '../firebase';
import type {
  ContentCategory,
  ContentFormat,
  ContentItem,
  ContentMetrics,
  ContentStatus,
  NotificationItem,
  NotificationPreferences,
  PlannerStage,
  Platform,
  UploadedVideoMeta,
} from '../types';

const VALID_PLATFORMS: readonly Platform[] = [
  'Instagram',
  'TikTok',
  'Facebook',
  'LinkedIn',
];
const VALID_CATEGORIES: readonly ContentCategory[] = [
  'Public Relations',
  'Digital Marketing',
  'Edukasi',
  'Komunikasi Organisasi',
];
const VALID_STATUSES: readonly ContentStatus[] = [
  'Draft',
  'Scheduled',
  'Published',
  'Needs Revision',
];
const VALID_STAGES: readonly PlannerStage[] = [
  'Ideas',
  'In Progress',
  'Ready to Publish',
  'Published',
];
const VALID_FORMATS: readonly ContentFormat[] = [
  'Reels',
  'Carousel',
  'Story',
  'Video',
  'Image',
];

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

export function isValidDocId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= 128 &&
    ID_PATTERN.test(id)
  );
}

export function sanitizeDocId(raw: string, prefix = 'pw'): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  if (cleaned.length >= 1 && ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}

function sanitizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  if (typeof value === 'string' && allowed.includes(value as T)) {
    return value as T;
  }
  return fallback;
}

function sanitizeNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function sanitizeMetrics(raw?: Partial<ContentMetrics> | null): ContentMetrics {
  return {
    reach: sanitizeNumber(raw?.reach),
    impressions: sanitizeNumber(raw?.impressions),
    likes: sanitizeNumber(raw?.likes),
    comments: sanitizeNumber(raw?.comments),
    shares: sanitizeNumber(raw?.shares),
    saves: sanitizeNumber(raw?.saves),
    engagementRate: sanitizeNumber(raw?.engagementRate),
  };
}

export function sanitizeUploadedVideoMeta(
  raw?: UploadedVideoMeta | null
): UploadedVideoMeta | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    fileName: sanitizeString(raw.fileName, 'video.mp4', 255),
    mimeType: sanitizeString(raw.mimeType, 'video/mp4', 120),
    size: sanitizeNumber(raw.size),
    updatedAt: sanitizeString(raw.updatedAt, new Date().toISOString(), 40),
  };
}

export function sanitizeNotificationPrefs(
  raw?: Partial<NotificationPreferences> | null
): NotificationPreferences {
  return {
    scheduleReminder: Boolean(raw?.scheduleReminder ?? true),
    optimalTimeAlert: Boolean(raw?.optimalTimeAlert ?? true),
    revisionAlert: Boolean(raw?.revisionAlert ?? true),
    weeklyDigest: Boolean(raw?.weeklyDigest ?? false),
  };
}

export function sanitizeDateString(raw?: string | null): string {
  const trimmed = String(raw ?? '').trim();
  if (DATE_PATTERN.test(trimmed)) return trimmed;
  return '2026-11-24';
}

export function sanitizeTimeString(raw?: string | null): string {
  const trimmed = String(raw ?? '').trim();
  if (TIME_PATTERN.test(trimmed)) return trimmed;
  return '19:00';
}

export interface FirestoreContentPayload {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  caption: string;
  date: string;
  time: string;
  platform: Platform;
  category: ContentCategory;
  status: ContentStatus;
  plannerStage: PlannerStage;
  format: ContentFormat;
  targetAudience: string;
  metrics: ContentMetrics;
  uploadedVideo: UploadedVideoMeta | null;
  clientCreatedAt: string;
  createdAt: FieldValue;
  updatedAt: FieldValue;
}

export function buildContentCreatePayload(
  item: ContentItem,
  ownerId: string
): FirestoreContentPayload {
  return {
    id: sanitizeDocId(item.id, 'pw'),
    ownerId,
    title: sanitizeString(item.title, 'Untitled Content', 240),
    description: String(item.description ?? '').trim().slice(0, 1000),
    caption: String(item.caption ?? '').trim().slice(0, 5000),
    date: sanitizeDateString(item.date),
    time: sanitizeTimeString(item.time),
    platform: sanitizeEnum(item.platform, VALID_PLATFORMS, 'Instagram'),
    category: sanitizeEnum(item.category, VALID_CATEGORIES, 'Public Relations'),
    status: sanitizeEnum(item.status, VALID_STATUSES, 'Draft'),
    plannerStage: sanitizeEnum(item.plannerStage, VALID_STAGES, 'Ideas'),
    format: sanitizeEnum(item.format, VALID_FORMATS, 'Carousel'),
    targetAudience: String(item.targetAudience ?? '').trim().slice(0, 300),
    metrics: sanitizeMetrics(item.metrics),
    uploadedVideo: sanitizeUploadedVideoMeta(item.uploadedVideo),
    clientCreatedAt: sanitizeString(
      item.createdAt,
      new Date().toISOString(),
      40
    ),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function docToContentItem(data: Record<string, unknown>): ContentItem {
  const videoRaw = data.uploadedVideo;
  const uploadedVideo =
    videoRaw && typeof videoRaw === 'object'
      ? sanitizeUploadedVideoMeta(videoRaw as UploadedVideoMeta) ?? undefined
      : undefined;

  const base: ContentItem = {
    id: sanitizeDocId(String(data.id ?? ''), 'pw'),
    title: sanitizeString(data.title as string, 'Untitled Content', 240),
    description: String(data.description ?? '').slice(0, 1000),
    caption: String(data.caption ?? '').slice(0, 5000),
    date: sanitizeDateString(data.date as string),
    time: sanitizeTimeString(data.time as string),
    platform: sanitizeEnum(data.platform, VALID_PLATFORMS, 'Instagram'),
    category: sanitizeEnum(data.category, VALID_CATEGORIES, 'Public Relations'),
    status: sanitizeEnum(data.status, VALID_STATUSES, 'Draft'),
    plannerStage: sanitizeEnum(data.plannerStage, VALID_STAGES, 'Ideas'),
    format: sanitizeEnum(data.format, VALID_FORMATS, 'Carousel'),
    targetAudience: String(data.targetAudience ?? '').slice(0, 300),
    metrics: sanitizeMetrics(data.metrics as Partial<ContentMetrics>),
    createdAt: sanitizeString(
      data.clientCreatedAt as string,
      new Date().toISOString(),
      40
    ),
  };

  if (uploadedVideo) {
    base.uploadedVideo = uploadedVideo;
  }

  return base;
}

export function buildNotificationCreatePayload(
  item: NotificationItem,
  ownerId: string
) {
  return {
    id: sanitizeDocId(item.id, 'notif'),
    ownerId,
    title: sanitizeString(item.title, 'Notification', 160),
    message: sanitizeString(item.message, 'Workspace updated.', 600),
    timeLabel: sanitizeString(item.timeLabel, 'Just now', 60),
    read: Boolean(item.read),
    link: sanitizeString(item.link, '/dashboard', 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function docToNotificationItem(
  data: Record<string, unknown>
): NotificationItem {
  return {
    id: sanitizeDocId(String(data.id ?? ''), 'notif'),
    title: sanitizeString(data.title as string, 'Notification', 160),
    message: sanitizeString(data.message as string, 'Workspace updated.', 600),
    timeLabel: sanitizeString(data.timeLabel as string, 'Just now', 60),
    read: Boolean(data.read),
    link: sanitizeString(data.link as string, '/dashboard', 120),
  };
}

export interface WorkspaceBootstrapResult {
  notificationPrefs: NotificationPreferences;
  newlyInitialized: boolean;
}

export async function ensureWorkspaceInitialized(
  uid: string,
  initialPrefs: NotificationPreferences
): Promise<WorkspaceBootstrapResult> {
  if (!isValidFirebaseUid(uid)) {
    return { notificationPrefs: initialPrefs, newlyInitialized: false };
  }

  const statePath = `users/${uid}/workspace/state`;
  const stateRef = doc(db, 'users', uid, 'workspace', 'state');

  let stateSnap;
  try {
    stateSnap = await getDoc(stateRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, statePath);
  }

  if (stateSnap.exists()) {
    const data = stateSnap.data();
    return {
      notificationPrefs: sanitizeNotificationPrefs(
        data?.notificationPrefs as Partial<NotificationPreferences> | undefined
      ),
      newlyInitialized: false,
    };
  }

  const safePrefs = sanitizeNotificationPrefs(initialPrefs);

  try {
    await setDoc(stateRef, {
      ownerId: uid,
      initialized: true,
      notificationPrefs: safePrefs,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, statePath);
  }

  return { notificationPrefs: safePrefs, newlyInitialized: true };
}

export async function saveNewContentToCloud(
  uid: string,
  item: ContentItem,
  notification?: NotificationItem
): Promise<void> {
  if (!isValidFirebaseUid(uid)) return;
  const payload = buildContentCreatePayload(item, uid);
  const contentPath = `users/${uid}/contents/${payload.id}`;
  const contentRef = doc(db, 'users', uid, 'contents', payload.id);

  if (notification) {
    const notifPayload = buildNotificationCreatePayload(notification, uid);
    const notifRef = doc(db, 'users', uid, 'notifications', notifPayload.id);
    const batch = writeBatch(db);
    batch.set(contentRef, payload);
    batch.set(notifRef, notifPayload);
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, contentPath);
    }
    return;
  }

  try {
    await setDoc(contentRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, contentPath);
  }
}

export async function updateContentInCloud(
  uid: string,
  id: string,
  nextItem: ContentItem
): Promise<void> {
  if (!isValidFirebaseUid(uid) || !isValidDocId(id)) return;
  const path = `users/${uid}/contents/${id}`;
  const ref = doc(db, 'users', uid, 'contents', id);

  try {
    await updateDoc(ref, {
      title: sanitizeString(nextItem.title, 'Untitled Content', 240),
      description: String(nextItem.description ?? '').trim().slice(0, 1000),
      caption: String(nextItem.caption ?? '').trim().slice(0, 5000),
      date: sanitizeDateString(nextItem.date),
      time: sanitizeTimeString(nextItem.time),
      platform: sanitizeEnum(nextItem.platform, VALID_PLATFORMS, 'Instagram'),
      category: sanitizeEnum(
        nextItem.category,
        VALID_CATEGORIES,
        'Public Relations'
      ),
      status: sanitizeEnum(nextItem.status, VALID_STATUSES, 'Draft'),
      plannerStage: sanitizeEnum(nextItem.plannerStage, VALID_STAGES, 'Ideas'),
      format: sanitizeEnum(nextItem.format, VALID_FORMATS, 'Carousel'),
      targetAudience: String(nextItem.targetAudience ?? '').trim().slice(0, 300),
      metrics: sanitizeMetrics(nextItem.metrics),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateContentVideoInCloud(
  uid: string,
  id: string,
  videoMeta: UploadedVideoMeta | null
): Promise<void> {
  if (!isValidFirebaseUid(uid) || !isValidDocId(id)) return;
  const path = `users/${uid}/contents/${id}`;
  const ref = doc(db, 'users', uid, 'contents', id);

  try {
    await updateDoc(ref, {
      uploadedVideo: sanitizeUploadedVideoMeta(videoMeta),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContentInCloud(
  uid: string,
  id: string
): Promise<void> {
  if (!isValidFirebaseUid(uid) || !isValidDocId(id)) return;
  const path = `users/${uid}/contents/${id}`;
  const ref = doc(db, 'users', uid, 'contents', id);

  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateNotificationPrefsInCloud(
  uid: string,
  prefs: NotificationPreferences
): Promise<void> {
  if (!isValidFirebaseUid(uid)) return;
  const path = `users/${uid}/workspace/state`;
  const ref = doc(db, 'users', uid, 'workspace', 'state');

  try {
    await updateDoc(ref, {
      notificationPrefs: sanitizeNotificationPrefs(prefs),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markNotificationReadInCloud(
  uid: string,
  notificationId: string
): Promise<void> {
  if (!isValidFirebaseUid(uid) || !isValidDocId(notificationId)) return;
  const path = `users/${uid}/notifications/${notificationId}`;
  const ref = doc(db, 'users', uid, 'notifications', notificationId);

  try {
    await updateDoc(ref, {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsReadInCloud(
  uid: string,
  unreadIds: string[]
): Promise<void> {
  if (!isValidFirebaseUid(uid) || unreadIds.length === 0) return;
  const batch = writeBatch(db);
  for (const id of unreadIds) {
    if (!isValidDocId(id)) continue;
    batch.update(doc(db, 'users', uid, 'notifications', id), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `users/${uid}/notifications`
    );
  }
}

export async function resetWorkspaceInCloud(
  uid: string,
  seedContents: ContentItem[],
  seedNotifications: NotificationItem[],
  seedPrefs: NotificationPreferences
): Promise<void> {
  if (!isValidFirebaseUid(uid)) return;

  const contentsCol = collection(db, 'users', uid, 'contents');
  const notifsCol = collection(db, 'users', uid, 'notifications');

  let existingContentsSnap;
  let existingNotifsSnap;
  try {
    [existingContentsSnap, existingNotifsSnap] = await Promise.all([
      getDocs(query(contentsCol, where('ownerId', '==', uid), limit(200))),
      getDocs(query(notifsCol, where('ownerId', '==', uid), limit(100))),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/contents`);
  }

  const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  for (const snap of existingContentsSnap.docs) {
    deleteOps.push((b) => b.delete(snap.ref));
  }
  for (const snap of existingNotifsSnap.docs) {
    deleteOps.push((b) => b.delete(snap.ref));
  }

  for (let i = 0; i < deleteOps.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of deleteOps.slice(i, i + 400)) {
      op(batch);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/contents`);
    }
  }

  const createOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  for (const item of seedContents) {
    const payload = buildContentCreatePayload(item, uid);
    const ref = doc(db, 'users', uid, 'contents', payload.id);
    createOps.push((b) => b.set(ref, payload));
  }

  for (const notif of seedNotifications) {
    const payload = buildNotificationCreatePayload(notif, uid);
    const ref = doc(db, 'users', uid, 'notifications', payload.id);
    createOps.push((b) => b.set(ref, payload));
  }

  const stateRef = doc(db, 'users', uid, 'workspace', 'state');
  createOps.push((b) =>
    b.update(stateRef, {
      initialized: true,
      notificationPrefs: sanitizeNotificationPrefs(seedPrefs),
      updatedAt: serverTimestamp(),
    })
  );

  // Commit in chunks of 400 to stay well under Firestore's 500-op batch cap
  for (let i = 0; i < createOps.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of createOps.slice(i, i + 400)) {
      op(batch);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/workspace/state`);
    }
  }
}
