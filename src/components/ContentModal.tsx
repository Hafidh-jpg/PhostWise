import React, { useEffect, useRef, useState } from 'react';
import { X, Trash2, Clock, Sparkles, Check, Upload, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePostwise } from '../context/PostwiseContext';
import { fmt } from '../i18n/translations';
import type {
  ContentCategory,
  ContentFormat,
  ContentStatus,
  Platform,
  UploadedVideoMeta,
} from '../types';
import { getTimezoneSuffix } from '../utils/formatters';
import { generateAiContentIdeas } from '../utils/aiClient';
import {
  formatVideoBytes,
  getContentVideoBlob,
  isValidVideoFile,
  saveContentVideo,
} from '../utils/videoStorage';
import {
  CloudClientError,
  fetchDriveFiles,
  uploadDriveVideoChunked,
} from '../utils/cloudClient';

const PLATFORMS: Platform[] = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn'];
const CATEGORIES: ContentCategory[] = [
  'Public Relations',
  'Digital Marketing',
  'Edukasi',
  'Komunikasi Organisasi',
];
const FORMATS: ContentFormat[] = [
  'Carousel',
  'Reels',
  'Video',
  'Image',
  'Story',
];
const STATUSES: ContentStatus[] = [
  'Draft',
  'Scheduled',
  'Published',
  'Needs Revision',
];

const RECOMMENDED_TIME_BY_PLATFORM: Record<Platform, string> = {
  Instagram: '19:00',
  TikTok: '19:30',
  LinkedIn: '08:30',
  Facebook: '12:30',
};

