import React, { useEffect, useState } from 'react';
import { X, Trash2, Clock, Sparkles, Check } from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import type {
  ContentCategory,
  ContentFormat,
  ContentStatus,
  Platform,
} from '../types';
import { getTimezoneSuffix } from '../utils/formatters';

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
    settings,
  } = usePostwise();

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

  useEffect(() => {
    if (!modalState.isOpen) return;
    setConfirmDelete(false);
    setErrorMsg('');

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
      setTargetAudience(pre.targetAudience ?? 'Audiens Digital & Mitra Strategis');
    }
  }, [modalState]);

  if (!modalState.isOpen) return null;

  const tzSuffix = getTimezoneSuffix(settings.timezone);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Judul konten wajib diisi.');
      return;
    }

    if (modalState.mode === 'edit' && modalState.editingItem) {
      updateContent(modalState.editingItem.id, {
        title: title.trim(),
        description: description.trim(),
        caption: caption.trim(),
        date,
        time,
        platform,
        category,
        format,
        status,
        targetAudience: targetAudience.trim() || 'Audiens Umum',
      });
    } else {
      addContent({
        title: title.trim(),
        description: description.trim(),
        caption: caption.trim(),
        date,
        time,
        platform,
        category,
        format,
        status,
        targetAudience: targetAudience.trim() || 'Audiens Umum',
      });
    }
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

  const inputClass =
    'w-full rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A22] px-3.5 py-2.5 text-sm text-[#15202B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#227796]/40 focus:border-[#227796]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#19222C] border border-slate-200/80 dark:border-white/15 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/10">
          <div>
            <h2
              id="content-modal-title"
              className="text-lg font-bold text-[#15202B] dark:text-white"
            >
              {modalState.mode === 'edit'
                ? 'Edit Jadwal Konten'
                : 'Buat Konten Baru'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-white/60 mt-0.5">
              Atur detail publikasi, kategori, dan status alur editorial Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="p-2 rounded-full text-slate-500 hover:text-[#15202B] hover:bg-slate-100 dark:text-white/60 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-red-500/15 border border-red-400/30 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
              Judul Konten *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Siaran Pers Peluncuran Program Kemitraan Q4"
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Platform Media Sosial
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className={inputClass}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p} className="dark:bg-[#131A22]">
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Kategori Konten
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ContentCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="dark:bg-[#131A22]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Tanggal Publikasi
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#15202B] dark:text-white/80">
                  Jam ({tzSuffix})
                </label>
                <button
                  type="button"
                  onClick={() => setTime(RECOMMENDED_TIME_BY_PLATFORM[platform])}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#227796] dark:text-[#5CB8D9] hover:underline"
                >
                  <Sparkles className="w-3 h-3" />
                  Saran {RECOMMENDED_TIME_BY_PLATFORM[platform]}
                </button>
              </div>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 dark:text-white/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${inputClass} pl-9 font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Format Konten
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as ContentFormat)}
                className={inputClass}
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f} className="dark:bg-[#131A22]">
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Status Konten
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ContentStatus)}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s} className="dark:bg-[#131A22]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
                Target Audiens
              </label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Contoh: UMKM, Media Nasional, Profesional Muda"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
              Ringkasan Brief / Deskripsi
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan tujuan atau poin visual singkat untuk tim"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#15202B] dark:text-white/80 mb-1.5">
              Caption Publikasi
            </label>
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Tulis hook, isi pesan utama, ajakan interaksi, dan hashtag..."
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/10">
            <div>
              {modalState.mode === 'edit' && modalState.editingItem && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    confirmDelete
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'text-red-600 dark:text-red-400 hover:bg-red-500/10'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {confirmDelete ? 'Konfirmasi Hapus' : 'Hapus Konten'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-white/75 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[#227796] hover:bg-[#195D76] transition-colors shadow-sm"
              >
                <Check className="w-4 h-4" />
                {modalState.mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Konten'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
