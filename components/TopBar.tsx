'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';

const NAV_ITEMS = [
  { label: 'Overview', href: '/' },
  { label: 'Asset Library', href: '/library' },
  { label: '360° & 3D Studio', href: '/studio' },
  { label: 'Architecture', href: '/architecture' },
] as const;

export default function TopBar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F3]/95 backdrop-blur-sm border-b border-[#E4E0D8]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean text wordmark */}
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-[#171715] whitespace-nowrap shrink-0"
        >
          Phiro
        </Link>

        {/* Zone 2: 4 concise single-line text nav links with animated active indicator */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575651]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive ? 'text-[#171715]' : 'hover:text-[#171715]'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="phiro-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-0 right-0 -bottom-[2px] h-[1.5px] bg-[#171715]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/architecture#contact"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Request Technical Review
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-[#171715] hover:bg-[#EFECE7] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Scroll-triggered reading progress hairline */}
      <motion.div
        aria-hidden="true"
        data-testid="scroll-progress-bar"
        style={{ scaleX }}
        className="h-[2px] w-full bg-[#234B6E] origin-left"
      />

      {/* Animated mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-primary-nav"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden border-t border-[#E4E0D8] bg-[#FFFFFF] px-4 py-4 flex flex-col gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-3 px-3 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-[#EFECE7] text-[#171715]'
                      : 'text-[#575651] hover:bg-[#F7F6F3] hover:text-[#171715]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/architecture#contact"
              onClick={() => setMobileOpen(false)}
              className="mt-2 py-3 px-4 text-center text-sm font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E]"
            >
              Request Technical Review
            </Link>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
