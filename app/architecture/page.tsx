import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Terminal } from 'lucide-react';
import TopBar from '@/components/TopBar';
import SiteFooter from '@/components/SiteFooter';
import DesignSystemSection from '@/components/DesignSystemSection';
import EngineeringSection from '@/components/EngineeringSection';
import { ScrollReveal, StaggerCard, StaggerGrid } from '@/components/ScrollReveal';

export const metadata: Metadata = {
  title: 'Design System & Platform Architecture · Phiro',
  description:
    'Unified React + Jinja2 design tokens, FastAPI/PostgreSQL REST contract, WebGL pipeline, and automated testing architecture.',
};

export default function ArchitecturePage() {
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
                    03 · Design System &amp; Backend Contract
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#171715] mt-2">
                    Frontend Architecture, Shared Tokens &amp; FastAPI Parity
                  </h1>
                </div>

                <Link
                  href="/library"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171715] hover:text-[#234B6E] transition-colors whitespace-nowrap shrink-0"
                >
                  Open Asset Library
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <DesignSystemSection />
        <EngineeringSection />

        {/* Technical Review & Readiness Summary */}
        <section
          id="readiness"
          aria-labelledby="readiness-heading"
          className="py-16 scroll-mt-16 border-t border-[#E4E0D8] bg-[#FFFFFF]"
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#234B6E]">
                    Production Readiness Checklist
                  </p>
                  <h2
                    id="readiness-heading"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
                    style={{ textWrap: 'balance' }}
                  >
                    Built to own Phiro&apos;s client platform end to end — from Figma &amp; UX to
                    production release.
                  </h2>
                  <p className="text-sm text-[#575651] leading-relaxed max-w-2xl">
                    Every module in this redesign runs on real browser primitives: virtualized DOM
                    windowing, Canvas 2D offscreen frame caching, Three.js PBR rendering, strict
                    input validation, and a live cursor-paginated REST endpoint.
                  </p>
                </div>

                <StaggerGrid className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <StaggerCard className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E4E0D8]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#171715]">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                      Core Frontend Stack
                    </div>
                    <p className="mt-1.5 text-xs text-[#575651] leading-relaxed">
                      React 19, TypeScript strict mode, Tailwind v4 tokens, Motion scroll/route
                      choreography.
                    </p>
                  </StaggerCard>
                  <StaggerCard className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E4E0D8]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#171715]">
                      <Terminal className="w-4 h-4 text-[#234B6E]" />
                      Backend &amp; QA Alignment
                    </div>
                    <p className="mt-1.5 text-xs text-[#575651] leading-relaxed">
                      FastAPI/PostgreSQL keyset cursor contract, Jinja2 CSS parity, unit &amp;
                      Playwright E2E tests.
                    </p>
                  </StaggerCard>
                </StaggerGrid>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
