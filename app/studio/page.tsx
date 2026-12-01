import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import TopBar from '@/components/TopBar';
import SiteFooter from '@/components/SiteFooter';
import StudioPageClient from '@/components/StudioPageClient';
import { ScrollReveal } from '@/components/ScrollReveal';

export const metadata: Metadata = {
  title: '360° & 3D Product Studio · Phiro',
  description:
    'Interactive 36-frame Canvas 360° turntable viewer and real-time Three.js PBR WebGL configurator for Scandinavian furniture.',
};

export default function StudioPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#171715]">
      <TopBar />

      <main className="flex-1">
        <section className="pt-10 pb-8 bg-[#F7F6F3]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal y={14}>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <nav aria-label="Breadcrumb" className="mb-3">
                    <Link
                      href="/"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575651] hover:text-[#171715] transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to Overview
                    </Link>
                  </nav>
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#234B6E]">
                    02 · Interactive Product Inspection Lab
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#171715] mt-2">
                    360° Canvas Turntable &amp; Real-Time 3D Studio
                  </h1>
                </div>

                <Link
                  href="/architecture"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#171715] hover:text-[#234B6E] transition-colors whitespace-nowrap shrink-0"
                >
                  Inspect Design System &amp; API
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <Suspense
          fallback={
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="h-[520px] rounded-xl border border-[#E4E0D8] bg-[#EFECE7] animate-pulse" />
            </div>
          }
        >
          <StudioPageClient />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
