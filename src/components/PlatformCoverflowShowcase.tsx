import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, Upload } from 'lucide-react';
import type { Platform } from '../types';

export type ShowcasePlatformChoice = Platform | 'All';

interface ShowcaseCardMeta {
  id: ShowcasePlatformChoice;
  displayTitle: string;
  badgeText: string;
  cardBg: string;
  ambientGlow: string;
  ringColor: string;
  iconBg: string;
  accentHex: string;
}

const SHOWCASE_CARDS: ShowcaseCardMeta[] = [
  {
    id: 'LinkedIn',
    displayTitle: 'LINKEDIN',
    badgeText: 'Executive PR',
    cardBg:
      'from-[#0B1D36] via-[#102F59] to-[#081221]',
    ambientGlow:
      'radial-gradient(circle at 50% 35%, rgba(10, 102, 194, 0.52), rgba(11, 18, 32, 0.92) 70%)',
    ringColor: 'border-[#63B3ED]/45 group-hover/icon:border-[#90CDF4]',
    iconBg: 'bg-gradient-to-br from-[#0A66C2] to-[#004182]',
    accentHex: '#63B3ED',
  },
  {
    id: 'TikTok',
    displayTitle: 'TIKTOK',
    badgeText: 'Short Reels',
    cardBg:
      'from-[#11131C] via-[#1C1226] to-[#0B0D14]',
    ambientGlow:
      'radial-gradient(circle at 50% 35%, rgba(37, 244, 238, 0.34), rgba(254, 44, 85, 0.22) 40%, rgba(10, 12, 20, 0.95) 72%)',
    ringColor: 'border-[#25F4EE]/45 group-hover/icon:border-[#FE2C55]',
    iconBg: 'bg-gradient-to-br from-[#161823] via-[#1F2233] to-[#0A0B10]',
    accentHex: '#25F4EE',
  },
  {
    id: 'Instagram',
    displayTitle: 'INSTAGRAM',
    badgeText: 'Visual Story',
    cardBg:
      'from-[#2D142C] via-[#511845] to-[#1A0D1C]',
    ambientGlow:
      'radial-gradient(circle at 50% 35%, rgba(225, 48, 108, 0.48), rgba(247, 119, 55, 0.24) 42%, rgba(15, 16, 26, 0.95) 74%)',
    ringColor: 'border-[#F77737]/50 group-hover/icon:border-[#FCAF45]',
    iconBg:
      'bg-gradient-to-tr from-[#FCAF45] via-[#E1306C] to-[#833AB4]',
    accentHex: '#FCAF45',
  },
  {
    id: 'Facebook',
    displayTitle: 'FACEBOOK',
    badgeText: 'Community Hub',
    cardBg:
      'from-[#0D2149] via-[#163B7A] to-[#09132B]',
    ambientGlow:
      'radial-gradient(circle at 50% 35%, rgba(24, 119, 242, 0.5), rgba(9, 19, 43, 0.94) 72%)',
    ringColor: 'border-[#60A5FA]/45 group-hover/icon:border-[#93C5FD]',
    iconBg: 'bg-gradient-to-br from-[#1877F2] to-[#0E54B5]',
    accentHex: '#60A5FA',
  },
  {
    id: 'All',
    displayTitle: 'ALL CHANNELS',
    badgeText: 'Multi-Platform',
    cardBg:
      'from-[#1A202C] via-[#2C5282] to-[#111827]',
    ambientGlow:
      'radial-gradient(circle at 50% 35%, rgba(214, 158, 46, 0.42), rgba(44, 82, 130, 0.35) 45%, rgba(14, 19, 30, 0.96) 75%)',
    ringColor: 'border-[#D69E2E]/55 group-hover/icon:border-[#F6C453]',
    iconBg: 'bg-gradient-to-br from-[#2C5282] via-[#1E3A5F] to-[#D69E2E]',
    accentHex: '#F6C453',
  },
];

