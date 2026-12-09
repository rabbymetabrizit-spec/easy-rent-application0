import React, {useEffect, useState} from 'react';
import {AnimatePresence, motion, type TargetAndTransition} from 'motion/react';
import type {
  BoxMotionVariant,
  ButtonEffectMode,
  ClickEffectMode,
  LiveTextMode,
  ThemeDefinition,
} from '../themes/themes';

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function getBoxMotionProps(variant: BoxMotionVariant, delay = 0) {
  switch (variant) {
    case 'scale-fade':
      return {
        initial: {opacity: 0, scale: 0.965, y: 10},
        animate: {opacity: 1, scale: 1, y: 0},
        transition: {duration: 0.55, delay, ease: LUXURY_EASE},
      };
    case 'slide-left':
      return {
        initial: {opacity: 0, x: 24},
        animate: {opacity: 1, x: 0},
        transition: {duration: 0.52, delay, ease: LUXURY_EASE},
      };
    case 'slide-right':
      return {
        initial: {opacity: 0, x: -24},
        animate: {opacity: 1, x: 0},
        transition: {duration: 0.52, delay, ease: LUXURY_EASE},
      };
    case 'curtain':
      return {
        initial: {opacity: 0, y: 18, filter: 'blur(6px)'},
        animate: {opacity: 1, y: 0, filter: 'blur(0px)'},
        transition: {duration: 0.58, delay, ease: LUXURY_EASE},
      };
    case 'spring-drop':
      return {
        initial: {opacity: 0, y: -16},
        animate: {opacity: 1, y: 0},
        transition: {type: 'spring' as const, stiffness: 220, damping: 24, delay},
      };
    case 'snap-grid':
      return {
        initial: {opacity: 0, y: 14, x: -6},
        animate: {opacity: 1, y: 0, x: 0},
        transition: {duration: 0.36, delay, ease: LUXURY_EASE},
      };
    case 'float-in':
      return {
        initial: {opacity: 0, y: 24, scale: 0.985},
        animate: {opacity: 1, y: 0, scale: 1},
        transition: {duration: 0.62, delay, ease: LUXURY_EASE},
      };
    case 'tilt-rise':
      return {
        initial: {opacity: 0, y: 20, rotate: -0.6},
        animate: {opacity: 1, y: 0, rotate: 0},
        transition: {duration: 0.55, delay, ease: LUXURY_EASE},
      };
    case 'cascade':
      return {
        initial: {opacity: 0, y: 16},
        animate: {opacity: 1, y: 0},
        transition: {duration: 0.44, delay, ease: LUXURY_EASE},
      };
    case 'rise':
    default:
      return {
        initial: {opacity: 0, y: 20},
        animate: {opacity: 1, y: 0},
        transition: {duration: 0.5, delay, ease: LUXURY_EASE},
      };
  }
}

