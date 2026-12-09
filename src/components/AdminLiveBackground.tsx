import {motion} from 'motion/react';

/**
 * Live ambient architectural backdrop shared across Login, Main Admin, and Copy Admin.
 * Adapts smoothly to Cream Light Mode and Obsidian Dark Mode.
 */
export function AdminLiveBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Subtle drifting architectural grid */}
      <div className="absolute inset-0 admin-live-grid opacity-[0.42] dark:opacity-[0.22]" />

      {/* Ambient warm cream / amber light orbs */}
      <motion.div
        animate={{
          x: [0, 38, -22, 0],
          y: [0, -28, 22, 0],
          scale: [1, 1.09, 0.96, 1],
        }}
        transition={{duration: 16, repeat: Infinity, ease: 'easeInOut'}}
        className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-amber-200/45 dark:bg-amber-700/15 blur-3xl will-change-transform"
      />

      <motion.div
        animate={{
          x: [0, -44, 24, 0],
          y: [0, 32, -18, 0],
          scale: [1, 0.94, 1.08, 1],
        }}
        transition={{duration: 20, repeat: Infinity, ease: 'easeInOut'}}
        className="absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full bg-stone-300/50 dark:bg-stone-700/20 blur-3xl will-change-transform"
      />

      <motion.div
        animate={{
          x: [0, 26, -30, 0],
          y: [0, 18, -24, 0],
          opacity: [0.28, 0.48, 0.28],
        }}
        transition={{duration: 13, repeat: Infinity, ease: 'easeInOut'}}
        className="hidden md:block absolute top-1/3 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full bg-orange-200/30 dark:bg-amber-900/10 blur-3xl will-change-transform"
      />

      {/* Subtle architectural diagonal light beam */}
      <motion.div
        animate={{
          opacity: [0.15, 0.35, 0.15],
          x: ['-12%', '14%', '-12%'],
        }}
        transition={{duration: 14, repeat: Infinity, ease: 'easeInOut'}}
        className="absolute inset-y-0 left-1/4 w-48 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 dark:via-amber-200/5 to-transparent blur-2xl"
      />
    </div>
  );
}
