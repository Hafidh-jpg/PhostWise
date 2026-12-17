import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Clock3,
  Cloud,
  Download,
  ExternalLink,
  Eye,
  Film,
  HardDrive,
  LayoutGrid,
  Link2,
  List,
  LogIn,
  Pencil,
  Search,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import type {
  ContentCategory,
  ContentFormat,
  ContentItem,
  DriveFileRecord,
  Platform,
  UploadedVideoMeta,
} from '../types';
import {
  formatDisplayDate,
  getTimezoneSuffix,
  PLATFORM_META,
  STATUS_STYLES,
} from '../utils/formatters';
import {
  deriveTitleFromVideoFile,
  formatVideoBytes,
  getAllContentVideos,
  getContentVideoBlob,
  isValidVideoFile,
  saveContentVideo,
} from '../utils/videoStorage';
import {
  CloudClientError,
  fetchDriveFiles,
  parseGoogleDrivePreviewUrl,
  saveDriveVideoLink,
  uploadDriveVideoChunked,
} from '../utils/cloudClient';
import {
  ScrollItem,
  ScrollSection,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import {
  PlatformCoverflowShowcase,
  type ShowcasePlatformChoice,
} from '../components/PlatformCoverflowShowcase';

const PLATFORMS: Array<Platform | 'All'> = [
  'All',
  'Instagram',
  'TikTok',
  'LinkedIn',
  'Facebook',
];

const UPLOAD_PLATFORMS: Platform[] = [
  'Instagram',
  'TikTok',
  'LinkedIn',
  'Facebook',
];

const UPLOAD_FORMATS: ContentFormat[] = ['Video', 'Reels', 'Story'];

const UPLOAD_CATEGORIES: ContentCategory[] = [
  'Public Relations',
  'Digital Marketing',
  'Edukasi',
  'Komunikasi Organisasi',
];

const FORMATS: Array<ContentFormat | 'All'> = [
  'All',
  'Reels',
  'Video',
  'Carousel',
  'Image',
  'Story',
];

const VIDEO_ACCEPT = 'video/*,.mp4,.mov,.webm,.m4v,.mkv,.avi,.3gp,.ogv';

type PendingUploadMode = 'new' | 'existing';
type UploadSourceTab = 'file' | 'link';
type GalleryLayout = 'grid' | 'list';

interface PendingUploadState {
  file: File;
  previewUrl: string;
}

export function ContentGalleryPage() {
  const {
    contents,
    settings,
    t,
    addContent,
    updateContent,
    openEditModal,
    attachContentVideo,
    removeContentVideo,
  } = usePostwise();
  const { user, openAuthModal } = useAuth();

  const [viewMode, setViewMode] = useState<'showcase' | 'upload'>('showcase');
  const [galleryLayout, setGalleryLayout] = useState<GalleryLayout>('grid');
  const [selectedChannel, setSelectedChannel] =
    useState<ShowcasePlatformChoice>('All');

  const [query, setQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'All'>('All');
  const [formatFilter, setFormatFilter] = useState<ContentFormat | 'All'>(
    'All'
  );
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [driveFiles, setDriveFiles] = useState<Record<string, DriveFileRecord>>(
    {}
  );
  const [driveTotalBytes, setDriveTotalBytes] = useState(0);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewItem, setPreviewItem] = useState<ContentItem | null>(null);

  const [isDropzoneActive, setIsDropzoneActive] = useState(false);
  const [draggingCardId, setDraggingCardId] = useState<string | null>(null);

  // Direct device upload & Cloud Link modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadSourceTab, setUploadSourceTab] =
    useState<UploadSourceTab>('file');
  const [pendingUpload, setPendingUpload] = useState<PendingUploadState | null>(
    null
  );
  const [linkUrl, setLinkUrl] = useState('');
  const [linkFileName, setLinkFileName] = useState('');
  const [uploadMode, setUploadMode] = useState<PendingUploadMode>('new');
  const [targetPostId, setTargetPostId] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState<Platform>('Instagram');
  const [newFormat, setNewFormat] = useState<ContentFormat>('Reels');
  const [newCategory, setNewCategory] =
    useState<ContentCategory>('Public Relations');
  const [newCaption, setNewCaption] = useState('');
  const [savingPending, setSavingPending] = useState(false);

  const globalFileInputRef = useRef<HTMLInputElement | null>(null);
  const modalFileInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const videoUrlsRef = useRef<Record<string, string>>({});
  const syncedMetaRef = useRef<Record<string, string>>({});
  const pendingPreviewRef = useRef<string | null>(null);

  const refreshDriveFiles = useCallback(async () => {
    if (!user) {
      setDriveFiles({});
      setDriveTotalBytes(0);
      return;
    }
    try {
      const res = await fetchDriveFiles();
      const map: Record<string, DriveFileRecord> = {};
      for (const file of res.files) {
        map[file.contentId] = file;
      }
      setDriveFiles(map);
      setDriveTotalBytes(res.totalBytes);
    } catch {
      // Static-only host or offline; local IndexedDB fallback remains available
    }
  }, [user]);

  useEffect(() => {
    void refreshDriveFiles();
  }, [refreshDriveFiles]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const stored = await getAllContentVideos();
        if (!active) return;
        const nextUrls: Record<string, string> = {};
        const nextSynced: Record<string, string> = {};
        for (const [contentId, rec] of Object.entries(stored)) {
          nextUrls[contentId] = URL.createObjectURL(rec.blob);
          nextSynced[contentId] = rec.meta.updatedAt;
        }
        videoUrlsRef.current = nextUrls;
        syncedMetaRef.current = nextSynced;
        setVideoUrls(nextUrls);
      } catch {
        // IndexedDB unavailable in restricted environment
      }
    })();

    return () => {
      active = false;
      for (const url of Object.values(videoUrlsRef.current)) {
        URL.revokeObjectURL(url);
      }
      if (pendingPreviewRef.current) {
        URL.revokeObjectURL(pendingPreviewRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    const toLoad = contents.filter(
      (c) =>
        c.uploadedVideo &&
        c.uploadedVideo.mimeType !== 'video/url' &&
        syncedMetaRef.current[c.id] !== c.uploadedVideo.updatedAt
    );
    const toRemove = Object.keys(videoUrlsRef.current).filter((id) => {
      const match = contents.find((c) => c.id === id);
      return match && !match.uploadedVideo;
    });

    if (toRemove.length > 0) {
      setVideoUrls((prev) => {
        const next = { ...prev };
        for (const id of toRemove) {
          if (next[id]) URL.revokeObjectURL(next[id]);
          delete next[id];
          delete syncedMetaRef.current[id];
        }
        videoUrlsRef.current = next;
        return next;
      });
    }

    if (toLoad.length === 0) return;

    void (async () => {
      for (const item of toLoad) {
        try {
          const rec = await getContentVideoBlob(item.id);
          if (!active || !rec?.blob) continue;
          const url = URL.createObjectURL(rec.blob);
          syncedMetaRef.current[item.id] = rec.meta.updatedAt;
          setVideoUrls((prev) => {
            if (prev[item.id]) URL.revokeObjectURL(prev[item.id]);
            const next = { ...prev, [item.id]: url };
            videoUrlsRef.current = next;
            return next;
          });
        } catch {
          // ignore
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [contents]);

  const closeDeviceUploadModal = useCallback(() => {
    if (pendingPreviewRef.current) {
      URL.revokeObjectURL(pendingPreviewRef.current);
      pendingPreviewRef.current = null;
    }
    setPendingUpload(null);
    setUploadModalOpen(false);
    setSavingPending(false);
    setUploadProgress(0);
    setLinkUrl('');
    setLinkFileName('');
  }, []);

  useEffect(() => {
    if (!previewItem && !uploadModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewItem) setPreviewItem(null);
        else if (uploadModalOpen) closeDeviceUploadModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem, uploadModalOpen, closeDeviceUploadModal]);

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const uploadedVideoContents = useMemo(() => {
    return contents
      .filter((item) =>
        Boolean(videoUrls[item.id] || driveFiles[item.id] || item.uploadedVideo)
      )
      .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }, [contents, driveFiles, videoUrls]);

  const platformCounts = useMemo<Record<ShowcasePlatformChoice, number>>(() => {
    const counts: Record<ShowcasePlatformChoice, number> = {
      All: uploadedVideoContents.length,
      Instagram: 0,
      TikTok: 0,
      LinkedIn: 0,
      Facebook: 0,
    };
    for (const item of uploadedVideoContents) {
      counts[item.platform] += 1;
    }
    return counts;
  }, [uploadedVideoContents]);

  const sortedAttachableContents = useMemo(() => {
    const scoped =
      platformFilter === 'All'
        ? contents
        : contents.filter((item) => item.platform === platformFilter);
    return [...scoped].sort((a, b) => {
      if (a.status === 'Published' && b.status !== 'Published') return -1;
      if (a.status !== 'Published' && b.status === 'Published') return 1;
      return `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`);
    });
  }, [contents, platformFilter]);

  const filteredContents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return uploadedVideoContents.filter((item) => {
      if (platformFilter !== 'All' && item.platform !== platformFilter) {
        return false;
      }
      if (formatFilter !== 'All' && item.format !== formatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.platform.toLowerCase().includes(q) ||
        (item.uploadedVideo?.fileName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [uploadedVideoContents, platformFilter, formatFilter, query]);

  const uploadedTotal = platformCounts[platformFilter];
  const withVideoTotal = platformCounts[platformFilter];
  const cloudFileCount = Object.keys(driveFiles).length;

  const showToast = (msg: string) => {
    setErrorMsg('');
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 3600);
  };

  const resolveMedia = (item: ContentItem) => {
    const localUrl = videoUrls[item.id] || '';
    const driveRec = driveFiles[item.id];
    const linkInfo =
      driveRec?.sourceType === 'link'
        ? parseGoogleDrivePreviewUrl(driveRec.externalUrl || driveRec.streamUrl)
        : null;
    const playableVideoSrc =
      localUrl ||
      (driveRec?.sourceType === 'upload' ? driveRec.streamUrl : '') ||
      (linkInfo?.directVideoUrl ?? '');
    const downloadHref =
      driveRec?.sourceType === 'upload'
        ? driveRec.downloadUrl
        : localUrl || '';
    const fileLabel =
      driveRec?.fileName || item.uploadedVideo?.fileName || item.title;
    const fileSize = driveRec?.size ?? item.uploadedVideo?.size ?? 0;

    return {
      localUrl,
      driveRec,
      linkInfo,
      playableVideoSrc,
      downloadHref,
      fileLabel,
      fileSize,
    };
  };

  const persistAndAttachFile = async (
    targetId: string,
    file: File
  ): Promise<UploadedVideoMeta> => {
    let meta: UploadedVideoMeta;
    try {
      meta = await saveContentVideo(targetId, file);
    } catch {
      meta = {
        fileName: file.name,
        mimeType: file.type || 'video/mp4',
        size: file.size,
        updatedAt: new Date().toISOString(),
      };
    }

    const nextUrl = URL.createObjectURL(file);
    syncedMetaRef.current[targetId] = meta.updatedAt;
    setVideoUrls((prev) => {
      if (prev[targetId]) {
        URL.revokeObjectURL(prev[targetId]);
      }
      const updated = { ...prev, [targetId]: nextUrl };
      videoUrlsRef.current = updated;
      return updated;
    });

    if (user) {
      setUploadProgress(5);
      try {
        const driveRecord = await uploadDriveVideoChunked(
          targetId,
          file,
          (pct) => setUploadProgress(pct)
        );
        setDriveFiles((prev) => ({ ...prev, [targetId]: driveRecord }));
        await refreshDriveFiles();
      } catch (err) {
        if (
          err instanceof CloudClientError &&
          err.code === 'CLOUD_SERVER_UNAVAILABLE'
        ) {
          // Graceful local fallback on static host
        } else {
          console.error('Cloud Drive upload warning:', err);
        }
      } finally {
        setUploadProgress(0);
      }
    }

    attachContentVideo(targetId, meta);
    return meta;
  };

  const attachFileToExistingItem = async (item: ContentItem, file: File) => {
    if (!isValidVideoFile(file)) {
      setErrorMsg(t.gallery.invalidFileError);
      return;
    }

    setUploadingId(item.id);
    setErrorMsg('');

    try {
      const meta = await persistAndAttachFile(item.id, file);
      if (previewItem?.id === item.id) {
        setPreviewItem({ ...item, uploadedVideo: meta });
      }
      showToast(fmt(t.gallery.uploadSuccess, { title: item.title }));
    } catch {
      setErrorMsg(t.gallery.uploadError);
    } finally {
      setUploadingId(null);
    }
  };

  const handleVideoSelected = async (
    item: ContentItem,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await attachFileToExistingItem(item, file);
  };

  const prepareTargetPostSelection = () => {
    const hasMatch = sortedAttachableContents.some((c) => c.id === targetPostId);
    if (sortedAttachableContents.length === 0) {
      setTargetPostId('');
      setUploadMode('new');
    } else if (!hasMatch) {
      setTargetPostId(sortedAttachableContents[0].id);
    }
  };

  const openDeviceUploadModalWithFile = (file: File) => {
    if (!isValidVideoFile(file)) {
      setErrorMsg(t.gallery.invalidFileError);
      return;
    }
    setErrorMsg('');
    if (pendingPreviewRef.current) {
      URL.revokeObjectURL(pendingPreviewRef.current);
    }
    const previewUrl = URL.createObjectURL(file);
    pendingPreviewRef.current = previewUrl;
    setPendingUpload({ file, previewUrl });
    setUploadSourceTab('file');
    setUploadModalOpen(true);
    setNewTitle(deriveTitleFromVideoFile(file.name));
    setNewCaption('');
    prepareTargetPostSelection();
  };

  const openCloudLinkModal = () => {
    setErrorMsg('');
    setUploadSourceTab('link');
    setUploadModalOpen(true);
    setLinkUrl('');
    setLinkFileName('');
    setNewTitle('');
    setNewCaption('');
    prepareTargetPostSelection();
  };

  const handleGlobalFilePicked = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    openDeviceUploadModalWithFile(file);
  };

  const parsedModalLink = useMemo(
    () => (linkUrl.trim() ? parseGoogleDrivePreviewUrl(linkUrl) : null),
    [linkUrl]
  );

  const handleConfirmPendingUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (uploadSourceTab === 'file') {
      if (!pendingUpload) return;

      setSavingPending(true);
      setErrorMsg('');

      try {
        if (uploadMode === 'new') {
          const cleanTitle =
            newTitle.trim() || deriveTitleFromVideoFile(pendingUpload.file.name);
          const now = new Date();
          const todayIso = now.toISOString().slice(0, 10);
          const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
            now.getMinutes()
          ).padStart(2, '0')}`;

          const created = addContent({
            title: cleanTitle,
            description: pendingUpload.file.name,
            caption: newCaption.trim() || cleanTitle,
            date: todayIso,
            time: timeStr,
            platform: newPlatform,
            category: newCategory,
            format: newFormat,
            status: 'Published',
            targetAudience: 'General Audience',
          });

          await persistAndAttachFile(created.id, pendingUpload.file);
          closeDeviceUploadModal();
          showToast(fmt(t.gallery.uploadSuccess, { title: created.title }));
        } else {
          const target =
            sortedAttachableContents.find((c) => c.id === targetPostId) ||
            sortedAttachableContents[0];
          if (!target) {
            setSavingPending(false);
            return;
          }
          if (target.status !== 'Published') {
            updateContent(target.id, { status: 'Published' });
          }
          await persistAndAttachFile(target.id, pendingUpload.file);
          closeDeviceUploadModal();
          showToast(fmt(t.gallery.uploadSuccess, { title: target.title }));
        }
      } catch {
        setErrorMsg(t.gallery.uploadError);
        setSavingPending(false);
      }
      return;
    }

    // Cloud Link Tab
    if (!parsedModalLink?.isValid) {
      setErrorMsg(t.gallery.driveInvalidUrlError);
      return;
    }
    if (!user) {
      openAuthModal();
      return;
    }

    setSavingPending(true);
    setErrorMsg('');

    try {
      const displayFileName =
        linkFileName.trim() ||
        newTitle.trim() ||
        (parsedModalLink.isGoogleDrive ? 'Google Drive Video' : 'Cloud Video');

      let targetId: string;
      let targetTitle: string;

      if (uploadMode === 'new') {
        const cleanTitle = newTitle.trim() || displayFileName;
        const now = new Date();
        const todayIso = now.toISOString().slice(0, 10);
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`;

        const created = addContent({
          title: cleanTitle,
          description: parsedModalLink.openUrl,
          caption: newCaption.trim() || cleanTitle,
          date: todayIso,
          time: timeStr,
          platform: newPlatform,
          category: newCategory,
          format: newFormat,
          status: 'Published',
          targetAudience: 'General Audience',
        });
        targetId = created.id;
        targetTitle = created.title;
      } else {
        const target =
          sortedAttachableContents.find((c) => c.id === targetPostId) ||
          sortedAttachableContents[0];
        if (!target) {
          setSavingPending(false);
          return;
        }
        if (target.status !== 'Published') {
          updateContent(target.id, { status: 'Published' });
        }
        targetId = target.id;
        targetTitle = target.title;
      }

      const driveRec = await saveDriveVideoLink(
        targetId,
        parsedModalLink.openUrl,
        displayFileName
      );
      setDriveFiles((prev) => ({ ...prev, [targetId]: driveRec }));
      await refreshDriveFiles();

      const meta: UploadedVideoMeta = {
        fileName: displayFileName,
        mimeType: 'video/url',
        size: 0,
        updatedAt: new Date().toISOString(),
      };
      attachContentVideo(targetId, meta);
      closeDeviceUploadModal();
      showToast(fmt(t.gallery.uploadSuccess, { title: targetTitle }));
    } catch (err) {
      setErrorMsg(
        err instanceof CloudClientError && err.code === 'CLOUD_SERVER_UNAVAILABLE'
          ? t.auth.cloudServerUnavailable
          : t.gallery.uploadError
      );
      setSavingPending(false);
    }
  };

  const handleRemoveVideo = (item: ContentItem) => {
    setVideoUrls((prev) => {
      if (prev[item.id]) {
        URL.revokeObjectURL(prev[item.id]);
      }
      const { [item.id]: _removed, ...rest } = prev;
      videoUrlsRef.current = rest;
      return rest;
    });
    setDriveFiles((prev) => {
      const { [item.id]: _removed, ...rest } = prev;
      return rest;
    });
    removeContentVideo(item.id);
    if (previewItem?.id === item.id) {
      const { uploadedVideo: _removed, ...rest } = item;
      setPreviewItem(rest);
    }
    showToast(fmt(t.gallery.removeSuccess, { title: item.title }));
    window.setTimeout(() => {
      void refreshDriveFiles();
    }, 350);
  };

  const triggerUploadPicker = (contentId: string) => {
    fileInputRefs.current[contentId]?.click();
  };

  const triggerGlobalDevicePicker = () => {
    globalFileInputRef.current?.click();
  };

  const applyPlatformSelection = (choice: ShowcasePlatformChoice) => {
    setSelectedChannel(choice);
    setTargetPostId('');
    if (choice !== 'All') {
      setPlatformFilter(choice);
      setNewPlatform(choice);
      setNewFormat(
        choice === 'TikTok' || choice === 'Instagram' ? 'Reels' : 'Video'
      );
    } else {
      setPlatformFilter('All');
      setNewPlatform('Instagram');
      setNewFormat('Video');
    }
  };

  const handleSelectPlatformToUpload = (choice: ShowcasePlatformChoice) => {
    applyPlatformSelection(choice);
    setViewMode('upload');
  };

  const glassCard =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-[#D69E2E]/60 dark:hover:border-[#D69E2E]/50 hover:shadow-[0_18px_42px_-8px_rgba(44,82,130,0.2)] dark:hover:shadow-[0_20px_48px_-8px_rgba(44,82,130,0.3)]';
  const selectClass =
    'h-9 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 px-3 text-xs font-medium text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35';
  const inputClass =
    'w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 px-3.5 py-2.5 text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35';

  return (
    <div className="space-y-5">
      {/* Hidden Global Device Video Input */}
      <input
        ref={globalFileInputRef}
        type="file"
        accept={VIDEO_ACCEPT}
        className="hidden"
        onChange={handleGlobalFilePicked}
        aria-label={t.gallery.uploadFromDeviceBtn}
      />

      <AnimatePresence mode="wait">
        {viewMode === 'showcase' ? (
          <PlatformCoverflowShowcase
            key="gallery-coverflow-showcase"
            platformCounts={platformCounts}
            title={t.gallery.showcaseTitle}
            openGalleryLabel={t.gallery.openUploadViewBtn}
            clickIconHint={t.gallery.clickIconHint}
            uploadHereLabel={t.gallery.uploadHereLabel}
            platformSubtitles={t.gallery.platformSubtitles}
            onSelectPlatformToUpload={handleSelectPlatformToUpload}
            onOpenGalleryView={() => handleSelectPlatformToUpload('All')}
          />
        ) : (
          <motion.div
            key="gallery-upload-workspace"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-5"
          >
            {/* Header & Device Video Dropzone */}
            <ScrollSection>
              <section className={`${glassCard} p-5 sm:p-6 space-y-4`}>
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 mb-2.5">
                      <button
                        type="button"
                        onClick={() => setViewMode('showcase')}
                        className="min-h-[28px] py-1 inline-flex items-center gap-1.5 px-3 rounded-full bg-[#F0F4F8] dark:bg-white/[0.06] hover:bg-[#E2EAF2] dark:hover:bg-white/12 border border-[#2C5282]/22 dark:border-white/15 text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8] transition-colors max-w-full"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {t.gallery.backToShowcaseBtn}
                        </span>
                      </button>

                      <div className="min-h-[28px] py-1 inline-flex items-center gap-1.5 px-3 rounded-full bg-[#2C5282]/12 dark:bg-[#D69E2E]/18 border border-[#2C5282]/25 dark:border-[#D69E2E]/40 text-xs font-bold text-[#2C5282] dark:text-[#F6C453] max-w-full">
                        <Film className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {t.gallery.selectedChannelLabel}:{' '}
                          {selectedChannel === 'All'
                            ? t.gallery.allPlatforms
                            : selectedChannel}
                        </span>
                      </div>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-extrabold font-display tracking-tight text-[#1A202C] dark:text-[#F0F4F8]">
                      <ScrollWords
                        key={`gal-title-${settings.language}`}
                        text={t.gallery.title}
                      />
                    </h1>
                    <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]/85 mt-1 leading-relaxed">
                      {t.gallery.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">
                    <div className="min-h-[58px] min-w-0 px-3 sm:px-4 py-2 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.05] border border-[#2C5282]/15 dark:border-white/10 flex flex-col justify-center text-center">
                      <div className="text-[11px] font-semibold leading-snug text-[#475568] dark:text-[#CBD5E1]/80 break-words">
                        {t.gallery.totalUploaded}
                        {platformFilter !== 'All' ? ` · ${platformFilter}` : ''}
                      </div>
                      <div className="text-lg font-extrabold font-display tabular-nums leading-tight text-[#1A202C] dark:text-[#F0F4F8] mt-0.5">
                        {uploadedTotal}
                      </div>
                    </div>

                    <div className="min-h-[58px] min-w-0 px-3 sm:px-4 py-2 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.05] border border-[#D69E2E]/35 flex flex-col justify-center text-center">
                      <div className="text-[11px] font-semibold leading-snug text-[#975A16] dark:text-[#F6C453] break-words">
                        {t.gallery.withVideoCount}
                        {platformFilter !== 'All' ? ` · ${platformFilter}` : ''}
                      </div>
                      <div className="text-lg font-extrabold font-display tabular-nums leading-tight text-[#2C5282] dark:text-[#F6C453] mt-0.5">
                        {withVideoTotal}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={triggerGlobalDevicePicker}
                      className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[40px] py-2 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs sm:text-sm font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5 text-center shrink-0"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>{t.gallery.uploadFromDeviceBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Google-Drive-Style Cloud Storage & View Switcher Strip */}
                <div className="rounded-2xl border border-[#2C5282]/16 dark:border-white/12 bg-gradient-to-r from-[#F0F4F8]/95 via-[#E6EEF6]/85 to-[#F0F4F8]/95 dark:from-[#141A24]/90 dark:via-[#1E293B]/80 dark:to-[#141A24]/90 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-[#2C5282]/12 dark:bg-[#2C5282]/40 text-[#2C5282] dark:text-[#F6C453] flex items-center justify-center shrink-0">
                      <HardDrive className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                          {t.gallery.driveBannerTitle}
                        </span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/80 dark:bg-white/10 border border-[#2C5282]/15 dark:border-white/10 text-[11px] font-mono tabular-nums font-semibold text-[#2C5282] dark:text-[#F6C453]">
                          {fmt(t.gallery.driveUsedLabel, {
                            used: formatVideoBytes(driveTotalBytes),
                            count: cloudFileCount,
                          })}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5 break-words leading-snug">
                        {user
                          ? t.gallery.driveSyncedCrossDevice
                          : t.gallery.driveSignInSyncPrompt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!user && (
                      <button
                        type="button"
                        onClick={openAuthModal}
                        className="h-8 inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.gallery.driveSignInBtn}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={openCloudLinkModal}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-white/90 dark:bg-white/[0.06] hover:border-[#D69E2E] text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-colors whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                      <span>{t.gallery.driveAddLinkBtn}</span>
                    </button>

                    <div
                      className="inline-flex items-center p-0.5 rounded-xl bg-white/80 dark:bg-[#1A202C] border border-[#2C5282]/18 dark:border-white/15"
                      role="group"
                      aria-label="Gallery view toggle"
                    >
                      <button
                        type="button"
                        onClick={() => setGalleryLayout('grid')}
                        className={`h-7 inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                          galleryLayout === 'grid'
                            ? 'bg-[#2C5282] text-white'
                            : 'text-[#475569] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.gallery.driveViewGrid}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setGalleryLayout('list')}
                        className={`h-7 inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                          galleryLayout === 'list'
                            ? 'bg-[#2C5282] text-white'
                            : 'text-[#475569] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                        }`}
                      >
                        <List className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.gallery.driveViewList}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Interactive Device Drag & Drop Zone */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={triggerGlobalDevicePicker}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerGlobalDevicePicker();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDropzoneActive(true);
                  }}
                  onDragLeave={() => setIsDropzoneActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDropzoneActive(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) openDeviceUploadModalWithFile(file);
                  }}
                  className={`cursor-pointer rounded-2xl border-2 border-dashed p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 transition-all duration-200 ${
                    isDropzoneActive
                      ? 'border-[#D69E2E] bg-[#D69E2E]/14 scale-[1.005]'
                      : 'border-[#2C5282]/25 dark:border-white/20 bg-[#F0F4F8]/70 dark:bg-white/[0.03] hover:border-[#D69E2E]/75 hover:bg-[#E6EEF6]/70 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#2C5282] text-[#F6C453] flex items-center justify-center shrink-0 shadow-sm">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] break-words leading-snug">
                        {t.gallery.dropzoneTitle}
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5 break-words leading-relaxed">
                        {t.gallery.dropzoneHint}
                      </p>
                    </div>
                  </div>

                  <span className="min-h-[36px] py-1.5 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-white dark:bg-[#1A202C] border border-[#2C5282]/20 dark:border-white/15 text-xs font-bold text-[#2C5282] dark:text-[#F6C453] shadow-xs whitespace-nowrap shrink-0">
                    <Video className="w-3.5 h-3.5 shrink-0" />
                    {t.gallery.browseFileBtn}
                  </span>
                </div>

                {/* Upload Progress Bar when uploading to Cloud Drive inline */}
                {uploadingId && uploadProgress > 0 && (
                  <div className="rounded-xl bg-[#2C5282]/10 dark:bg-[#2C5282]/25 border border-[#2C5282]/20 px-3.5 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#2C5282] dark:text-[#F6C453]">
                      <span>
                        {fmt(t.gallery.driveUploadingPct, { pct: uploadProgress })}
                      </span>
                      <span className="font-mono tabular-nums">
                        {uploadProgress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2C5282] to-[#D69E2E] transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Search & Filters */}
                <div className="pt-3 border-t border-[#2C5282]/12 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative w-full sm:flex-1 sm:max-w-md min-w-0">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.gallery.searchPlaceholder}
                      aria-label={t.gallery.searchPlaceholder}
                      className="h-9 w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/70 dark:bg-[#141A24]/90 pl-9 pr-3 text-xs text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                    <select
                      value={platformFilter}
                      onChange={(e) =>
                        applyPlatformSelection(
                          e.target.value as ShowcasePlatformChoice
                        )
                      }
                      aria-label={t.gallery.allPlatforms}
                      className={`${selectClass} w-full sm:w-auto`}
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {p === 'All' ? t.gallery.allPlatforms : p}
                        </option>
                      ))}
                    </select>

                    <select
                      value={formatFilter}
                      onChange={(e) =>
                        setFormatFilter(e.target.value as ContentFormat | 'All')
                      }
                      aria-label={t.gallery.allFormats}
                      className={`${selectClass} w-full sm:w-auto`}
                    >
                      {FORMATS.map((f) => (
                        <option key={f} value={f}>
                          {f === 'All' ? t.gallery.allFormats : f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            </ScrollSection>

            {/* Feedback Banners */}
            {toastMsg && (
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-2xl bg-red-500/15 border border-red-400/40 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg('')}
                  className="p-1 rounded-lg hover:bg-red-500/15"
                  aria-label={t.nav.closeMenu}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Gallery Empty State vs Grid vs Drive List */}
            {filteredContents.length === 0 ? (
              <div className={`${glassCard} p-10 sm:p-12 text-center space-y-3`}>
                <div className="w-12 h-12 rounded-2xl bg-[#2C5282]/12 dark:bg-white/[0.08] text-[#2C5282] dark:text-[#F6C453] flex items-center justify-center mx-auto">
                  <Video className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                  {t.gallery.emptyTitle}
                </h2>
                <p className="text-xs sm:text-sm text-[#4A5568] dark:text-[#CBD5E1]/75 max-w-md mx-auto">
                  {t.gallery.emptySub}
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={triggerGlobalDevicePicker}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs sm:text-sm font-bold shadow-sm transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>{t.gallery.uploadFromDeviceBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCloudLinkModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs sm:text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <Link2 className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                    <span>{t.gallery.driveAddLinkBtn}</span>
                  </button>
                </div>
              </div>
            ) : galleryLayout === 'list' ? (
              <div className={`${glassCard} overflow-hidden`}>
                {/* Hidden file inputs so list rows can also trigger Replace */}
                {filteredContents.map((item) => (
                  <input
                    key={`list-input-${item.id}`}
                    ref={(el) => {
                      fileInputRefs.current[item.id] = el;
                    }}
                    type="file"
                    accept={VIDEO_ACCEPT}
                    className="hidden"
                    onChange={(e) => void handleVideoSelected(item, e)}
                    aria-label={`${t.gallery.uploadVideoBtn} ${item.title}`}
                  />
                ))}

                {/* Desktop & Tablet Drive Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#2C5282]/14 dark:border-white/10 text-[11px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]/75 bg-[#F0F4F8]/70 dark:bg-white/[0.03]">
                        <th className="py-3 px-4">{t.gallery.colFileName}</th>
                        <th className="py-3 px-3">{t.gallery.colChannel}</th>
                        <th className="py-3 px-3">{t.gallery.colSize}</th>
                        <th className="py-3 px-3">{t.gallery.colStatus}</th>
                        <th className="py-3 px-4 text-right">
                          {t.gallery.colActions}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2C5282]/10 dark:divide-white/10 text-xs">
                      {filteredContents.map((item) => {
                        const pMeta = PLATFORM_META[item.platform];
                        const { driveRec, linkInfo, downloadHref, fileLabel, fileSize } =
                          resolveMedia(item);
                        const isUploading = uploadingId === item.id;

                        return (
                          <tr
                            key={`row-${item.id}`}
                            className="hover:bg-[#F0F4F8]/60 dark:hover:bg-white/[0.03] transition-colors"
                          >
                            <td className="py-3 px-4 max-w-[260px] lg:max-w-[340px]">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-[#2C5282]/12 dark:bg-[#2C5282]/35 text-[#2C5282] dark:text-[#F6C453] flex items-center justify-center shrink-0">
                                  {driveRec?.sourceType === 'link' ? (
                                    <Link2 className="w-4 h-4" />
                                  ) : (
                                    <Film className="w-4 h-4" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-[#1A202C] dark:text-[#F0F4F8] truncate">
                                    {item.title}
                                  </div>
                                  <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 truncate">
                                    {fileLabel} ·{' '}
                                    {formatDisplayDate(
                                      item.date,
                                      settings.language
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-md font-bold ${pMeta.softBg} ${pMeta.text}`}
                              >
                                {item.platform}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80 whitespace-nowrap">
                              {driveRec?.sourceType === 'link'
                                ? 'Link'
                                : fileSize > 0
                                  ? formatVideoBytes(fileSize)
                                  : '—'}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              {driveRec?.sourceType === 'link' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                                  <Link2 className="w-3 h-3" />
                                  {t.gallery.driveLinkReadyBadge}
                                </span>
                              ) : driveRec ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                                  <Cloud className="w-3 h-3" />
                                  {t.gallery.driveCloudReadyBadge}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2C5282]/12 text-[#2C5282] dark:text-[#F6C453] text-[11px] font-bold">
                                  <Video className="w-3 h-3" />
                                  {t.gallery.videoAttachedBadge}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewItem(item)}
                                  className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-[11px] font-semibold whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>{t.gallery.previewBtn}</span>
                                </button>
                                {downloadHref && (
                                  <a
                                    href={downloadHref}
                                    download={fileLabel}
                                    title={t.gallery.driveDownloadBtn}
                                    aria-label={`${t.gallery.driveDownloadBtn} ${item.title}`}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {linkInfo?.openUrl && (
                                  <a
                                    href={linkInfo.openUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={t.gallery.driveOpenExternal}
                                    aria-label={t.gallery.driveOpenExternal}
                                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  disabled={isUploading}
                                  onClick={() => triggerUploadPicker(item.id)}
                                  title={t.gallery.replaceVideoBtn}
                                  aria-label={`${t.gallery.replaceVideoBtn} ${item.title}`}
                                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#475569] dark:text-[#CBD5E1] hover:text-[#2C5282] dark:hover:text-[#F6C453]"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  title={t.gallery.editBtn}
                                  aria-label={`${t.gallery.editBtn} ${item.title}`}
                                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#475569] dark:text-[#CBD5E1] hover:text-[#2C5282] dark:hover:text-[#F6C453]"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVideo(item)}
                                  title={t.gallery.removeVideoBtn}
                                  aria-label={`${t.gallery.removeVideoBtn} ${item.title}`}
                                  className="w-8 h-8 flex items-center justify-center rounded-lg border border-red-400/35 text-red-600 dark:text-red-300 hover:bg-red-500/10"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Drive List Cards */}
                <div className="md:hidden divide-y divide-[#2C5282]/12 dark:divide-white/10">
                  {filteredContents.map((item) => {
                    const pMeta = PLATFORM_META[item.platform];
                    const { driveRec, linkInfo, downloadHref, fileLabel, fileSize } =
                      resolveMedia(item);
                    return (
                      <div key={`mob-row-${item.id}`} className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8] break-words [overflow-wrap:anywhere]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 truncate mt-0.5">
                              {fileLabel}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${pMeta.softBg} ${pMeta.text}`}
                          >
                            {item.platform}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80">
                            {driveRec?.sourceType === 'link'
                              ? t.gallery.driveLinkReadyBadge
                              : fileSize > 0
                                ? formatVideoBytes(fileSize)
                                : t.gallery.videoAttachedBadge}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#2C5282] text-white text-[11px] font-semibold"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{t.gallery.previewBtn}</span>
                            </button>
                            {downloadHref && (
                              <a
                                href={downloadHref}
                                download={fileLabel}
                                aria-label={t.gallery.driveDownloadBtn}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453]"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {linkInfo?.openUrl && (
                              <a
                                href={linkInfo.openUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t.gallery.driveOpenExternal}
                                className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453]"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveVideo(item)}
                              aria-label={t.gallery.removeVideoBtn}
                              className="w-8 h-8 flex items-center justify-center rounded-lg border border-red-400/35 text-red-600 dark:text-red-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <ScrollStagger
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                stagger={0.05}
              >
                {filteredContents.map((item) => {
                  const pMeta = PLATFORM_META[item.platform];
                  const st = STATUS_STYLES[item.status];
                  const {
                    driveRec,
                    linkInfo,
                    playableVideoSrc,
                    downloadHref,
                    fileLabel,
                    fileSize,
                  } = resolveMedia(item);
                  const isUploading = uploadingId === item.id;
                  const isCardDragging = draggingCardId === item.id;

                  return (
                    <ScrollItem key={item.id} className="flex min-w-0">
                      <article
                        className={`${glassCard} w-full h-full min-w-0 overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-4`}
                      >
                        {/* Media / Video Preview Stage (Supports Drag & Drop, Cloud Stream, and Google Drive Embed) */}
                        <div className="space-y-3 min-w-0">
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setDraggingCardId(item.id);
                            }}
                            onDragLeave={() => setDraggingCardId(null)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setDraggingCardId(null);
                              const file = e.dataTransfer.files?.[0];
                              if (file) void attachFileToExistingItem(item, file);
                            }}
                            className={`relative ${
                              playableVideoSrc || linkInfo?.embedUrl
                                ? 'aspect-video'
                                : 'min-h-[196px] sm:min-h-[208px]'
                            } rounded-2xl overflow-hidden border transition-all flex ${
                              isCardDragging
                                ? 'border-[#D69E2E] ring-2 ring-[#D69E2E]/45 scale-[1.01]'
                                : 'border-[#2C5282]/16 dark:border-white/12'
                            } bg-[#E6EEF6]/80 dark:bg-[#141A24]`}
                          >
                            {linkInfo?.embedUrl ? (
                              <>
                                <iframe
                                  src={linkInfo.embedUrl}
                                  title={item.title}
                                  sandbox="allow-scripts allow-same-origin allow-presentation"
                                  allow="autoplay; fullscreen"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full border-0 bg-black"
                                />
                                <span className="pointer-events-none absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A202C]/85 text-[#F6C453] text-[11px] font-bold backdrop-blur-md truncate">
                                  <Link2 className="w-3 h-3 shrink-0" />
                                  <span className="truncate">
                                    {t.gallery.driveLinkReadyBadge}
                                  </span>
                                </span>
                              </>
                            ) : playableVideoSrc ? (
                              <>
                                <video
                                  src={playableVideoSrc}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover bg-black"
                                />
                                <span className="pointer-events-none absolute top-2.5 left-2.5 max-w-[calc(100%-1.25rem)] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A202C]/85 text-[#F6C453] text-[11px] font-bold backdrop-blur-md truncate">
                                  {driveRec ? (
                                    <Cloud className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <Video className="w-3 h-3 shrink-0" />
                                  )}
                                  <span className="truncate">
                                    {driveRec
                                      ? t.gallery.driveCloudReadyBadge
                                      : t.gallery.videoAttachedBadge}
                                  </span>
                                </span>
                              </>
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => triggerUploadPicker(item.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    triggerUploadPicker(item.id);
                                  }
                                }}
                                className="cursor-pointer w-full min-h-full p-3 sm:p-4 flex flex-col items-center justify-center text-center bg-gradient-to-br from-[#F0F4F8] via-[#E6EEF6] to-[#DCE7F3] dark:from-[#1A202C] dark:via-[#1E293B] dark:to-[#141A24] hover:brightness-[0.98] dark:hover:brightness-110 transition-all"
                              >
                                {item.uploadedVideo && (
                                  <span className="mb-1.5 max-w-full inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2C5282] text-[#F6C453] text-[10px] font-bold">
                                    <Video className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {t.gallery.videoSyncedBadge}
                                    </span>
                                  </span>
                                )}
                                <div className="w-9 h-9 rounded-2xl bg-white/90 dark:bg-white/[0.08] border border-[#2C5282]/20 dark:border-white/15 flex items-center justify-center text-[#2C5282] dark:text-[#F6C453] shadow-xs mb-1.5 shrink-0">
                                  <Film className="w-4 h-4" />
                                </div>
                                <p className="text-xs font-bold text-[#1A202C] dark:text-[#F0F4F8] break-words leading-snug max-w-full">
                                  {item.uploadedVideo
                                    ? t.gallery.videoSyncedTitle
                                    : t.gallery.noVideoTitle}
                                </p>
                                <p className="text-[11px] text-[#4A5568] dark:text-[#CBD5E1]/70 mt-0.5 max-w-[260px] line-clamp-2 break-words leading-snug">
                                  {item.uploadedVideo
                                    ? t.gallery.videoSyncedHint
                                    : t.gallery.cardDropHint}
                                </p>
                                <button
                                  type="button"
                                  disabled={isUploading}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    triggerUploadPicker(item.id);
                                  }}
                                  className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold shadow-xs transition-colors max-w-full"
                                >
                                  <Upload className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">
                                    {isUploading
                                      ? t.gallery.uploading
                                      : item.uploadedVideo
                                        ? t.gallery.replaceVideoBtn
                                        : t.gallery.uploadVideoBtn}
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Metadata Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span
                                className={`px-2 py-0.5 rounded-md font-bold ${pMeta.softBg} ${pMeta.text}`}
                              >
                                {item.platform}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#E6EEF6] dark:bg-white/[0.08] text-[#2C5282] dark:text-[#F0F4F8]/85 font-semibold">
                                {item.format}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md border font-semibold ${st.bg} ${st.border} ${st.text}`}
                              >
                                {item.status}
                              </span>
                            </div>

                            <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80 break-words">
                              {formatDisplayDate(item.date, settings.language)} ·{' '}
                              {item.time} {tzSuffix}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <h2 className="text-sm sm:text-base font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] line-clamp-2 break-words [overflow-wrap:anywhere] leading-snug">
                              {item.title}
                            </h2>
                            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-1.5 line-clamp-3 leading-relaxed break-words [overflow-wrap:anywhere]">
                              {item.caption || item.description}
                            </p>
                          </div>

                          {(item.uploadedVideo || driveRec) && (
                            <div className="min-w-0 px-3 py-2 rounded-xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10 flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-medium text-[#1A202C] dark:text-[#F0F4F8] min-w-0 flex-1 truncate">
                                {fileLabel}
                              </span>
                              <span className="font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]/80 shrink-0">
                                {driveRec?.sourceType === 'link'
                                  ? 'Link'
                                  : formatVideoBytes(fileSize)}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="pt-3 border-t border-[#2C5282]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 min-w-0">
                          <input
                            ref={(el) => {
                              fileInputRefs.current[item.id] = el;
                            }}
                            type="file"
                            accept={VIDEO_ACCEPT}
                            className="hidden"
                            onChange={(e) => void handleVideoSelected(item, e)}
                            aria-label={`${t.gallery.uploadVideoBtn} ${item.title}`}
                          />

                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              disabled={isUploading}
                              onClick={() => triggerUploadPicker(item.id)}
                              className="h-8 inline-flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                            >
                              <Upload className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isUploading
                                  ? t.gallery.uploading
                                  : playableVideoSrc ||
                                      driveRec ||
                                      item.uploadedVideo
                                    ? t.gallery.replaceVideoBtn
                                    : t.gallery.uploadVideoBtn}
                              </span>
                            </button>

                            {downloadHref && (
                              <a
                                href={downloadHref}
                                download={fileLabel}
                                title={t.gallery.driveDownloadBtn}
                                aria-label={`${t.gallery.driveDownloadBtn} ${item.title}`}
                                className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}

                            {linkInfo?.openUrl && (
                              <a
                                href={linkInfo.openUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={t.gallery.driveOpenExternal}
                                aria-label={t.gallery.driveOpenExternal}
                                className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#2C5282]/20 dark:border-white/15 text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}

                            {(playableVideoSrc ||
                              driveRec ||
                              item.uploadedVideo) && (
                              <button
                                type="button"
                                onClick={() => handleRemoveVideo(item)}
                                title={t.gallery.removeVideoBtn}
                                aria-label={`${t.gallery.removeVideoBtn} ${item.title}`}
                                className="w-8 h-8 flex items-center justify-center rounded-xl border border-red-400/35 text-red-600 dark:text-red-300 hover:bg-red-500/10 transition-colors shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-xl border border-[#2C5282]/20 dark:border-white/15 bg-[#F0F4F8] dark:bg-white/[0.05] hover:border-[#D69E2E] text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] transition-colors whitespace-nowrap shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                              <span>{t.gallery.previewBtn}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              title={t.gallery.editBtn}
                              aria-label={`${t.gallery.editBtn} ${item.title}`}
                              className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#2C5282]/20 dark:border-white/15 text-[#475569] dark:text-[#CBD5E1] hover:text-[#2C5282] dark:hover:text-[#F6C453] hover:border-[#2C5282]/45 transition-colors shrink-0"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    </ScrollItem>
                  );
                })}
              </ScrollStagger>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Direct Device Video / Cloud Link Upload Modal & Full Preview Modal rendered via Portal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {uploadModalOpen && (
                <div
                  onClick={closeDeviceUploadModal}
                  className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A202C]/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="device-upload-modal-title"
                >
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 8 }}
                    transition={{ duration: 0.18 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col overflow-hidden rounded-3xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/22 dark:border-white/15 shadow-2xl"
                  >
                    <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#2C5282]/12 dark:border-white/10">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                          {t.gallery.badge}
                        </div>
                        <h2
                          id="device-upload-modal-title"
                          className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] break-words"
                        >
                          {t.gallery.uploadModalTitle}
                        </h2>
                        <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5 break-words">
                          {t.gallery.uploadModalSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={closeDeviceUploadModal}
                        className="p-2 rounded-full text-[#475569] hover:text-[#1A202C] hover:bg-[#F0F4F8] dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
                        aria-label={t.nav.closeMenu}
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <form
                      onSubmit={(e) => void handleConfirmPendingUpload(e)}
                      className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4"
                    >
                      {/* Source Tabs: File vs Cloud Link */}
                      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E6EEF6] dark:bg-white/[0.05] border border-[#2C5282]/16 dark:border-white/10 gap-1">
                        <button
                          type="button"
                          onClick={() => setUploadSourceTab('file')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                            uploadSourceTab === 'file'
                              ? 'bg-[#2C5282] text-white shadow-sm'
                              : 'text-[#4A5568] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.gallery.driveUploadFileTab}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUploadSourceTab('link')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                            uploadSourceTab === 'link'
                              ? 'bg-[#2C5282] text-white shadow-sm'
                              : 'text-[#4A5568] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                          }`}
                        >
                          <Link2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.gallery.drivePasteLinkTab}</span>
                        </button>
                      </div>

                      {uploadSourceTab === 'file' ? (
                        pendingUpload ? (
                          <>
                            <div className="w-full rounded-2xl overflow-hidden border border-[#2C5282]/18 dark:border-white/12 bg-black flex items-center justify-center">
                              <video
                                src={pendingUpload.previewUrl}
                                controls
                                playsInline
                                className="w-full max-h-[34vh] sm:max-h-[38vh] object-contain bg-black"
                              />
                            </div>

                            <div className="px-3.5 py-2.5 rounded-xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <Video className="w-4 h-4 text-[#2C5282] dark:text-[#F6C453] shrink-0" />
                                <span className="font-semibold text-[#1A202C] dark:text-[#F0F4F8] truncate">
                                  {pendingUpload.file.name}
                                </span>
                                <span className="font-mono tabular-nums text-[#4A5568] dark:text-[#CBD5E1]/70 shrink-0">
                                  ({formatVideoBytes(pendingUpload.file.size)})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={triggerGlobalDevicePicker}
                                className="text-xs font-bold text-[#2C5282] dark:text-[#F6C453] hover:underline shrink-0"
                              >
                                {t.gallery.changeFileBtn}
                              </button>
                            </div>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={triggerGlobalDevicePicker}
                            className="w-full rounded-2xl border-2 border-dashed border-[#2C5282]/25 dark:border-white/20 bg-[#F0F4F8]/70 dark:bg-white/[0.03] p-6 text-center space-y-2 hover:border-[#D69E2E]"
                          >
                            <Upload className="w-6 h-6 text-[#2C5282] dark:text-[#F6C453] mx-auto" />
                            <div className="text-xs sm:text-sm font-bold text-[#1A202C] dark:text-[#F0F4F8]">
                              {t.gallery.browseFileBtn}
                            </div>
                            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]/75">
                              {t.gallery.dropzoneHint}
                            </div>
                          </button>
                        )
                      ) : (
                        <div className="space-y-3">
                          {!user && (
                            <div className="rounded-xl bg-[#2C5282]/10 dark:bg-[#2C5282]/25 border border-[#2C5282]/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="text-[#1A202C] dark:text-[#F0F4F8]">
                                {t.gallery.driveSignInSyncPrompt}
                              </span>
                              <button
                                type="button"
                                onClick={openAuthModal}
                                className="font-bold text-[#2C5282] dark:text-[#F6C453] underline"
                              >
                                {t.gallery.driveSignInBtn}
                              </button>
                            </div>
                          )}

                          <div>
                            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                              {t.gallery.driveLinkLabel}
                            </label>
                            <input
                              type="url"
                              required={uploadSourceTab === 'link'}
                              value={linkUrl}
                              onChange={(e) => setLinkUrl(e.target.value)}
                              placeholder={t.gallery.driveLinkPlaceholder}
                              className={inputClass}
                            />
                            <p className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/75 mt-1">
                              {t.gallery.driveLinkHint}
                            </p>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                              {t.gallery.fileHeading}
                            </label>
                            <input
                              type="text"
                              value={linkFileName}
                              onChange={(e) => setLinkFileName(e.target.value)}
                              placeholder="Google Drive Video"
                              className={inputClass}
                            />
                          </div>

                          {parsedModalLink?.isValid &&
                            (parsedModalLink.embedUrl ? (
                              <div className="aspect-video rounded-2xl overflow-hidden border border-[#2C5282]/18 dark:border-white/12 bg-black">
                                <iframe
                                  src={parsedModalLink.embedUrl}
                                  title="Cloud Video Preview"
                                  sandbox="allow-scripts allow-same-origin allow-presentation"
                                  allow="autoplay; fullscreen"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full border-0"
                                />
                              </div>
                            ) : parsedModalLink.directVideoUrl ? (
                              <div className="aspect-video rounded-2xl overflow-hidden border border-[#2C5282]/18 dark:border-white/12 bg-black">
                                <video
                                  src={parsedModalLink.directVideoUrl}
                                  controls
                                  playsInline
                                  className="w-full h-full object-contain bg-black"
                                />
                              </div>
                            ) : null)}
                        </div>
                      )}

                      {savingPending && uploadProgress > 0 && (
                        <div className="rounded-xl bg-[#2C5282]/10 dark:bg-[#2C5282]/25 border border-[#2C5282]/20 px-3.5 py-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#2C5282] dark:text-[#F6C453]">
                            <span>
                              {fmt(t.gallery.driveUploadingPct, {
                                pct: uploadProgress,
                              })}
                            </span>
                            <span className="font-mono tabular-nums">
                              {uploadProgress}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#2C5282] to-[#D69E2E] transition-all duration-150"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Upload Destination Mode Tabs */}
                      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#E6EEF6] dark:bg-white/[0.05] border border-[#2C5282]/16 dark:border-white/10 gap-1">
                        <button
                          type="button"
                          onClick={() => setUploadMode('new')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                            uploadMode === 'new'
                              ? 'bg-[#2C5282] text-white shadow-sm'
                              : 'text-[#4A5568] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                          }`}
                        >
                          {t.gallery.modeNewPost}
                        </button>
                        <button
                          type="button"
                          disabled={sortedAttachableContents.length === 0}
                          onClick={() => setUploadMode('existing')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all disabled:opacity-40 ${
                            uploadMode === 'existing'
                              ? 'bg-[#2C5282] text-white shadow-sm'
                              : 'text-[#4A5568] dark:text-[#CBD5E1]/75 hover:text-[#1A202C] dark:hover:text-white'
                          }`}
                        >
                          {t.gallery.modeExistingPost}
                        </button>
                      </div>

                      {uploadMode === 'new' ? (
                        <div className="space-y-3.5">
                          <div>
                            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                              {t.gallery.postTitleLabel}
                            </label>
                            <input
                              type="text"
                              required
                              value={newTitle}
                              onChange={(e) => setNewTitle(e.target.value)}
                              placeholder={t.gallery.postTitlePlaceholder}
                              className={inputClass}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                                {t.modal.platformLabel}
                              </label>
                              <select
                                value={newPlatform}
                                onChange={(e) =>
                                  setNewPlatform(e.target.value as Platform)
                                }
                                className={inputClass}
                              >
                                {UPLOAD_PLATFORMS.map((p) => (
                                  <option key={p} value={p}>
                                    {p}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                                {t.modal.formatLabel}
                              </label>
                              <select
                                value={newFormat}
                                onChange={(e) =>
                                  setNewFormat(e.target.value as ContentFormat)
                                }
                                className={inputClass}
                              >
                                {UPLOAD_FORMATS.map((f) => (
                                  <option key={f} value={f}>
                                    {f}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                                {t.modal.categoryLabel}
                              </label>
                              <select
                                value={newCategory}
                                onChange={(e) =>
                                  setNewCategory(
                                    e.target.value as ContentCategory
                                  )
                                }
                                className={inputClass}
                              >
                                {UPLOAD_CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                              {t.gallery.captionLabel}
                            </label>
                            <textarea
                              rows={3}
                              value={newCaption}
                              onChange={(e) => setNewCaption(e.target.value)}
                              placeholder={t.gallery.captionPlaceholder}
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                            {t.gallery.selectPostLabel}
                          </label>
                          <select
                            value={targetPostId}
                            onChange={(e) => setTargetPostId(e.target.value)}
                            className={inputClass}
                          >
                            {sortedAttachableContents.map((item) => (
                              <option key={item.id} value={item.id}>
                                [{item.status}] {item.platform} · {item.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#2C5282]/12 dark:border-white/10">
                        <button
                          type="button"
                          onClick={closeDeviceUploadModal}
                          className="h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors whitespace-nowrap"
                        >
                          {t.modal.cancel}
                        </button>
                        <button
                          type="submit"
                          disabled={
                            savingPending ||
                            (uploadSourceTab === 'file' && !pendingUpload)
                          }
                          className="h-10 inline-flex items-center justify-center gap-1.5 px-5 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] disabled:opacity-60 text-[#1A202C] text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap"
                        >
                          {uploadSourceTab === 'link' ? (
                            <Link2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <Upload className="w-4 h-4 shrink-0" />
                          )}
                          <span>
                            {savingPending
                              ? t.gallery.uploading
                              : uploadSourceTab === 'link'
                                ? t.gallery.driveSaveLinkBtn
                                : uploadMode === 'new'
                                  ? t.gallery.saveNewVideoBtn
                                  : t.gallery.attachSelectedBtn}
                          </span>
                        </button>
                      </div>
                    </form>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Full Preview Modal */}
            <AnimatePresence>
              {previewItem &&
                (() => {
                  const {
                    driveRec,
                    linkInfo,
                    playableVideoSrc,
                    downloadHref,
                    fileLabel,
                    fileSize,
                  } = resolveMedia(previewItem);

                  return (
                    <div
                      onClick={() => setPreviewItem(null)}
                      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A202C]/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="gallery-preview-title"
                    >
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.18 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-3xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col overflow-hidden rounded-3xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/22 dark:border-white/15 shadow-2xl"
                      >
                        <input
                          ref={modalFileInputRef}
                          type="file"
                          accept={VIDEO_ACCEPT}
                          className="hidden"
                          onChange={(e) =>
                            void handleVideoSelected(previewItem, e)
                          }
                          aria-label={`${t.gallery.uploadVideoBtn} ${previewItem.title}`}
                        />

                        <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#2C5282]/12 dark:border-white/10">
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                              {t.gallery.modalPreviewTitle}
                            </div>
                            <h2
                              id="gallery-preview-title"
                              className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8] break-words [overflow-wrap:anywhere] leading-snug mt-0.5"
                            >
                              {previewItem.title}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewItem(null)}
                            className="p-2 rounded-full text-[#475569] hover:text-[#1A202C] hover:bg-[#F0F4F8] dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10 transition-colors shrink-0"
                            aria-label={t.nav.closeMenu}
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
                          <div className="w-full rounded-2xl overflow-hidden border border-[#2C5282]/18 dark:border-white/12 bg-black/90 flex items-center justify-center">
                            {linkInfo?.embedUrl ? (
                              <iframe
                                src={linkInfo.embedUrl}
                                title={previewItem.title}
                                sandbox="allow-scripts allow-same-origin allow-presentation"
                                allow="autoplay; fullscreen"
                                referrerPolicy="no-referrer"
                                className="w-full aspect-video max-h-[48vh] border-0 bg-black"
                              />
                            ) : playableVideoSrc ? (
                              <video
                                src={playableVideoSrc}
                                controls
                                playsInline
                                className="w-full max-h-[42vh] sm:max-h-[48vh] object-contain bg-black"
                              />
                            ) : (
                              <div className="w-full p-5 sm:p-8 text-center text-[#F0F4F8] space-y-3">
                                <Film className="w-10 h-10 text-[#F6C453] mx-auto" />
                                <div className="text-sm font-bold break-words">
                                  {previewItem.uploadedVideo
                                    ? t.gallery.videoSyncedTitle
                                    : t.gallery.noVideoTitle}
                                </div>
                                <p className="text-xs text-[#CBD5E1]/75 max-w-sm mx-auto break-words leading-relaxed">
                                  {previewItem.uploadedVideo
                                    ? t.gallery.videoSyncedHint
                                    : t.gallery.noVideoHint}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    modalFileInputRef.current?.click()
                                  }
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold"
                                >
                                  <Upload className="w-4 h-4 shrink-0" />
                                  <span>
                                    {previewItem.uploadedVideo
                                      ? t.gallery.replaceVideoBtn
                                      : t.gallery.uploadVideoBtn}
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="px-2.5 py-1 rounded-lg bg-[#2C5282] text-white font-bold">
                                {previewItem.platform}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-[#E6EEF6] dark:bg-white/[0.08] font-semibold break-words">
                                {previewItem.format} · {previewItem.category}
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#4A5568] dark:text-[#CBD5E1]/80 break-words">
                              <Clock3 className="w-3.5 h-3.5 text-[#D69E2E] shrink-0" />
                              {formatDisplayDate(
                                previewItem.date,
                                settings.language
                              )}{' '}
                              · {previewItem.time} {tzSuffix}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                            <div className="min-w-0 p-4 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10 space-y-1.5">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                                {t.gallery.captionHeading}
                              </div>
                              <p className="text-xs sm:text-sm text-[#1A202C] dark:text-[#F0F4F8]/90 whitespace-pre-line break-words [overflow-wrap:anywhere] leading-relaxed">
                                {previewItem.caption || previewItem.description}
                              </p>
                            </div>

                            <div className="min-w-0 space-y-3">
                              <div className="p-4 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10 space-y-1">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                                  {t.gallery.audienceHeading}
                                </div>
                                <p className="text-xs sm:text-sm font-medium text-[#1A202C] dark:text-[#F0F4F8] break-words">
                                  {previewItem.targetAudience}
                                </p>
                              </div>

                              {(previewItem.uploadedVideo || driveRec) && (
                                <div className="p-4 rounded-2xl bg-[#F0F4F8] dark:bg-white/[0.04] border border-[#2C5282]/14 dark:border-white/10 space-y-1">
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#2C5282] dark:text-[#F6C453]">
                                    {t.gallery.fileHeading}
                                  </div>
                                  <p className="text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8] break-words [overflow-wrap:anywhere]">
                                    {fileLabel}{' '}
                                    {driveRec?.sourceType === 'link'
                                      ? '(Cloud Link)'
                                      : `(${formatVideoBytes(fileSize)})`}
                                  </p>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {downloadHref && (
                                  <a
                                    href={downloadHref}
                                    download={fileLabel}
                                    className="h-9 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-[#2C5282]/25 dark:border-white/15 bg-white dark:bg-white/[0.06] text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] text-xs font-bold whitespace-nowrap"
                                  >
                                    <Download className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t.gallery.driveDownloadBtn}</span>
                                  </a>
                                )}

                                {linkInfo?.openUrl && (
                                  <a
                                    href={linkInfo.openUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="h-9 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-[#2C5282]/25 dark:border-white/15 bg-white dark:bg-white/[0.06] text-[#2C5282] dark:text-[#F6C453] hover:bg-[#F0F4F8] text-xs font-bold whitespace-nowrap"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t.gallery.driveOpenExternal}</span>
                                  </a>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    modalFileInputRef.current?.click()
                                  }
                                  className="h-9 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold whitespace-nowrap"
                                >
                                  <Upload className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {playableVideoSrc ||
                                    driveRec ||
                                    previewItem.uploadedVideo
                                      ? t.gallery.replaceVideoBtn
                                      : t.gallery.uploadVideoBtn}
                                  </span>
                                </button>

                                {(playableVideoSrc ||
                                  driveRec ||
                                  previewItem.uploadedVideo) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveVideo(previewItem)
                                    }
                                    className="h-9 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-red-400/40 text-red-600 dark:text-red-300 hover:bg-red-500/10 text-xs font-semibold whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t.gallery.removeVideoBtn}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    const target = previewItem;
                                    setPreviewItem(null);
                                    openEditModal(target);
                                  }}
                                  className="h-9 flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#2C5282] hover:bg-[#1E3A5F] text-white text-xs font-semibold whitespace-nowrap"
                                >
                                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.gallery.editBtn}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  );
                })()}
            </AnimatePresence>
          </>,
          document.body
        )}
    </div>
  );
}
