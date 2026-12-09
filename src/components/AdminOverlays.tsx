import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {AlertTriangle, Check, Home, X} from 'lucide-react';
import {AnimatedCheckIcon} from './ThemeMotionPrimitives';

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RipplePoint {
  id: number;
  x: number;
  y: number;
}

export function TactileClickButton({
  onClick,
  type = 'button',
  disabled,
  title,
  className = '',
  children,
}: {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [ripples, setRipples] = useState<RipplePoint[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), {id, x, y}]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 550);
    onClick?.(e);
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      title={title}
      onClick={handleClick}
      whileHover={{y: -1}}
      whileTap={{scale: 0.96, y: 1}}
      transition={{type: 'spring', stiffness: 450, damping: 28}}
      className={`relative overflow-hidden select-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          style={{left: r.x, top: r.y}}
          className="pointer-events-none absolute w-24 h-24 rounded-full bg-current opacity-15 animate-click-ripple"
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}

/**
 * Premium 3D Perspective Reload Overlay
 */
export function Reload3DOverlay({visible}: {visible: boolean}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.22}}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#F4EFE6]/80 dark:bg-[#121110]/85 backdrop-blur-md"
        >
          <motion.div
            initial={{opacity: 0, scale: 0.88, rotateX: 16}}
            animate={{opacity: 1, scale: 1, rotateX: 0}}
            exit={{opacity: 0, scale: 0.94, rotateX: -10}}
            transition={{duration: 0.4, ease: LUXURY_EASE}}
            className="perspective-stage flex flex-col items-center gap-5 p-8 rounded-3xl bg-[#FFFDF8] dark:bg-[#1E1B18] border border-[#E5DDD0] dark:border-[#332E29] tactile-cream-card"
          >
            {/* 3D Rotating Architectural Emblem */}
            <div className="perspective-stage w-20 h-20 flex items-center justify-center">
              <div className="relative w-16 h-16 animate-orbit-3d">
                {/* Front Face */}
                <div
                  style={{transform: 'translateZ(20px)'}}
                  className="absolute inset-0 rounded-2xl bg-[#1C1917] dark:bg-[#EFE8DC] text-[#FAF7F2] dark:text-[#171412] flex items-center justify-center shadow-lg border border-amber-500/30"
                >
                  <Home className="w-7 h-7" />
                </div>
                {/* Back Face */}
                <div
                  style={{transform: 'rotateY(180deg) translateZ(20px)'}}
                  className="absolute inset-0 rounded-2xl bg-amber-700 dark:bg-amber-400 text-white dark:text-stone-950 flex items-center justify-center shadow-lg"
                >
                  <Check className="w-7 h-7" />
                </div>
              </div>
            </div>

            <div className="text-center space-y-2">
              <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                Refreshing Workspace
              </div>
              <div className="w-40 h-1.5 rounded-full bg-[#E8E0D2] dark:bg-[#2F2A25] overflow-hidden">
                <motion.div
                  initial={{x: '-100%'}}
                  animate={{x: '100%'}}
                  transition={{duration: 0.85, repeat: Infinity, ease: 'easeInOut'}}
                  className="w-1/2 h-full rounded-full bg-[#1C1917] dark:bg-[#EFE8DC]"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Full-page 3D Architectural Loader for Initial Page Load & Browser Reload
 */
export function BrandPageLoader({
  label = 'Loading LeaseFlow Studio',
  subtitle = 'Preparing workspace...',
  compact = false,
}: {
  label?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.28}}
      className={
        compact
          ? 'w-full py-14 flex items-center justify-center'
          : 'relative min-h-screen w-full bg-[#F4EFE6] dark:bg-[#121110] flex items-center justify-center p-6 overflow-hidden'
      }
    >
      {!compact && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute inset-0 admin-live-grid opacity-55" />
          <motion.div
            animate={{scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35]}}
            transition={{duration: 4.5, repeat: Infinity, ease: 'easeInOut'}}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] rounded-full bg-amber-300/20 dark:bg-amber-600/10 blur-3xl"
          />
        </div>
      )}

      <motion.div
        initial={{opacity: 0, y: 16, scale: 0.94, rotateX: 12}}
        animate={{opacity: 1, y: 0, scale: 1, rotateX: 0}}
        transition={{duration: 0.45, ease: LUXURY_EASE}}
        className="relative z-10 perspective-stage flex flex-col items-center gap-5 px-9 py-8 rounded-3xl bg-[#FFFDF8]/95 dark:bg-[#1E1B18]/95 backdrop-blur-md border border-[#E5DDD0] dark:border-[#332E29] tactile-cream-card"
      >
        <div className="perspective-stage w-20 h-20 flex items-center justify-center">
          <div className="relative w-16 h-16 animate-orbit-3d">
            <div
              style={{transform: 'translateZ(20px)'}}
              className="absolute inset-0 rounded-2xl bg-[#1C1917] dark:bg-[#EFE8DC] text-[#FAF7F2] dark:text-[#171412] flex items-center justify-center shadow-lg border border-amber-500/30"
            >
              <Home className="w-7 h-7" />
            </div>
            <div
              style={{transform: 'rotateY(180deg) translateZ(20px)'}}
              className="absolute inset-0 rounded-2xl bg-amber-700 dark:bg-amber-400 text-white dark:text-stone-950 flex items-center justify-center shadow-lg"
            >
              <Check className="w-7 h-7" />
            </div>
          </div>
        </div>

        <div className="text-center space-y-2">
          <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
            {label}
          </div>
          <div className="text-xs text-[#78716C] dark:text-[#A8A29E]">{subtitle}</div>
          <div className="mx-auto w-44 h-1.5 rounded-full bg-[#E8E0D2] dark:bg-[#2F2A25] overflow-hidden pt-0">
            <motion.div
              initial={{x: '-100%'}}
              animate={{x: '100%'}}
              transition={{duration: 0.9, repeat: Infinity, ease: 'easeInOut'}}
              className="w-1/2 h-full rounded-full bg-[#1C1917] dark:bg-[#EFE8DC]"
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Tactile Delete / Action Confirmation Popup
 */
export function AdminConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2}}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 18}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.94, y: 12}}
            transition={{type: 'spring', stiffness: 320, damping: 26}}
            className="w-full max-w-sm rounded-2xl bg-[#FFFDF8] dark:bg-[#1E1B18] border border-[#E5DDD0] dark:border-[#332E29] tactile-cream-card p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F5F0E6]">
                  {title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">{message}</p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <TactileClickButton
                onClick={onCancel}
                className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-[#F4EFE6] dark:bg-[#292521] text-[#1C1917] dark:text-[#F5F0E6] border border-[#DDD3C2] dark:border-[#38332E]"
              >
                <span>Cancel</span>
              </TactileClickButton>
              <TactileClickButton
                onClick={onConfirm}
                className="px-4 py-2 min-h-[38px] text-xs font-semibold rounded-xl bg-red-700 hover:bg-red-800 text-white tactile-btn"
              >
                <span>{confirmLabel}</span>
              </TactileClickButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Smooth Confirmation Popup Notification (Save, Copy, Reload)
 */
export function AdminSuccessPopup({
  popup,
  onClose,
}: {
  popup: {title: string; subtitle?: string} | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {popup && (
        <motion.div
          initial={{opacity: 0, y: 24, scale: 0.94}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 16, scale: 0.95}}
          transition={{type: 'spring', stiffness: 360, damping: 26}}
          className="fixed bottom-5 right-5 z-50 max-w-xs w-full sm:w-auto"
        >
          <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#1E1B18] border border-[#E5DDD0] dark:border-[#332E29] tactile-cream-card">
            <span className="w-9 h-9 rounded-xl bg-emerald-800 dark:bg-emerald-500 text-white dark:text-stone-950 flex items-center justify-center shrink-0">
              <AnimatedCheckIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0 pr-2">
              <div className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E6] truncate">
                {popup.title}
              </div>
              {popup.subtitle && (
                <div className="text-xs text-[#78716C] dark:text-[#A8A29E] truncate">
                  {popup.subtitle}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F5F0E6] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
