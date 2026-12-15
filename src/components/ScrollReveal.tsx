import React from 'react';
import { motion } from 'motion/react';

interface ScrollWordsProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
}

export function ScrollWords({
  text,
  className = '',
  delay = 0,
  stagger = 0.05,
}: ScrollWordsProps) {
  const words = text.trim().split(/\s+/);

  return (
    <motion.span
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05, margin: '0px 0px -20px 0px' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {words.map((word, index) => (
        <React.Fragment key={`${word}-${index}`}>
          <motion.span
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.46,
                  ease: [0.16, 1, 0.3, 1],
                },
              },
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </motion.span>
  );
}

interface ScrollStaggerProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delay?: number;
}

export function ScrollStagger({
  children,
  className = '',
  stagger = 0.075,
  delay = 0,
}: ScrollStaggerProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05, margin: '0px 0px -24px 0px' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren: delay,
            staggerChildren: stagger,
          },
        },
      }}
      className={`min-w-0 ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ScrollItemProps {
  children: React.ReactNode;
  className?: string;
}

export function ScrollItem({ children, className = '' }: ScrollItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: {
            duration: 0.52,
            ease: [0.16, 1, 0.3, 1],
          },
        },
      }}
      className={`min-w-0 ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface ScrollSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function ScrollSection({
  children,
  className = '',
  delay = 0,
}: ScrollSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05, margin: '0px 0px -24px 0px' }}
      transition={{
        duration: 0.54,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`min-w-0 ${className}`}
    >
      {children}
    </motion.div>
  );
}
