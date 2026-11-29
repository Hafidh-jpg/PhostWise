import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ContentItem,
  NotificationItem,
  PlannerStage,
  UserSettings,
} from '../types';
import {
  DEFAULT_SETTINGS,
  INITIAL_NOTIFICATIONS,
  SEED_CONTENTS,
} from '../data/seedData';
import { mapStageToStatus, mapStatusToStage } from '../utils/formatters';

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
  notifications: NotificationItem[];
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
  movePlannerStage: (id: string, stage: PlannerStage) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
  kpis: {
    totalPublished: number;
    avgEngagement: number;
    totalReach: number;
    followerGrowth: number;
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

export function PostwiseProvider({ children }: { children: React.ReactNode }) {
  const [contents, setContents] = useState<ContentItem[]>(() =>
    loadStorage<ContentItem[]>(STORAGE_KEYS.CONTENTS, SEED_CONTENTS)
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadStorage<UserSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadStorage<NotificationItem[]>(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    )
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [modalState, setModalState] = useState<ContentModalState>({
    isOpen: false,
    mode: 'create',
    editingItem: null,
    prefill: undefined,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTENTS, JSON.stringify(contents));
    } catch {
      // ignore storage quota errors
    }
  }, [contents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch {
      // ignore
    }
  }, [notifications]);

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
    const newItem: ContentItem = {
      ...input,
      id: `pw-${Date.now().toString(36)}`,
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

    setContents((prev) => [newItem, ...prev]);

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title:
          newItem.status === 'Scheduled'
            ? 'Konten Dijadwalkan'
            : 'Konten Baru Ditambahkan',
        message: `"${newItem.title}" (${newItem.platform}) tersimpan untuk ${newItem.date} pukul ${newItem.time}.`,
        timeLabel: 'Baru saja',
        read: false,
        link: '/calendar',
      },
      ...prev.slice(0, 9),
    ]);

    return newItem;
  };

  const updateContent = (id: string, patch: Partial<ContentItem>) => {
    setContents((prev) =>
      prev.map((item) => {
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
        return {
          ...item,
          ...patch,
          status: nextStatus,
          plannerStage: nextStage,
          metrics: nextMetrics,
        };
      })
    );
  };

  const deleteContent = (id: string) => {
    setContents((prev) => prev.filter((item) => item.id !== id));
  };

  const movePlannerStage = (id: string, stage: PlannerStage) => {
    setContents((prev) =>
      prev.map((item) => {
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
        return {
          ...item,
          plannerStage: stage,
          status: nextStatus,
          metrics: nextMetrics,
        };
      })
    );
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      notifications: patch.notifications
        ? { ...prev.notifications, ...patch.notifications }
        : prev.notifications,
    }));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const resetDemoData = () => {
    setContents(SEED_CONTENTS);
    setSettings(DEFAULT_SETTINGS);
    setNotifications(INITIAL_NOTIFICATIONS);
  };

  const kpis = useMemo(() => {
    const published = contents.filter((c) => c.status === 'Published');
    const totalPublished = published.length;
    const totalReach = published.reduce((acc, c) => acc + c.metrics.reach, 0);
    const avgEngagement =
      totalPublished > 0
        ? Number(
            (
              published.reduce((acc, c) => acc + c.metrics.engagementRate, 0) /
              totalPublished
            ).toFixed(1)
          )
        : 0;
    const extraPublished = Math.max(0, totalPublished - 24);
    const followerGrowth = 3400 + extraPublished * 140;

    return {
      totalPublished,
      avgEngagement,
      totalReach,
      followerGrowth,
    };
  }, [contents]);

  return (
    <PostwiseContext.Provider
      value={{
        contents,
        settings,
        notifications,
        searchQuery,
        setSearchQuery,
        modalState,
        openCreateModal,
        openEditModal,
        closeModal,
        addContent,
        updateContent,
        deleteContent,
        movePlannerStage,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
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
