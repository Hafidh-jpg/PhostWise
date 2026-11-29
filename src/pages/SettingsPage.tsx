import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Sun,
  Moon,
  RotateCcw,
  Upload,
  Globe,
  BellRing,
  User,
  Settings,
  Cog,
} from 'lucide-react';
import { usePostwise } from '../context/PostwiseContext';
import {
  ScrollItem,
  ScrollStagger,
  ScrollWords,
} from '../components/ScrollReveal';
import { DEFAULT_AVATAR_URL } from '../data/seedData';

const TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB — UTC+7)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA — UTC+8)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT — UTC+9)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT — UTC+8)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
];

export function SettingsPage() {
  const { settings, updateSettings, resetDemoData } = usePostwise();

  const [name, setName] = useState(settings.name);
  const [role, setRole] = useState(settings.role);
  const [avatarUrl, setAvatarUrl] = useState(settings.avatarUrl);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [savedToast, setSavedToast] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showGearIntro, setShowGearIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowGearIntro(false);
    }, 650);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      name: name.trim() || 'Hafidh',
      role: role.trim() || 'Social Media & PR Lead',
      avatarUrl: avatarUrl.trim() || DEFAULT_AVATAR_URL,
      timezone,
    });
    setSavedToast('Pengaturan profil dan zona waktu berhasil disimpan.');
    setTimeout(() => setSavedToast(''), 3000);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        updateSettings({ avatarUrl: reader.result });
        setSavedToast('Foto profil berhasil diperbarui.');
        setTimeout(() => setSavedToast(''), 3000);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetDemo = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetDemoData();
    setName('Hafidh');
    setRole('Social Media & PR Lead');
    setAvatarUrl(DEFAULT_AVATAR_URL);
    setTimezone('Asia/Jakarta');
    setConfirmReset(false);
    setSavedToast('Data demonstrasi November 2026 berhasil dipulihkan.');
    setTimeout(() => setSavedToast(''), 3000);
  };

  const notificationItems: Array<{
    key: keyof typeof settings.notifications;
    title: string;
    desc: string;
  }> = [
    {
      key: 'scheduleReminder',
      title: 'Pengingat Jadwal Publikasi',
      desc: 'Notifikasi 30 menit sebelum konten berstatus Scheduled tayang.',
    },
    {
      key: 'optimalTimeAlert',
      title: 'Peringatan Jendela Optimal',
      desc: 'Beri tahu saat jam aktivitas audiens tertinggi dimulai.',
    },
    {
      key: 'revisionAlert',
      title: 'Notifikasi Revisi Konten',
      desc: 'Tandai jika ada draft dengan status Needs Revision.',
    },
    {
      key: 'weeklyDigest',
      title: 'Ringkasan Performa Mingguan',
      desc: 'Laporan ringkas jangkauan dan engagement setiap Senin pagi.',
    },
  ];

  const glassCard =
    'rounded-3xl bg-white/80 dark:bg-[#120F1D]/72 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#A855F7]/65 dark:hover:border-[#C084FC]/50 hover:shadow-[0_18px_42px_-8px_rgba(124,58,237,0.24)] dark:hover:shadow-[0_20px_48px_-8px_rgba(168,85,247,0.28)]';
  const inputClass =
    'w-full rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914]/75 px-3.5 py-2.5 text-sm text-[#140F24] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40';

  return (
    <AnimatePresence mode="wait">
      {showGearIntro ? (
        <motion.div
          key="settings-gear-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`max-w-4xl min-h-[420px] ${glassCard} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative flex items-center justify-center w-28 h-24">
            <div className="absolute inset-0 rounded-full bg-[#7C3AED]/25 dark:bg-[#A855F7]/20 blur-2xl" />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{
                repeat: Infinity,
                duration: 1.8,
                ease: 'linear',
              }}
              className="relative z-10 -mr-2 text-[#7C3AED] dark:text-[#C084FC]"
            >
              <Settings className="w-16 h-16" strokeWidth={1.6} />
            </motion.div>
            <motion.div
              animate={{ rotate: -360 }}
              transition={{
                repeat: Infinity,
                duration: 1.2,
                ease: 'linear',
              }}
              className="relative z-10 mt-8 text-[#A855F7] dark:text-[#DDD6FE]"
            >
              <Cog className="w-10 h-10" strokeWidth={1.8} />
            </motion.div>
          </div>
          <p className="mt-4 text-sm font-semibold tracking-wide text-[#140F24] dark:text-white">
            Menyiapkan Pengaturan...
          </p>
          <p className="mt-1 text-xs text-[#5B4D7A] dark:text-white/55">
            Profil, tema tampilan, dan preferensi notifikasi
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="settings-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl space-y-6"
        >
      {savedToast && (
        <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/35 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300 backdrop-blur-md flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {savedToast}
        </div>
      )}

      <ScrollStagger className="space-y-6" stagger={0.09}>
        {/* Profile & Timezone */}
        <ScrollItem>
          <form onSubmit={handleSaveProfile} className={`${glassCard} p-6 space-y-5`}>
            <div className="flex items-center gap-2 pb-3 border-b border-purple-100 dark:border-white/10">
              <User className="w-4 h-4 text-[#7C3AED] dark:text-[#C084FC]" />
              <h2 className="text-base font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Profil Pengguna & Zona Waktu" />
              </h2>
            </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src={avatarUrl || DEFAULT_AVATAR_URL}
            alt={name}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-purple-200/80 dark:border-white/15 shrink-0"
          />

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#3C2F5C] dark:text-white/85">
              Foto Profil
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] text-xs font-semibold cursor-pointer hover:border-[#7C3AED]/70 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-md">
                <Upload className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#C084FC]" />
                Unggah Foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setAvatarUrl(DEFAULT_AVATAR_URL)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-[#5B4D7A] dark:text-white/65 hover:bg-purple-50 dark:hover:bg-white/10 transition-all duration-200 hover:-translate-y-0.5 hover:scale-105"
              >
                Gunakan Foto Default
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3C2F5C] dark:text-white/85 mb-1.5">
              Nama Tampilan
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3C2F5C] dark:text-white/85 mb-1.5">
              Peran / Divisi
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#3C2F5C] dark:text-white/85 mb-1.5 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#C084FC]" />
            Zona Waktu Penjadwalan
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full sm:w-96 rounded-xl border border-purple-200/80 dark:border-white/15 bg-white/80 dark:bg-[#0B0914]/75 px-3.5 py-2.5 text-sm text-[#140F24] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-[0_10px_24px_rgba(124,58,237,0.4)] shadow-sm shadow-purple-950/30"
          >
            <Check className="w-4 h-4" />
            Simpan Profil & Zona Waktu
          </button>
        </div>
          </form>
        </ScrollItem>

        {/* Theme Selection */}
        <ScrollItem>
          <section className={`${glassCard} p-6 space-y-4`}>
            <div>
              <h2 className="text-base font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Tema Tampilan" />
              </h2>
          <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
            Pilih mode terang atau gelap sesuai kenyamanan ruang kerja Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-[#A855F7]/70 hover:shadow-[0_14px_30px_rgba(124,58,237,0.22)] ${
              settings.theme === 'light'
                ? 'border-[#7C3AED] bg-purple-50/90 dark:bg-[#7C3AED]/15'
                : 'border-purple-200/70 dark:border-white/10 hover:bg-purple-50/50 dark:hover:bg-white/[0.04]'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-purple-100 text-[#7C3AED] border border-purple-200">
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#140F24] dark:text-white">
                Tema Terang (Light)
              </div>
              <div className="text-xs text-[#5B4D7A] dark:text-white/60">
                Putih transparan bersih dengan aksen ungu
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`p-4 rounded-2xl border text-left flex items-center gap-3 transition-all duration-200 hover:-translate-y-1 hover:scale-[1.02] hover:border-[#A855F7]/70 hover:shadow-[0_14px_30px_rgba(124,58,237,0.22)] ${
              settings.theme === 'dark'
                ? 'border-[#7C3AED] bg-purple-50/90 dark:bg-[#7C3AED]/18'
                : 'border-purple-200/70 dark:border-white/10 hover:bg-purple-50/50 dark:hover:bg-white/[0.04]'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-[#1C1430] text-[#C084FC] border border-[#7C3AED]/40">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#140F24] dark:text-white">
                Tema Gelap (Dark)
              </div>
              <div className="text-xs text-[#5B4D7A] dark:text-white/60">
                Obsidian hitam dengan panel kaca ungu transparan
              </div>
            </div>
          </button>
        </div>
          </section>
        </ScrollItem>

        {/* Notification Preferences */}
        <ScrollItem>
          <section className={`${glassCard} p-6 space-y-4`}>
            <div className="flex items-center gap-2 pb-2 border-b border-purple-100 dark:border-white/10">
              <BellRing className="w-4 h-4 text-[#7C3AED] dark:text-[#C084FC]" />
              <h2 className="text-base font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Preferensi Notifikasi" />
              </h2>
            </div>

        <div className="divide-y divide-purple-100 dark:divide-white/10">
          {notificationItems.map((item) => {
            const enabled = settings.notifications[item.key];
            return (
              <div
                key={item.key}
                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4 px-2.5 -mx-2.5 rounded-xl hover:bg-purple-50/70 dark:hover:bg-white/[0.05] transition-all duration-200"
              >
                <div>
                  <p className="text-sm font-semibold text-[#140F24] dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
                    {item.desc}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    updateSettings({
                      notifications: {
                        ...settings.notifications,
                        [item.key]: !enabled,
                      },
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-all duration-200 hover:scale-110 ${
                    enabled
                      ? 'bg-[#7C3AED]'
                      : 'bg-purple-200 dark:bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      enabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
          </section>
        </ScrollItem>

        {/* Reset Demo Data */}
        <ScrollItem>
          <section
            className={`${glassCard} p-6 flex flex-wrap items-center justify-between gap-4`}
          >
            <div>
              <h2 className="text-sm font-bold text-[#140F24] dark:text-white">
                <ScrollWords text="Reset Data Demonstrasi" />
              </h2>
              <p className="text-xs text-[#5B4D7A] dark:text-white/60 mt-0.5">
                Kembalikan jadwal November 2026 dan pengaturan ke kondisi awal.
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 hover:shadow-md ${
                confirmReset
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'border border-purple-200/80 dark:border-white/15 text-[#3C2F5C] dark:text-white/85 hover:bg-purple-50 dark:hover:bg-white/10'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {confirmReset ? 'Klik Sekali Lagi untuk Reset' : 'Reset Data Demo'}
            </button>
          </section>
        </ScrollItem>
      </ScrollStagger>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
