'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const INTRO_SESSION_KEY = 'phiro_cinematic_intro_seen';
const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const TEXT_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function CinematicIntro() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const triggerIntro = useCallback(() => {
    setProgress(0);
    setVisible(true);
  }, []);

  // Decide on mount whether to play the cinematic intro (respects reduced motion & ?autostart=1)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (!autostart && !reducedMotion && !alreadySeen) {
      const startTimer = window.setTimeout(() => {
        triggerIntro();
      }, 0);
      return () => window.clearTimeout(startTimer);
    }
  }, [triggerIntro]);

  // Listen for "Replay Intro" custom event from footer
  useEffect(() => {
    const onReplay = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      triggerIntro();
    };
    window.addEventListener('phiro:replay-intro', onReplay);
    return () => window.removeEventListener('phiro:replay-intro', onReplay);
  }, [triggerIntro]);

  // Drive smooth calibration counter & automatic curtain lift while visible
  useEffect(() => {
    if (!visible) return;

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);

    const startTime = performance.now();
    const fillDurationMs = 1450;
    let rafId = 0;
    let dismissTimer = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / fillDurationMs);
      // Cubic ease-out progression
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        dismissTimer = window.setTimeout(() => {
          dismiss();
        }, 420);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(dismissTimer);
    };
  }, [visible, dismiss]);

  const scanPrecision = ((progress / 100) * 0.1).toFixed(2);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="phiro-cinematic-intro"
          data-testid="cinematic-intro"
          role="dialog"
          aria-modal="true"
          aria-label="Phiro studio cinematic introduction"
          initial={{ y: '0%' }}
          exit={{
            y: '-100%',
            transition: { duration: 0.72, ease: CURTAIN_EASE },
          }}
          className="fixed inset-0 z-50 bg-[#171715] text-[#F7F6F3] flex flex-col justify-between p-6 sm:p-10 select-none overflow-hidden"
        >
          {/* Subtle Architectural Grid Hairlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 max-w-[1360px] mx-auto grid grid-cols-4 border-x border-white/[0.06]"
          >
            <div className="border-r border-white/[0.06]" />
            <div className="border-r border-white/[0.06]" />
            <div className="border-r border-white/[0.06]" />
          </div>

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between text-xs text-stone-400">
            <motion.span
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: TEXT_EASE }}
              className="font-mono tracking-wide"
            >
              Skanderborg, Denmark
            </motion.span>

            <button
              type="button"
              onClick={dismiss}
              className="px-3.5 py-2 text-xs font-medium text-stone-200 border border-white/20 rounded-md hover:bg-white hover:text-[#171715] transition-colors"
            >
              Skip Intro
            </button>
          </div>

          {/* Center Architectural Title Reveal */}
          <div className="relative z-10 max-w-3xl mx-auto w-full text-center space-y-6">
            <div className="overflow-hidden">
              <motion.p
                initial={{ y: '110%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.08, ease: TEXT_EASE }}
                className="text-xs sm:text-sm font-medium text-stone-400 tracking-wide"
              >
                3D Visualization · Digital Twins · Visual Asset Platform
              </motion.p>
            </div>

            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '105%' }}
                animate={{ y: '0%' }}
                transition={{ duration: 0.72, delay: 0.16, ease: TEXT_EASE }}
                className="font-display font-bold tracking-tight text-[#F7F6F3]"
                style={{ fontSize: 'clamp(3.25rem, 9vw, 6.5rem)', lineHeight: 0.98 }}
              >
                Phiro
              </motion.h1>
            </div>

            {/* Calibration Progress Axis */}
            <div className="max-w-md mx-auto pt-2 space-y-2.5">
              <div className="h-[2px] w-full bg-white/15 overflow-hidden">
                <motion.div
                  className="h-full bg-[#7EA5C9] origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: progress / 100 }}
                  transition={{ duration: 0.12, ease: 'linear' }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-stone-400 tabular-nums">
                <span>Scan calibration · {scanPrecision} mm</span>
                <span>{String(progress).padStart(3, '0')}%</span>
              </div>
            </div>
          </div>

          {/* Bottom Provenance */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-stone-500 tabular-nums">
            <span>ISO 12647 · ACEScg Pipeline</span>
            <span>Press Esc to enter</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
