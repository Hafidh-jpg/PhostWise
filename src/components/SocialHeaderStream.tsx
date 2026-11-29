import React from 'react';
import { motion } from 'motion/react';

function TikTokLogo() {
  return (
    <div
      className="opacity-50 shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-11 h-11 sm:w-14 sm:h-14 overflow-visible">
        <path
          d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
          fill="#25F4EE"
          transform="translate(-0.9, -0.9)"
        />
        <path
          d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
          fill="#FE2C55"
          transform="translate(0.9, 0.9)"
        />
        <path
          d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
          className="fill-[#140F24] dark:fill-white"
        />
      </svg>
    </div>
  );
}

function YouTubeLogo() {
  return (
    <div
      className="opacity-50 shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-12 h-12 sm:w-16 sm:h-16">
        <path
          d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
          fill="#FF0000"
        />
        <path
          d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

function InstagramLogo() {
  return (
    <div
      className="opacity-50 shrink-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-11 h-11 sm:w-14 sm:h-14">
        <rect
          x="2"
          y="2"
          width="20"
          height="20"
          rx="6"
          fill="url(#postwise-ig-stream-grad)"
        />
        <rect
          x="5.2"
          y="5.2"
          width="13.6"
          height="13.6"
          rx="4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
        />
        <circle
          cx="12"
          cy="12"
          r="3.2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.8"
        />
        <circle cx="16.3" cy="7.7" r="1.05" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

const SEQUENCE_COUNT = 8;

function LogoSequenceRow() {
  return (
    <div className="flex items-center gap-12 sm:gap-16 pr-12 sm:pr-16 shrink-0">
      {Array.from({ length: SEQUENCE_COUNT }, (_, idx) => (
        <React.Fragment key={idx}>
          <TikTokLogo />
          <YouTubeLogo />
          <InstagramLogo />
        </React.Fragment>
      ))}
    </div>
  );
}

export function SocialHeaderStream() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none relative w-full overflow-hidden py-2 sm:py-3 flex items-center z-0"
    >
      {/* Shared SVG Gradient Definition for Instagram */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient
            id="postwise-ig-stream-grad"
            x1="0%"
            y1="100%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="#F58529" />
            <stop offset="35%" stopColor="#DD2A7B" />
            <stop offset="70%" stopColor="#8134AF" />
            <stop offset="100%" stopColor="#515BD4" />
          </linearGradient>
        </defs>
      </svg>

      {/* Seamless Right-to-Left Infinite Stream Filling Page Width Below Search */}
      <motion.div
        className="flex w-max items-center will-change-transform"
        initial={{ x: '0%' }}
        animate={{ x: '-50%' }}
        transition={{
          duration: 32,
          repeat: Infinity,
          ease: 'linear',
        }}
      >
        <LogoSequenceRow />
        <LogoSequenceRow />
      </motion.div>
    </div>
  );
}
