import React from 'react';

interface PostwiseLogoProps {
  variant?: 'auto' | 'dark';
  className?: string;
}

export function PostwiseLogo({
  variant = 'auto',
  className = 'h-5 sm:h-6 w-auto',
}: PostwiseLogoProps) {
  if (variant === 'dark') {
    return (
      <img
        src="/assets/aistudio/postwise-logo-dark.png"
        alt="POSTWISE"
        className={`${className} object-contain select-none pointer-events-none`}
      />
    );
  }

  return (
    <>
      <img
        src="/assets/aistudio/postwise-logo-light.png"
        alt="POSTWISE"
        className={`${className} object-contain select-none pointer-events-none dark:hidden`}
      />
      <img
        src="/assets/aistudio/postwise-logo-dark.png"
        alt="POSTWISE"
        className={`${className} object-contain select-none pointer-events-none hidden dark:block`}
      />
    </>
  );
}