function PlatformBrandIcon({
  platform,
  className = 'w-12 h-12',
}: {
  platform: ShowcasePlatformChoice;
  className?: string;
}) {
  switch (platform) {
    case 'Instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="2.75"
            y="2.75"
            width="18.5"
            height="18.5"
            rx="5.5"
            stroke="white"
            strokeWidth="2.1"
          />
          <circle cx="12" cy="12" r="4.2" stroke="white" strokeWidth="2.1" />
          <circle cx="17.4" cy="6.6" r="1.25" fill="white" />
        </svg>
      );
    case 'TikTok':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M14.7 3.5v10.2a3.7 3.7 0 1 1-2.6-3.53"
            stroke="#25F4EE"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="translate(-0.7, -0.4)"
          />
          <path
            d="M14.7 3.5c.45 2.4 2.15 4.2 4.55 4.6"
            stroke="#FE2C55"
            strokeWidth="2.3"
            strokeLinecap="round"
            transform="translate(0.7, 0.4)"
          />
          <path
            d="M14.7 3.5v10.2a3.7 3.7 0 1 1-2.6-3.53M14.7 3.5c.45 2.4 2.15 4.2 4.55 4.6"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'LinkedIn':
      return (
        <svg viewBox="0 0 24 24" fill="white" className={className} aria-hidden="true">
          <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
        </svg>
      );
    case 'Facebook':
      return (
        <svg viewBox="0 0 24 24" fill="white" className={className} aria-hidden="true">
          <path d="M14.2 20.5v-7.55h2.53l.38-2.94h-2.91V8.13c0-.85.24-1.43 1.46-1.43h1.56V4.07c-.27-.04-1.2-.12-2.28-.12-2.26 0-3.8 1.38-3.8 3.91v2.15H8.6v2.94h2.54v7.55h3.06Z" />
        </svg>
      );
    case 'All':
      return <Film className={className} stroke="white" strokeWidth={1.9} />;
  }
}

interface PlatformCoverflowShowcaseProps {
  platformCounts: Record<ShowcasePlatformChoice, number>;
  title: string;
  openGalleryLabel: string;
  clickIconHint: string;
  uploadHereLabel: string;
  platformSubtitles: Record<ShowcasePlatformChoice, string>;
  onSelectPlatformToUpload: (platform: ShowcasePlatformChoice) => void;
  onOpenGalleryView: () => void;
}