export function ContentModal() {
  const {
    modalState,
    closeModal,
    addContent,
    updateContent,
    deleteContent,
    attachContentVideo,
    removeContentVideo,
    settings,
    t,
  } = usePostwise();

  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('2026-11-24');
  const [time, setTime] = useState('19:00');
  const [platform, setPlatform] = useState<Platform>('Instagram');
  const [category, setCategory] = useState<ContentCategory>('Public Relations');
  const [format, setFormat] = useState<ContentFormat>('Carousel');
  const [status, setStatus] = useState<ContentStatus>('Scheduled');
  const [targetAudience, setTargetAudience] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiFilling, setAiFilling] = useState(false);

  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>('');
  const [cloudStreamUrl, setCloudStreamUrl] = useState<string>('');
  const [videoDisplayMeta, setVideoDisplayMeta] =
    useState<UploadedVideoMeta | null>(null);
  const [removedExistingVideo, setRemovedExistingVideo] = useState(false);
  const [savingVideoPct, setSavingVideoPct] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const videoPreviewUrlRef = useRef<string>('');

  const replacePreviewUrl = (nextUrl: string) => {
    if (videoPreviewUrlRef.current) {
      URL.revokeObjectURL(videoPreviewUrlRef.current);
    }
    videoPreviewUrlRef.current = nextUrl;
    setVideoPreviewUrl(nextUrl);
  };

  useEffect(() => {
    return () => {
      if (videoPreviewUrlRef.current) {
        URL.revokeObjectURL(videoPreviewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!modalState.isOpen) {
      replacePreviewUrl('');
      setCloudStreamUrl('');
      setPendingVideoFile(null);
      setVideoDisplayMeta(null);
      setRemovedExistingVideo(false);
      setSavingVideoPct(0);
      setIsSaving(false);
      return;
    }
    setConfirmDelete(false);
    setErrorMsg('');
    setPendingVideoFile(null);
    setRemovedExistingVideo(false);
    setCloudStreamUrl('');
    setSavingVideoPct(0);
    setIsSaving(false);

    if (modalState.mode === 'edit' && modalState.editingItem) {
      const item = modalState.editingItem;
      setTitle(item.title);
      setDescription(item.description);
      setCaption(item.caption);
      setDate(item.date);
      setTime(item.time);
      setPlatform(item.platform);
      setCategory(item.category);
      setFormat(item.format);
      setStatus(item.status);
      setTargetAudience(item.targetAudience);
      setVideoDisplayMeta(item.uploadedVideo ?? null);

      let active = true;
      void (async () => {
        try {
          const rec = await getContentVideoBlob(item.id);
          if (active && rec?.blob) {
            replacePreviewUrl(URL.createObjectURL(rec.blob));
            return;
          }
          if (active) replacePreviewUrl('');
          if (user) {
            const driveRes = await fetchDriveFiles();
            const match = driveRes.files.find((f) => f.contentId === item.id);
            if (active && match && match.sourceType === 'upload') {
              setCloudStreamUrl(match.streamUrl);
            }
          }
        } catch {
          if (active) replacePreviewUrl('');
        }
      })();
      return () => {
        active = false;
      };
    } else {
      const pre = modalState.prefill || {};
      setTitle(pre.title ?? '');
      setDescription(pre.description ?? '');
      setCaption(pre.caption ?? '');
      setDate(pre.date ?? '2026-11-24');
      setTime(pre.time ?? '19:00');
      setPlatform(pre.platform ?? 'Instagram');
      setCategory(pre.category ?? 'Public Relations');
      setFormat(pre.format ?? 'Carousel');
      setStatus(pre.status ?? 'Scheduled');
      setTargetAudience(pre.targetAudience ?? t.modal.audiencePlaceholder);
      setVideoDisplayMeta(null);
      replacePreviewUrl('');
    }
  }, [modalState, t.modal.audiencePlaceholder, user]);

  if (!modalState.isOpen) return null;

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const handlePickVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isValidVideoFile(file)) {
      setErrorMsg(t.gallery.invalidFileError);
      return;
    }
    setErrorMsg('');
    setPendingVideoFile(file);
    setRemovedExistingVideo(false);
    setVideoDisplayMeta({
      fileName: file.name,
      mimeType: file.type || 'video/mp4',
      size: file.size,
      updatedAt: new Date().toISOString(),
    });
    replacePreviewUrl(URL.createObjectURL(file));
  };

  const handleClearModalVideo = () => {
    setPendingVideoFile(null);
    setVideoDisplayMeta(null);
    setCloudStreamUrl('');
    setRemovedExistingVideo(true);
    replacePreviewUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(t.modal.requiredError);
      return;
    }

    setIsSaving(true);
    let savedId: string;
    if (modalState.mode === 'edit' && modalState.editingItem) {
      savedId = modalState.editingItem.id;
      updateContent(savedId, {
        title: title.trim(),
        description: description.trim(),
        caption: caption.trim(),
        date,
        time,
        platform,
        category,
        format,
        status,
        targetAudience: targetAudience.trim() || 'General Audience',
      });
      if (removedExistingVideo && !pendingVideoFile) {
        removeContentVideo(savedId);
      }
    } else {
      const created = addContent({
        title: title.trim(),
        description: description.trim(),
        caption: caption.trim(),
        date,
        time,
        platform,
        category,
        format,
        status,
        targetAudience: targetAudience.trim() || 'General Audience',
      });
      savedId = created.id;
    }

    if (pendingVideoFile) {
      let meta: UploadedVideoMeta;
      try {
        meta = await saveContentVideo(savedId, pendingVideoFile);
      } catch {
        meta = {
          fileName: pendingVideoFile.name,
          mimeType: pendingVideoFile.type || 'video/mp4',
          size: pendingVideoFile.size,
          updatedAt: new Date().toISOString(),
        };
      }

      if (user) {
        setSavingVideoPct(5);
        try {
          await uploadDriveVideoChunked(
            savedId,
            pendingVideoFile,
            setSavingVideoPct
          );
        } catch (err) {
          if (
            !(
              err instanceof CloudClientError &&
              err.code === 'CLOUD_SERVER_UNAVAILABLE'
            )
          ) {
            console.error('Cloud Drive upload warning:', err);
          }
        }
      }

      attachContentVideo(savedId, meta);
    }

    setIsSaving(false);
    setSavingVideoPct(0);
    closeModal();
  };

  const handleDelete = () => {
    if (!modalState.editingItem) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    deleteContent(modalState.editingItem.id);
    closeModal();
  };

  const handleAiFill = async () => {
    const seedTopic = title.trim() || description.trim();
    if (!seedTopic) {
      setErrorMsg(t.modal.aiFillNeedTitle);
      return;
    }
    setAiFilling(true);
    setErrorMsg('');
    try {
      const res = await generateAiContentIdeas({
        topic: seedTopic,
        platform,
        category,
        targetAudience: targetAudience.trim() || undefined,
        language: settings.language,
        count: 1,
      });
      const idea = res.ideas[0];
      if (idea) {
        if (idea.title && !title.trim()) {
          setTitle(idea.title);
        }
        if (!description.trim() && idea.hook) {
          setDescription(idea.hook);
        }
        setCaption(`${idea.caption}\n\n${idea.hashtags.join(' ')}`.trim());
        setFormat(idea.format);
        const timeMatch = idea.recommendedTime.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
        setTime(
          timeMatch
            ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`
            : RECOMMENDED_TIME_BY_PLATFORM[platform]
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to generate AI caption.'
      );
    } finally {
      setAiFilling(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#2C5282]/22 dark:border-white/15 bg-[#F0F4F8]/55 dark:bg-[#141A24]/90 px-3.5 py-2.5 text-sm text-[#1A202C] dark:text-[#F0F4F8] focus:outline-none focus:ring-2 focus:ring-[#2C5282]/35 focus:border-[#2C5282]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A202C]/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white/95 dark:bg-[#1A202C]/95 backdrop-blur-2xl border border-[#2C5282]/20 dark:border-white/15 shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#2C5282]/12 dark:border-white/10">
          <div className="min-w-0">
            <h2
              id="content-modal-title"
              className="text-base sm:text-lg font-bold tracking-tight text-[#1A202C] dark:text-[#F0F4F8]"
            >
              {modalState.mode === 'edit'
                ? t.modal.editTitle
                : t.modal.createTitle}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]/80 mt-0.5">
              {t.modal.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="p-2 rounded-full shrink-0 text-[#475569] hover:text-[#1A202C] hover:bg-[#F0F4F8] dark:text-white/70 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            aria-label={t.modal.cancel}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-red-500/15 border border-red-400/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
              {t.modal.titleLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.modal.titlePlaceholder}
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.platformLabel}
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className={inputClass}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p} className="dark:bg-[#1A202C]">
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.categoryLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ContentCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="dark:bg-[#1A202C]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.dateLabel}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                <label className="text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85">
                  {fmt(t.modal.timeLabel, { tz: tzSuffix })}
                </label>
                <button
                  type="button"
                  onClick={() => setTime(RECOMMENDED_TIME_BY_PLATFORM[platform])}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#975A16] dark:text-[#F6C453] hover:underline"
                >
                  <Sparkles className="w-3 h-3 text-[#D69E2E]" />
                  {fmt(t.modal.suggestTime, {
                    time: RECOMMENDED_TIME_BY_PLATFORM[platform],
                  })}
                </button>
              </div>
              <div className="relative">
                <Clock className="w-4 h-4 text-[#4A5568] dark:text-white/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${inputClass} pl-9 font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.formatLabel}
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ContentFormat)}
                className={inputClass}
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f} className="dark:bg-[#1A202C]">
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.statusLabel}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="dark:bg-[#1A202C]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
                {t.modal.audienceLabel}
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={t.modal.audiencePlaceholder}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85 mb-1.5">
              {t.modal.descLabel}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.modal.descPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]/85">
                {t.modal.captionLabel}
              </label>
              <button
                type="button"
                disabled={aiFilling}
                onClick={() => void handleAiFill()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D69E2E]/20 hover:bg-[#D69E2E]/35 border border-[#D69E2E]/45 text-[11px] font-bold text-[#975A16] dark:text-[#F6C453] disabled:opacity-60 transition-colors"
              >
                <Sparkles className={`w-3 h-3 ${aiFilling ? 'animate-spin' : ''}`} />
                {aiFilling ? t.modal.aiFilling : t.modal.aiFillBtn}
              </button>
            </div>
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t.modal.captionPlaceholder}
              className={inputClass}
            />
          </div>

          {/* Optional Device Video Attachment */}
          <div className="p-3.5 rounded-2xl bg-[#F0F4F8]/70 dark:bg-white/[0.03] border border-[#2C5282]/16 dark:border-white/10 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A202C] dark:text-[#F0F4F8]">
                <Video className="w-3.5 h-3.5 text-[#2C5282] dark:text-[#F6C453]" />
                {t.modal.videoLabel}
              </span>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*,.mp4,.mov,.webm,.m4v,.mkv,.avi,.3gp"
                className="hidden"
                onChange={handlePickVideoFile}
                aria-label={t.modal.videoPickBtn}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="h-8 inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {videoDisplayMeta
                      ? t.modal.videoReplaceBtn
                      : t.modal.videoPickBtn}
                  </span>
                </button>
                {videoDisplayMeta && (
                  <button
                    type="button"
                    onClick={handleClearModalVideo}
                    className="h-8 px-3 rounded-xl border border-red-400/40 text-red-600 dark:text-red-300 hover:bg-red-500/10 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {t.modal.videoRemoveBtn}
                  </button>
                )}
              </div>
            </div>

            {videoDisplayMeta && (
              <div className="space-y-1">
                <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]/80 flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">
                    {videoDisplayMeta.fileName}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatVideoBytes(videoDisplayMeta.size)}
                  </span>
                </div>
                {!videoPreviewUrl && !cloudStreamUrl && (
                  <p className="text-[11px] text-[#2C5282] dark:text-[#F6C453]/90 leading-snug">
                    {t.gallery.videoSyncedHint}
                  </p>
                )}
              </div>
            )}

            {savingVideoPct > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#2C5282] dark:text-[#F6C453]">
                  <span>
                    {fmt(t.gallery.driveUploadingPct, { pct: savingVideoPct })}
                  </span>
                  <span className="font-mono tabular-nums">{savingVideoPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2C5282] to-[#D69E2E] transition-all"
                    style={{ width: `${savingVideoPct}%` }}
                  />
                </div>
              </div>
            )}

            {(videoPreviewUrl || cloudStreamUrl) && (
              <div className="aspect-video max-h-44 rounded-xl overflow-hidden bg-black border border-[#2C5282]/15 dark:border-white/10">
                <video
                  src={videoPreviewUrl || cloudStreamUrl}
                  controls
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#2C5282]/12 dark:border-white/10">
            <div>
              {modalState.mode === 'edit' && modalState.editingItem && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className={`h-10 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    confirmDelete
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'text-red-600 dark:text-red-400 hover:bg-red-500/10'
                  }`}
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  {confirmDelete ? t.modal.confirmDelete : t.modal.deleteContent}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                className="h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F0F4F8] dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {t.modal.cancel}
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-10 inline-flex items-center gap-1.5 px-5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2C5282] hover:bg-[#1E3A5F] disabled:opacity-60 transition-all duration-200 hover:-translate-y-0.5 shadow-sm shadow-[#1A202C]/25 whitespace-nowrap"
              >
                <Check className="w-4 h-4 shrink-0" />
                {isSaving
                  ? t.gallery.uploading
                  : modalState.mode === 'edit'
                    ? t.modal.saveChanges
                    : t.modal.saveContent}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
