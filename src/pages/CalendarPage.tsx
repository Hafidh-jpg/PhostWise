import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePostwise } from '../context/PostwiseContext';
import { EditorialCalendar } from '../components/EditorialCalendar';
import { ScrollSection } from '../components/ScrollReveal';

export function CalendarPage() {
  const { t } = usePostwise();
  const [showCalendarIntro, setShowCalendarIntro] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowCalendarIntro(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, []);

  const glassPanel =
    'rounded-3xl bg-white/85 dark:bg-[#1A202C]/78 backdrop-blur-xl border border-[#2C5282]/16 dark:border-white/10 shadow-sm dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)]';

  return (
    <AnimatePresence mode="wait">
      {showCalendarIntro ? (
        <motion.div
          key="calendar-tear-intro"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={`min-h-[440px] ${glassPanel} flex flex-col items-center justify-center p-8`}
        >
          <div className="relative w-36 h-40 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-[#2C5282]/20 dark:bg-[#D69E2E]/20 blur-2xl" />

            <div className="relative w-32 h-36 rounded-2xl bg-white dark:bg-[#1A202C] border border-[#2C5282]/25 dark:border-white/15 shadow-xl overflow-visible">
              <div className="absolute -top-2.5 inset-x-0 flex justify-around px-6 z-30 pointer-events-none">
                <span className="w-2.5 h-5 rounded-full bg-[#D69E2E] border-2 border-[#1A202C] dark:border-[#141A24]" />
                <span className="w-2.5 h-5 rounded-full bg-[#D69E2E] border-2 border-[#1A202C] dark:border-[#141A24]" />
              </div>

              <div className="h-9 rounded-t-2xl bg-gradient-to-r from-[#1A202C] to-[#2C5282] flex items-center justify-center pt-1">
                <span className="text-[10px] font-bold tracking-widest text-[#F0F4F8] uppercase">
                  {t.calendar.months[10].slice(0, 3)} 2026
                </span>
              </div>

              <div className="h-[calc(100%-2.25rem)] flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold font-display tabular-nums text-[#2C5282] dark:text-[#F6C453]">
                  25
                </span>
                <span className="text-[10px] font-semibold text-[#4A5568] dark:text-[#F0F4F8]/60 mt-0.5">
                  {t.calendar.weekdays[2]}
                </span>
              </div>

              <div className="absolute top-9 inset-x-0 border-t-2 border-dashed border-[#2C5282]/30 dark:border-white/25 z-20" />

              <motion.div
                initial={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
                animate={{
                  y: [0, 6, 56],
                  x: [0, 5, 22],
                  rotate: [0, -7, 18],
                  opacity: [1, 1, 0],
                }}
                transition={{
                  duration: 0.68,
                  delay: 0.08,
                  times: [0, 0.25, 1],
                  ease: [0.32, 0, 0.67, 0],
                }}
                style={{ transformOrigin: 'top right' }}
                className="absolute top-9 inset-x-0 bottom-0 rounded-b-2xl bg-[#F0F4F8] dark:bg-[#232B3B] border-x border-b border-[#2C5282]/25 dark:border-white/20 shadow-lg flex flex-col items-center justify-center z-20"
              >
                <div className="absolute top-0 inset-x-0 h-1.5 border-b border-dashed border-[#2C5282]/30 dark:border-white/20" />
                <span className="text-4xl font-extrabold font-display tabular-nums text-[#1A202C] dark:text-[#F0F4F8]">
                  24
                </span>
                <span className="text-[10px] font-semibold text-[#4A5568] dark:text-[#F0F4F8]/65 mt-0.5">
                  {t.calendar.weekdays[1]}
                </span>
              </motion.div>
            </div>
          </div>

          <p className="mt-5 text-sm font-semibold tracking-wide text-[#1A202C] dark:text-[#F0F4F8]">
            {t.calendar.loadingTitle}
          </p>
          <p className="mt-1 text-xs text-[#4A5568] dark:text-[#F0F4F8]/60">
            {t.calendar.loadingSub}
          </p>
        </motion.div>
      ) : (
        <motion.div
          key="calendar-content"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <ScrollSection>
            <EditorialCalendar />
          </ScrollSection>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
