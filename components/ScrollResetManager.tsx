'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Guarantees clean top-of-page scroll positioning on reload and route transitions,
 * overriding browser scroll restoration and stale bottom anchor hashes on refresh.
 */
export default function ScrollResetManager() {
  const pathname = usePathname();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const navEntry = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    const isReload = navEntry?.type === 'reload';

    const scrollToTopInstant = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    if (isReload && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    if (isReload || !window.location.hash) {
      scrollToTopInstant();
      const raf1 = window.requestAnimationFrame(() => {
        scrollToTopInstant();
      });
      const timer = window.setTimeout(() => {
        if (window.scrollY > 0 && !window.location.hash) {
          scrollToTopInstant();
        }
      }, 120);

      const onLoad = () => {
        if (isReload || !window.location.hash) {
          scrollToTopInstant();
        }
      };
      if (document.readyState !== 'complete') {
        window.addEventListener('load', onLoad, { once: true });
      }

      const onBeforeUnload = () => {
        scrollToTopInstant();
      };
      window.addEventListener('beforeunload', onBeforeUnload);

      return () => {
        window.cancelAnimationFrame(raf1);
        window.clearTimeout(timer);
        window.removeEventListener('load', onLoad);
        window.removeEventListener('beforeunload', onBeforeUnload);
      };
    }

    const onBeforeUnload = () => {
      scrollToTopInstant();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  // Ensure route transitions without a target hash start cleanly at the top
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname]);

  return null;
}