export function PlatformCoverflowShowcase({
  platformCounts,
  title,
  openGalleryLabel,
  clickIconHint,
  uploadHereLabel,
  platformSubtitles,
  onSelectPlatformToUpload,
  onOpenGalleryView,
}: PlatformCoverflowShowcaseProps) {
  // Start centered on Instagram (index 2) so 2 cards fan on left and 2 on right
  const [activeIndex, setActiveIndex] = useState(2);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const stepPrev = () => {
    setActiveIndex((prev) => (prev - 1 + SHOWCASE_CARDS.length) % SHOWCASE_CARDS.length);
  };

  const stepNext = () => {
    setActiveIndex((prev) => (prev + 1) % SHOWCASE_CARDS.length);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') stepPrev();
      if (e.key === 'ArrowRight') stepNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeCard = SHOWCASE_CARDS[activeIndex];
  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const step1X = isMobile ? 115 : isTablet ? 165 : 210;
  const step2X = isMobile ? 198 : isTablet ? 290 : 375;

  const getOffset = (idx: number) => {
    const len = SHOWCASE_CARDS.length;
    let diff = (idx - activeIndex + len) % len;
    if (diff > Math.floor(len / 2)) diff -= len;
    return diff; // -2, -1, 0, 1, 2
  };

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-3xl overflow-hidden bg-[#0E131D] text-white border border-[#2C5282]/40 shadow-[0_24px_64px_rgba(11,17,28,0.65)] min-h-[520px] sm:min-h-[600px] flex flex-col justify-between select-none"
    >
      {/* Dynamic Atmospheric Blurred Backdrop matching Active Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`backdrop-${activeCard.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          style={{ background: activeCard.ambientGlow }}
          className="pointer-events-none absolute inset-0"
        />
      </AnimatePresence>

      {/* Subtle architectural dark grid / vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(8,11,18,0.86)_100%)]"
      />

      {/* Top Showcase Bar (inspired by video header) */}
      <div className="relative z-30 flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-8 pt-4 sm:pt-5 pb-3 border-b border-white/10 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 flex-1 min-w-[160px]">
          <span className="font-display text-sm sm:text-base font-extrabold tracking-wide text-white break-words">
            {title}
          </span>
          <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-md bg-white/10 text-[11px] font-mono tabular-nums text-[#F6C453] shrink-0">
            {activeCard.id === 'All' ? 'All' : activeCard.id} ·{' '}
            {platformCounts[activeCard.id]} Video
          </span>
        </div>

        {/* Platform Quick Tabs */}
        <div className="hidden md:flex items-center gap-5 text-xs font-semibold uppercase tracking-wider text-white/75">
          {SHOWCASE_CARDS.map((card, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative py-1.5 transition-colors hover:text-white ${
                  isActive ? 'text-white' : ''
                }`}
              >
                {card.id === 'All' ? 'All Channels' : card.id}
                {isActive && (
                  <motion.span
                    layoutId="coverflow-top-underline"
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#D69E2E]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenGalleryView}
          className="h-9 inline-flex items-center gap-1.5 px-4 rounded-full bg-[#D69E2E] hover:bg-[#B7791F] text-[#1A202C] text-xs font-extrabold tracking-wide shadow-lg shadow-[#D69E2E]/25 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>{openGalleryLabel}</span>
        </button>
      </div>

      {/* Main 3D Perspective Coverflow Stage */}
      <div
        className="relative z-20 flex-1 flex items-center justify-center px-3 sm:px-12 py-8 overflow-hidden"
        style={{ perspective: '1350px' }}
      >
        {/* Left Navigation Arrow */}
        <button
          type="button"
          onClick={stepPrev}
          aria-label="Previous platform"
          className="absolute left-2 sm:left-6 z-40 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/12 hover:bg-white/24 border border-white/20 backdrop-blur-md flex items-center justify-center text-white transition-all duration-200 hover:scale-110 active:scale-95 shadow-lg"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* 5-Card 3D Fan */}
        <div
          className="relative w-full h-[365px] sm:h-[415px] flex items-center justify-center"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {SHOWCASE_CARDS.map((card, idx) => {
            const offset = getOffset(idx);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;

            const translateX =
              offset === 0
                ? 0
                : absOffset === 1
                ? offset * step1X
                : Math.sign(offset) * step2X;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.82 : 0.66;
            const rotateY = isCenter ? 0 : offset * -14;
            const zIndex = isCenter ? 30 : absOffset === 1 ? 20 : 10;
            const opacity = isCenter ? 1 : absOffset === 1 ? 0.88 : 0.58;
            const blurPx = isCenter ? 0 : absOffset === 1 ? 0.5 : 1.5;

            return (
              <motion.div
                key={card.id}
                onClick={() => {
                  if (isCenter) {
                    onSelectPlatformToUpload(card.id);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                initial={false}
                animate={{
                  x: translateX,
                  scale,
                  rotateY,
                  opacity,
                  zIndex,
                }}
                transition={{
                  duration: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{
                  zIndex,
                  filter: `blur(${blurPx}px)`,
                  transformStyle: 'preserve-3d',
                }}
                whileHover={
                  isCenter
                    ? { scale: 1.03, y: -4 }
                    : { scale: scale + 0.04, opacity: 0.96 }
                }
                className={`absolute w-[220px] sm:w-[265px] h-[325px] sm:h-[385px] rounded-2xl overflow-hidden cursor-pointer border transition-colors bg-gradient-to-b ${
                  card.cardBg
                } ${
                  isCenter
                    ? 'border-white/35 shadow-[0_28px_70px_rgba(0,0,0,0.75)]'
                    : 'border-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.6)]'
                }`}
              >
                {/* Atmospheric Decorative Backdrop inside Card (replaces mountain photo) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-65"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.14), transparent 50%), radial-gradient(circle at 80% 82%, rgba(255,255,255,0.08), transparent 45%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                />

                {/* Top badge */}
                <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75 truncate">
                    {card.badgeText}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tabular-nums text-[#F6C453] shrink-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: card.accentHex }}
                    />
                    {platformCounts[card.id]} Video
                  </span>
                </div>

                {/* Clickable Platform Icon (Redirects Directly to Upload View) */}
                <div className="relative z-20 flex flex-col items-center justify-center px-4 sm:px-5 pt-5 sm:pt-7 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPlatformToUpload(card.id);
                    }}
                    title={`${uploadHereLabel} · ${card.displayTitle}`}
                    aria-label={`${uploadHereLabel} · ${card.displayTitle}`}
                    className={`group/icon relative w-18 h-18 sm:w-24 sm:h-24 rounded-3xl border-2 ${card.ringColor} ${card.iconBg} flex items-center justify-center shadow-[0_16px_38px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-110 active:scale-95`}
                  >
                    <PlatformBrandIcon
                      platform={card.id}
                      className="w-9 h-9 sm:w-12 sm:h-12 transition-transform duration-300 group-hover/icon:scale-110"
                    />
                    <span className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-[#D69E2E] text-[#1A202C] flex items-center justify-center shadow-md border-2 border-[#0E131D] group-hover/icon:scale-110 transition-transform">
                      <Upload className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  {/* Center Card Hero Typography (Animated on Active Change) */}
                  <AnimatePresence mode="wait">
                    {isCenter ? (
                      <motion.div
                        key={`center-copy-${card.id}`}
                        initial={{ opacity: 0, y: 12, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.96 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-4 sm:mt-5 space-y-2 w-full max-w-full"
                      >
                        <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-wide leading-tight text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.75)] break-words">
                          {card.displayTitle}
                        </h2>
                        <p className="text-[11px] sm:text-xs text-white/85 leading-relaxed max-w-[188px] sm:max-w-[220px] mx-auto line-clamp-2 break-words">
                          {platformSubtitles[card.id]}
                        </p>
                        <div className="pt-1 w-full flex justify-center">
                          <span className="min-h-[30px] max-w-full inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-[#D69E2E] hover:text-[#1A202C] border border-white/25 text-[11px] font-bold tracking-wide leading-tight text-center transition-colors">
                            <Upload className="w-3 h-3 shrink-0" />
                            <span className="break-words">{uploadHereLabel}</span>
                          </span>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`side-copy-${card.id}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.85 }}
                        className="mt-5 w-full max-w-full px-1"
                      >
                        <span className="block font-display text-sm sm:text-lg font-bold tracking-wider text-white/80 break-words text-center">
                          {card.displayTitle}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Right Navigation Arrow */}
        <button
          type="button"
          onClick={stepNext}
          aria-label="Next platform"
          className="absolute right-2 sm:right-6 z-40 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white/12 hover:bg-white/24 border border-white/20 backdrop-blur-md flex items-center justify-center text-white transition-all duration-200 hover:scale-110 active:scale-95 shadow-lg"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Indicator Dots & Hint */}
      <div className="relative z-30 px-6 pb-5 pt-2 flex flex-col items-center gap-2.5 text-center">
        <div className="flex items-center gap-2">
          {SHOWCASE_CARDS.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={card.displayTitle}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === activeIndex
                  ? 'w-7 bg-[#D69E2E]'
                  : 'w-2 bg-white/30 hover:bg-white/55'
              }`}
            />
          ))}
        </div>
        <p className="text-xs text-white/75">{clickIconHint}</p>
      </div>
    </motion.section>
  );
}
