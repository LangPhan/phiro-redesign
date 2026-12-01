import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import TopBar from '@/components/TopBar';
import SiteFooter from '@/components/SiteFooter';
import LibraryPageClient from '@/components/LibraryPageClient';
import { ScrollReveal } from '@/components/ScrollReveal';

export const metadata: Metadata = {
  title: 'Asset Library · Phiro Client Media Portal',
  description:
    'Virtualized 120,000-asset furniture CGI Digital Asset Management portal with faceted filtering, AVIF delivery, and resumable batch transfers.',
};

export default function LibraryPage() {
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
                    01 · Dedicated Client DAM Workspace
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#171715] mt-2">
                    120,000-Asset Furniture CGI Library
                  </h1>
                </div>

                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#171715] hover:text-[#234B6E] transition-colors whitespace-nowrap shrink-0"
                >
                  Open 360° &amp; 3D Studio
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <LibraryPageClient />
      </main>

      <SiteFooter />
    </div>
  );
}
