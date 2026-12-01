'use client';

import Link from 'next/link';
import { RotateCcw } from 'lucide-react';

export default function SiteFooter() {
  const handleReplayIntro = () => {
    window.dispatchEvent(new CustomEvent('phiro:replay-intro'));
  };

  return (
    <footer className="border-t border-[#E4E0D8] bg-[#F7F6F3] py-10">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#575651]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href="/" className="font-display font-bold text-sm text-[#171715]">
            Phiro
          </Link>
          <span aria-hidden="true">·</span>
          <span>Skanderborg, Denmark</span>
          <span aria-hidden="true">·</span>
          <span>3D Visualization, Digital Twins &amp; Client DAM Platform</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <Link href="/" className="hover:text-[#171715] transition-colors">
              Overview
            </Link>
            <Link href="/library" className="hover:text-[#171715] transition-colors">
              Asset Library
            </Link>
            <Link href="/studio" className="hover:text-[#171715] transition-colors">
              360° &amp; 3D Studio
            </Link>
            <Link href="/architecture" className="hover:text-[#171715] transition-colors">
              Architecture
            </Link>
          </nav>

          <button
            type="button"
            onClick={handleReplayIntro}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171715] hover:text-[#234B6E] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay Intro
          </button>
        </div>
      </div>
    </footer>
  );
}
