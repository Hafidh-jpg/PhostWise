import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import type {
  ContentItem,
  NotificationItem,
  NotificationPreferences,
  PlannerStage,
  UploadedVideoMeta,
  UserSettings,
} from '../types';
import {
  DEFAULT_AVATAR_URL,
  DEFAULT_SETTINGS,
  INITIAL_NOTIFICATIONS,
  SEED_CONTENTS,
} from '../data/seedData';
import { getTranslations, type TranslationDict } from '../i18n/translations';
import {
  db,
  handleFirestoreError,
  normalizeLanguage,
  OperationType,
} from '../firebase';
import { mapStageToStatus, mapStatusToStage } from '../utils/formatters';
import { deleteContentVideo } from '../utils/videoStorage';
import {
  deleteContentInCloud,
  docToContentItem,
  docToNotificationItem,
  ensureWorkspaceInitialized,
  markAllNotificationsReadInCloud,
  markNotificationReadInCloud,
  resetWorkspaceInCloud,
  sanitizeNotificationPrefs,
  saveNewContentToCloud,
  updateContentInCloud,
  updateContentVideoInCloud,
  updateNotificationPrefsInCloud,
} from '../utils/firestoreSync';
import {
  deleteDriveFileByContent,
  fetchWorkspaceData,
  saveWorkspaceData,
} from '../utils/cloudClient';
import { useAuth } from './AuthContext';

const STORAGE_KEYS = {
  CONTENTS: 'postwise_contents_v1',
  SETTINGS: 'postwise_settings_v3',
  NOTIFICATIONS: 'postwise_notifications_v1',
};

export interface ContentModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  editingItem?: ContentItem | null;
  prefill?: Partial<ContentItem>;
}

interface PostwiseContextValue {
  contents: ContentItem[];
  settings: UserSettings;
  t: TranslationDict;
  notifications: NotificationItem[];
  cloudSynced: boolean;
  cloudSyncing: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  modalState: ContentModalState;
  openCreateModal: (prefill?: Partial<ContentItem>) => void;
  openEditModal: (item: ContentItem) => void;
  closeModal: () => void;
  addContent: (
    item: Omit<ContentItem, 'id' | 'createdAt' | 'metrics' | 'plannerStage'> & {
      plannerStage?: PlannerStage;
      metrics?: ContentItem['metrics'];
    }
  ) => ContentItem;
  updateContent: (id: string, patch: Partial<ContentItem>) => void;
  deleteContent: (id: string) => void;
  attachContentVideo: (id: string, videoMeta: UploadedVideoMeta) => void;
  removeContentVideo: (id: string) => void;
  movePlannerStage: (id: string, stage: PlannerStage) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearWorkspace: () => void;
  resetDemoData: () => void;
  kpis: {
    totalPublished: number;
    totalScheduled: number;
    totalDrafts: number;
    totalNeedsRevision: number;
  };
}

const PostwiseContext = createContext<PostwiseContextValue | null>(null);

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadGuestSettings(): UserSettings {
  const loaded = loadStorage<Partial<UserSettings>>(
    STORAGE_KEYS.SETTINGS,
    DEFAULT_SETTINGS
  );
  const merged: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...loaded,
    language: normalizeLanguage(loaded.language),
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...(loaded.notifications ?? {}),
    },
  };
  if (merged.name.trim().toLowerCase() === 'hafidh') {
    return { ...merged, name: 'User' };
  }
  return merged;
}