export function ScrollSlideSection({
  children,
  direction,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  direction: ThemeDefinition['scrollDirection'];
  delay?: number;
  className?: string;
}) {
  const initial =
    direction === 'horizontal-left'
      ? {opacity: 0, x: 20}
      : direction === 'horizontal-right'
        ? {opacity: 0, x: -20}
        : direction === 'zoom'
          ? {opacity: 0, scale: 0.975, y: 8}
          : {opacity: 0, y: 18};

  return (
    <motion.div
      initial={initial}
      whileInView={{opacity: 1, x: 0, y: 0, scale: 1}}
      viewport={{once: true, amount: 0.1}}
      transition={{duration: 0.48, delay, ease: LUXURY_EASE}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function LiveAnimatedText({
  phrases,
  mode,
  className = '',
}: {
  phrases: string[];
  mode: LiveTextMode;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    setIndex(0);
    setTypedCount(0);
  }, [phrases]);

  const currentPhrase = phrases[index % phrases.length] || '';

  useEffect(() => {
    if (mode !== 'typewriter') {
      const timer = window.setInterval(() => {
        setIndex((prev) => (prev + 1) % phrases.length);
      }, 3600);
      return () => window.clearInterval(timer);
    }

    if (typedCount < currentPhrase.length) {
      const step = window.setTimeout(() => {
        setTypedCount((c) => c + 1);
      }, 24);
      return () => window.clearTimeout(step);
    }

    const pause = window.setTimeout(() => {
      setTypedCount(0);
      setIndex((prev) => (prev + 1) % phrases.length);
    }, 2400);
    return () => window.clearTimeout(pause);
  }, [mode, phrases.length, currentPhrase, typedCount]);

  if (mode === 'typewriter') {
    return (
      <div className={`min-h-[1.5rem] flex items-center ${className}`}>
        <span>
          {currentPhrase.slice(0, typedCount)}
          <span className="inline-block w-[2px] h-[1em] align-middle ml-0.5 bg-current opacity-80 animate-pulse" />
        </span>
      </div>
    );
  }

  const variants: Record<
    Exclude<LiveTextMode, 'typewriter'>,
    {initial: TargetAndTransition; animate: TargetAndTransition; exit: TargetAndTransition}
  > = {
    'slide-up': {
      initial: {opacity: 0, y: 12},
      animate: {opacity: 1, y: 0},
      exit: {opacity: 0, y: -12},
    },
    'fade-blur': {
      initial: {opacity: 0, filter: 'blur(5px)'},
      animate: {opacity: 1, filter: 'blur(0px)'},
      exit: {opacity: 0, filter: 'blur(5px)'},
    },
    'ticker-scroll': {
      initial: {opacity: 0, x: 20},
      animate: {opacity: 1, x: 0},
      exit: {opacity: 0, x: -20},
    },
    'flip-line': {
      initial: {opacity: 0, y: 10, scale: 0.98},
      animate: {opacity: 1, y: 0, scale: 1},
      exit: {opacity: 0, y: -10, scale: 0.98},
    },
  };

  const activeVariant = variants[mode];

  return (
    <div className={`min-h-[1.5rem] overflow-hidden relative ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={`${index}-${currentPhrase}`}
          initial={activeVariant.initial}
          animate={activeVariant.animate}
          exit={activeVariant.exit}
          transition={{duration: 0.38, ease: LUXURY_EASE}}
        >
          {currentPhrase}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

export function AnimatedClickOption({
  selected,
  onClick,
  clickEffect,
  className = '',
  children,
}: {
  selected: boolean;
  onClick: () => void;
  clickEffect: ClickEffectMode;
  className?: string;
  children: React.ReactNode;
}) {
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const triggerClick = (clientX?: number, clientY?: number, el?: HTMLElement) => {
    if (el) {
      const rect = el.getBoundingClientRect();
      const x = clientX ? clientX - rect.left : rect.width / 2;
      const y = clientY ? clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-2), {id, x, y}]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 550);
    }
    onClick();
  };

  const tapTransition =
    clickEffect === 'spring'
      ? {scale: 0.96}
      : clickEffect === 'snap'
        ? {scale: 0.98, y: 1}
        : {scale: 0.97};

  return (
    <motion.button
      type="button"
      onClick={(e) => triggerClick(e.clientX, e.clientY, e.currentTarget)}
      whileTap={tapTransition}
      whileHover={{y: clickEffect === 'spring' ? -2 : -1}}
      transition={{type: 'spring', stiffness: 420, damping: 28}}
      aria-pressed={selected}
      className={`relative overflow-hidden transition-colors duration-200 select-none ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{left: r.x, top: r.y}}
          className="pointer-events-none absolute w-28 h-28 rounded-full bg-current opacity-15 animate-click-ripple"
        />
      ))}
      {clickEffect === 'glow' && selected && (
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-current opacity-35 animate-pulse-ring" />
      )}
      <span className="relative z-10 w-full block">{children}</span>
    </motion.button>
  );
}

export function AnimatedSubmitButton({
  effect,
  disabled,
  className = '',
  children,
}: {
  effect: ButtonEffectMode;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="submit"
      disabled={disabled}
      whileTap={{scale: effect === 'press' ? 0.965 : 0.98, y: effect === 'press' ? 2 : 0}}
      whileHover={effect === 'lift' ? {y: -2, scale: 1.005} : {scale: 1.003}}
      transition={{type: 'spring', stiffness: 380, damping: 26}}
      className={`relative overflow-hidden cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed select-none ${className}`}
    >
      {effect === 'shimmer' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer-slide"
        />
      )}
      {effect === 'slide-fill' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}

export function AnimatedCheckIcon({className = 'w-6 h-6'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <motion.path
        d="M5 13l4 4L19 7"
        initial={{pathLength: 0, opacity: 0}}
        animate={{pathLength: 1, opacity: 1}}
        transition={{duration: 0.45, delay: 0.14, ease: LUXURY_EASE}}
      />
    </svg>
  );
}