export function PostwiseProvider({ children }: { children: React.ReactNode }) {
  const [contents, setContents] = useState<ContentItem[]>(() =>
    loadStorage<ContentItem[]>(STORAGE_KEYS.CONTENTS, SEED_CONTENTS)
  );
  const [settings, setSettings] = useState<UserSettings>(loadGuestSettings);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStorage<NotificationItem[]>(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    )
  );
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);

  const { user, profile, authReady, syncProfilePatch } = useAuth();
  const prevSettingsUidRef = useRef<string | null>(null);
  const prevCloudUidRef = useRef<string | null>(null);
  const contentsRef = useRef(contents);
  const settingsRef = useRef(settings);
  const notificationsRef = useRef(notifications);
  const pendingCreatesRef = useRef<Record<string, Promise<void> | undefined>>(
    {}
  );

  contentsRef.current = contents;
  settingsRef.current = settings;
  notificationsRef.current = notifications;

  const cloudMode = user?.authType ?? null;
  const cloudUid =
    authReady &&
    user &&
    profile &&
    profile.uid === user.uid &&
    (user.authType === 'workspace' ||
      (Boolean(user.email) && Boolean(user.emailVerified)))
      ? user.uid
      : null;

  const [searchQuery, setSearchQuery] = useState('');
  const [modalState, setModalState] = useState<ContentModalState>({
    isOpen: false,
    mode: 'create',
    editingItem: null,
    prefill: undefined,
  });

  // Sync user profile fields into settings
  useEffect(() => {
    const currentUid = user?.uid ?? null;
    if (currentUid && profile) {
      prevSettingsUidRef.current = currentUid;
      setSettings((prev) => ({
        ...prev,
        name: profile.displayName || prev.name,
        role: profile.role || prev.role,
        avatarUrl: profile.photoURL || prev.avatarUrl,
        timezone: profile.timezone || prev.timezone,
        theme: profile.theme || prev.theme,
        language: profile.language || prev.language,
      }));
    } else if (!currentUid && prevSettingsUidRef.current) {
      prevSettingsUidRef.current = null;
      setSettings({
        ...loadGuestSettings(),
        name: 'User',
        avatarUrl: DEFAULT_AVATAR_URL,
      });
    }
  }, [user?.uid, profile]);

  // Clear stale guest demo items as soon as a user signs in (before profile/cloud settles)
  useEffect(() => {
    if (!authReady) return;
    if (user && !cloudUid) {
      setContents([]);
      setNotifications([]);
    }
  }, [authReady, user, cloudUid]);

  // Bootstrap and live-sync workspace progress with Firestore or Cloud Workspace server
  useEffect(() => {
    if (!cloudUid || !cloudMode) {
      setCloudSynced(false);
      setCloudSyncing(false);
      if (prevCloudUidRef.current) {
        prevCloudUidRef.current = null;
        if (!user) {
          setContents(
            loadStorage<ContentItem[]>(STORAGE_KEYS.CONTENTS, SEED_CONTENTS)
          );
          setNotifications(
            loadStorage<NotificationItem[]>(
              STORAGE_KEYS.NOTIFICATIONS,
              INITIAL_NOTIFICATIONS
            )
          );
        }
      }
      return;
    }

    prevCloudUidRef.current = cloudUid;
    let active = true;
    let unsubContents: (() => void) | undefined;
    let unsubNotifs: (() => void) | undefined;
    let unsubState: (() => void) | undefined;

    setCloudSyncing(true);
    setCloudSynced(false);
    setContents([]);
    setNotifications([]);

    if (cloudMode === 'workspace') {
      void (async () => {
        try {
          const data = await fetchWorkspaceData();
          if (!active) return;
          setContents(Array.isArray(data.contents) ? data.contents : []);
          setNotifications(
            Array.isArray(data.notifications) ? data.notifications : []
          );
          setSettings((prev) => ({
            ...prev,
            notifications: sanitizeNotificationPrefs(
              data.notificationPrefs ?? prev.notifications
            ),
          }));
          setCloudSynced(true);
          setCloudSyncing(false);
        } catch (err) {
          console.error('Failed to sync workspace from server:', err);
          if (active) {
            setCloudSyncing(false);
          }
        }
      })();

      return () => {
        active = false;
      };
    }

    void (async () => {
      try {
        const boot = await ensureWorkspaceInitialized(
          cloudUid,
          settingsRef.current.notifications
        );
        if (!active) return;

        setSettings((prev) => ({
          ...prev,
          notifications: boot.notificationPrefs,
        }));

        const stateRef = doc(db, 'users', cloudUid, 'workspace', 'state');
        unsubState = onSnapshot(
          stateRef,
          (snap) => {
            if (!active || !snap.exists()) return;
            const data = snap.data();
            if (data?.notificationPrefs) {
              setSettings((prev) => ({
                ...prev,
                notifications: sanitizeNotificationPrefs(
                  data.notificationPrefs as Partial<NotificationPreferences>
                ),
              }));
            }
          },
          (err) => {
            handleFirestoreError(
              err,
              OperationType.GET,
              `users/${cloudUid}/workspace/state`
            );
          }
        );

        const contentsQuery = query(
          collection(db, 'users', cloudUid, 'contents'),
          where('ownerId', '==', cloudUid),
          limit(100)
        );
        unsubContents = onSnapshot(
          contentsQuery,
          (snapshot) => {
            if (!active) return;
            const cloudItems = snapshot.docs
              .map((d) => docToContentItem(d.data() as Record<string, unknown>))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            setContents(cloudItems);
            setCloudSynced(true);
            setCloudSyncing(false);
          },
          (err) => {
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${cloudUid}/contents`
            );
          }
        );

        const notifsQuery = query(
          collection(db, 'users', cloudUid, 'notifications'),
          where('ownerId', '==', cloudUid),
          limit(25)
        );
        unsubNotifs = onSnapshot(
          notifsQuery,
          (snapshot) => {
            if (!active) return;
            const cloudNotifs = snapshot.docs
              .map((d) =>
                docToNotificationItem(d.data() as Record<string, unknown>)
              )
              .sort((a, b) => b.id.localeCompare(a.id));
            setNotifications(cloudNotifs);
          },
          (err) => {
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${cloudUid}/notifications`
            );
          }
        );
      } catch (err) {
        console.error('Failed to sync workspace from Firestore:', err);
        if (active) {
          setCloudSyncing(false);
        }
      }
    })();

    return () => {
      active = false;
      unsubContents?.();
      unsubNotifs?.();
      unsubState?.();
    };
  }, [cloudMode, cloudUid, user]);

  // Persist guest contents to localStorage only when signed out
  useEffect(() => {
    if (!authReady || user || cloudUid) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CONTENTS, JSON.stringify(contents));
    } catch {
      // ignore storage quota errors
    }
  }, [contents, cloudUid, user, authReady]);

  // Apply theme & language to document root; save guest settings when signed out
  useEffect(() => {
    if (authReady && !user && !cloudUid) {
      try {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      } catch {
        // ignore
      }
    }
    const root = document.documentElement;
    root.lang = settings.language;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings, cloudUid, user, authReady]);

  // Persist guest notifications to localStorage only when signed out
  useEffect(() => {
    if (!authReady || user || cloudUid) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch {
      // ignore
    }
  }, [notifications, cloudUid, user, authReady]);

  const persistWorkspaceSnapshot = (
    nextContents: ContentItem[],
    nextNotifications: NotificationItem[],
    nextPrefs: NotificationPreferences
  ) => {
    if (!cloudUid || cloudMode !== 'workspace') return;
    void saveWorkspaceData({
      contents: nextContents,
      notifications: nextNotifications,
      notificationPrefs: nextPrefs,
    }).catch((err) => {
      console.error('Failed to persist workspace to server:', err);
    });
  };

  const openCreateModal = (prefill?: Partial<ContentItem>) => {
    setModalState({
      isOpen: true,
      mode: 'create',
      editingItem: null,
      prefill,
    });
  };

  const openEditModal = (item: ContentItem) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      editingItem: item,
      prefill: undefined,
    });
  };

  const closeModal = () => {
    setModalState({
      isOpen: false,
      mode: 'create',
      editingItem: null,
      prefill: undefined,
    });
  };

  const addContent: PostwiseContextValue['addContent'] = (input) => {
    const newId = `pw-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const newItem: ContentItem = {
      ...input,
      id: newId,
      plannerStage: input.plannerStage ?? mapStatusToStage(input.status),
      metrics:
        input.metrics ??
        (input.status === 'Published'
          ? {
              reach: 11200,
              impressions: 14900,
              likes: 580,
              comments: 46,
              shares: 72,
              saves: 154,
              engagementRate: 5.8,
            }
          : {
              reach: 0,
              impressions: 0,
              likes: 0,
              comments: 0,
              shares: 0,
              saves: 0,
              engagementRate: 0,
            }),
      createdAt: new Date().toISOString(),
    };

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title:
        newItem.status === 'Scheduled'
          ? 'Konten Dijadwalkan'
          : 'Konten Baru Ditambahkan',
      message: `"${newItem.title}" (${newItem.platform}) tersimpan untuk ${newItem.date} pukul ${newItem.time}.`,
      timeLabel: 'Baru saja',
      read: false,
      link: '/dashboard',
    };

    const nextContents = [newItem, ...contentsRef.current];
    const nextNotifs = [newNotif, ...notificationsRef.current.slice(0, 9)];
    contentsRef.current = nextContents;
    notificationsRef.current = nextNotifs;
    setContents(nextContents);
    setNotifications(nextNotifs);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        nextNotifs,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase') {
      const createPromise = saveNewContentToCloud(
        cloudUid,
        newItem,
        newNotif
      )
        .catch((err) => {
          console.error('Failed to save content to Firestore:', err);
        })
        .finally(() => {
          delete pendingCreatesRef.current[newId];
        });
      pendingCreatesRef.current[newId] = createPromise;
    }

    return newItem;
  };

  const updateContent = (id: string, patch: Partial<ContentItem>) => {
    let updatedItem: ContentItem | null = null;
    const nextContents = contentsRef.current.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = patch.status ?? item.status;
      const nextStage =
        patch.plannerStage ??
        (patch.status ? mapStatusToStage(nextStatus) : item.plannerStage);
      const nextMetrics =
        nextStatus === 'Published' && item.metrics.reach === 0
          ? {
              reach: 10500,
              impressions: 13800,
              likes: 540,
              comments: 42,
              shares: 65,
              saves: 138,
              engagementRate: 5.8,
            }
          : patch.metrics ?? item.metrics;
      updatedItem = {
        ...item,
        ...patch,
        status: nextStatus,
        plannerStage: nextStage,
        metrics: nextMetrics,
      };
      return updatedItem;
    });

    contentsRef.current = nextContents;
    setContents(nextContents);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        notificationsRef.current,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase' && updatedItem) {
      const finalTarget: ContentItem = updatedItem;
      const pending = pendingCreatesRef.current[id] ?? Promise.resolve();
      void pending
        .then(() => updateContentInCloud(cloudUid, id, finalTarget))
        .catch((err) => {
          console.error('Failed to update content in Firestore:', err);
        });
    }
  };

  const deleteContent = (id: string) => {
    const nextContents = contentsRef.current.filter((item) => item.id !== id);
    contentsRef.current = nextContents;
    setContents(nextContents);
    void deleteContentVideo(id);
    if (cloudUid) {
      void deleteDriveFileByContent(id);
    }

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        notificationsRef.current,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase') {
      const pending = pendingCreatesRef.current[id] ?? Promise.resolve();
      void pending
        .then(() => deleteContentInCloud(cloudUid, id))
        .catch((err) => {
          console.error('Failed to delete content in Firestore:', err);
        });
    }
  };

  const attachContentVideo = (id: string, videoMeta: UploadedVideoMeta) => {
    const nextContents = contentsRef.current.map((item) =>
      item.id === id ? { ...item, uploadedVideo: videoMeta } : item
    );
    contentsRef.current = nextContents;
    setContents(nextContents);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        notificationsRef.current,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase') {
      const pending = pendingCreatesRef.current[id] ?? Promise.resolve();
      void pending
        .then(() => updateContentVideoInCloud(cloudUid, id, videoMeta))
        .catch((err) => {
          console.error('Failed to attach video meta in Firestore:', err);
        });
    }
  };

  const removeContentVideo = (id: string) => {
    const nextContents = contentsRef.current.map((item) => {
      if (item.id !== id) return item;
      const { uploadedVideo: _removed, ...rest } = item;
      return rest;
    });
    contentsRef.current = nextContents;
    setContents(nextContents);
    void deleteContentVideo(id);
    if (cloudUid) {
      void deleteDriveFileByContent(id);
    }

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        notificationsRef.current,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase') {
      const pending = pendingCreatesRef.current[id] ?? Promise.resolve();
      void pending
        .then(() => updateContentVideoInCloud(cloudUid, id, null))
        .catch((err) => {
          console.error('Failed to remove video meta in Firestore:', err);
        });
    }
  };

  const movePlannerStage = (id: string, stage: PlannerStage) => {
    let finalTarget: ContentItem | null = null;
    const nextContents = contentsRef.current.map((item) => {
      if (item.id !== id) return item;
      const nextStatus = mapStageToStatus(stage);
      const nextMetrics =
        nextStatus === 'Published' && item.metrics.reach === 0
          ? {
              reach: 10800,
              impressions: 14100,
              likes: 560,
              comments: 44,
              shares: 68,
              saves: 145,
              engagementRate: 5.8,
            }
          : item.metrics;
      finalTarget = {
        ...item,
        plannerStage: stage,
        status: nextStatus,
        metrics: nextMetrics,
      };
      return finalTarget;
    });

    contentsRef.current = nextContents;
    setContents(nextContents);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        nextContents,
        notificationsRef.current,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase' && finalTarget) {
      const payload: ContentItem = finalTarget;
      const pending = pendingCreatesRef.current[id] ?? Promise.resolve();
      void pending
        .then(() => updateContentInCloud(cloudUid, id, payload))
        .catch((err) => {
          console.error('Failed to move planner stage in Firestore:', err);
        });
    }
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    const nextPrefs = patch.notifications
      ? {
          ...settingsRef.current.notifications,
          ...patch.notifications,
        }
      : settingsRef.current.notifications;

    const nextSettings: UserSettings = {
      ...settingsRef.current,
      ...patch,
      notifications: nextPrefs,
    };
    settingsRef.current = nextSettings;
    setSettings(nextSettings);

    if (
      user &&
      (patch.name !== undefined ||
        patch.role !== undefined ||
        patch.timezone !== undefined ||
        patch.theme !== undefined ||
        patch.language !== undefined ||
        patch.avatarUrl !== undefined)
    ) {
      void syncProfilePatch({
        ...(patch.name !== undefined ? { displayName: patch.name } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.timezone !== undefined ? { timezone: patch.timezone } : {}),
        ...(patch.theme !== undefined ? { theme: patch.theme } : {}),
        ...(patch.language !== undefined ? { language: patch.language } : {}),
        ...(patch.avatarUrl !== undefined ? { photoURL: patch.avatarUrl } : {}),
      }).catch((err) => {
        console.error('Failed to sync settings patch:', err);
      });
    }

    if (cloudUid && patch.notifications) {
      if (cloudMode === 'workspace') {
        persistWorkspaceSnapshot(
          contentsRef.current,
          notificationsRef.current,
          nextPrefs
        );
      } else if (cloudMode === 'firebase') {
        void updateNotificationPrefsInCloud(cloudUid, nextPrefs).catch((err) => {
          console.error('Failed to sync notification preferences:', err);
        });
      }
    }
  };

  const markNotificationRead = (id: string) => {
    const nextNotifs = notificationsRef.current.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    notificationsRef.current = nextNotifs;
    setNotifications(nextNotifs);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot(
        contentsRef.current,
        nextNotifs,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase') {
      void markNotificationReadInCloud(cloudUid, id).catch((err) => {
        console.error('Failed to mark notification read in Firestore:', err);
      });
    }
  };

  const markAllNotificationsRead = () => {
    const unreadIds = notificationsRef.current
      .filter((n) => !n.read)
      .map((n) => n.id);
    const nextNotifs = notificationsRef.current.map((n) => ({
      ...n,
      read: true,
    }));
    notificationsRef.current = nextNotifs;
    setNotifications(nextNotifs);

    if (cloudUid && cloudMode === 'workspace' && unreadIds.length > 0) {
      persistWorkspaceSnapshot(
        contentsRef.current,
        nextNotifs,
        settingsRef.current.notifications
      );
    } else if (cloudUid && cloudMode === 'firebase' && unreadIds.length > 0) {
      void markAllNotificationsReadInCloud(cloudUid, unreadIds).catch((err) => {
        console.error('Failed to mark all notifications read:', err);
      });
    }
  };

  const clearWorkspace = () => {
    const oldItems = contentsRef.current;
    for (const item of oldItems) {
      void deleteContentVideo(item.id);
      if (cloudUid) {
        void deleteDriveFileByContent(item.id);
      }
    }
    contentsRef.current = [];
    notificationsRef.current = [];
    setContents([]);
    setNotifications([]);

    if (cloudUid && cloudMode === 'workspace') {
      persistWorkspaceSnapshot([], [], settingsRef.current.notifications);
    } else if (cloudUid && cloudMode === 'firebase') {
      void resetWorkspaceInCloud(
        cloudUid,
        [],
        [],
        settingsRef.current.notifications
      ).catch((err) => {
        console.error('Failed to clear workspace in Firestore:', err);
      });
    }
  };

  const resetDemoData = () => {
    contentsRef.current = SEED_CONTENTS;
    notificationsRef.current = INITIAL_NOTIFICATIONS;
    setContents(SEED_CONTENTS);
    setSettings((prev) => ({
      ...DEFAULT_SETTINGS,
      name: cloudUid ? prev.name : DEFAULT_SETTINGS.name,
      avatarUrl: cloudUid ? prev.avatarUrl : DEFAULT_SETTINGS.avatarUrl,
    }));
    setNotifications(INITIAL_NOTIFICATIONS);

    if (cloudUid) {
      void syncProfilePatch({
        role: DEFAULT_SETTINGS.role,
        timezone: DEFAULT_SETTINGS.timezone,
        theme: DEFAULT_SETTINGS.theme,
        language: DEFAULT_SETTINGS.language,
      }).catch((err) => {
        console.error('Failed to reset profile preferences:', err);
      });

      if (cloudMode === 'workspace') {
        persistWorkspaceSnapshot(
          SEED_CONTENTS,
          INITIAL_NOTIFICATIONS,
          DEFAULT_SETTINGS.notifications
        );
      } else if (cloudMode === 'firebase') {
        void resetWorkspaceInCloud(
          cloudUid,
          SEED_CONTENTS,
          INITIAL_NOTIFICATIONS,
          DEFAULT_SETTINGS.notifications
        ).catch((err) => {
          console.error('Failed to reset workspace in Firestore:', err);
        });
      }
    }
  };

  const kpis = useMemo(() => {
    const totalPublished = contents.filter((c) => c.status === 'Published').length;
    const totalScheduled = contents.filter((c) => c.status === 'Scheduled').length;
    const totalDrafts = contents.filter((c) => c.status === 'Draft').length;
    const totalNeedsRevision = contents.filter(
      (c) => c.status === 'Needs Revision'
    ).length;

    return {
      totalPublished,
      totalScheduled,
      totalDrafts,
      totalNeedsRevision,
    };
  }, [contents]);

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);

  return (
    <PostwiseContext.Provider
      value={{
        contents,
        settings,
        t,
        notifications,
        cloudSynced,
        cloudSyncing,
        searchQuery,
        setSearchQuery,
        modalState,
        openCreateModal,
        openEditModal,
        closeModal,
        addContent,
        updateContent,
        deleteContent,
        attachContentVideo,
        removeContentVideo,
        movePlannerStage,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
        clearWorkspace,
        resetDemoData,
        kpis,
      }}
    >
      {children}
    </PostwiseContext.Provider>
  );
}

export function usePostwise() {
  const ctx = useContext(PostwiseContext);
  if (!ctx) {
    throw new Error('usePostwise must be used inside PostwiseProvider');
  }
  return ctx;
}
