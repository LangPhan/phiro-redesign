'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { MEDIA_REGISTRY } from '@/lib/mediaAssets';
import {
  EDITORIAL_EASE,
  ParallaxMedia,
  ScrollReveal,
  StaggerCard,
  StaggerGrid,
} from './ScrollReveal';

const PROOF_METRICS = [
  {
    value: '120,000+',
    label: 'Indexed CGI assets',
    detail: 'Virtualized React grid with sub-16ms filter latency',
  },
  {
    value: '0.1 mm',
    label: '3D scan precision',
    detail: 'Photogrammetry & CAD twins for textiles and timber',
  },
  {
    value: '36 / 72',
    label: 'Frame 360° pipelines',
    detail: 'Progressive Canvas preloading with inertia and zoom',
  },
  {
    value: '68%',
    label: 'Average AVIF savings',
    detail: 'Responsive srcSet delivery across desktop and mobile',
  },
] as const;

export default function HeroOverview() {
  return (
    <section id="overview" className="pt-10 pb-20 lg:pt-14 lg:pb-24">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* 2-Column Asymmetric Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
            className="lg:col-span-5 flex flex-col justify-between py-2"
          >
            <div>
              <p className="text-xs font-medium text-[#575651] tracking-wide mb-4">
                Skanderborg, Denmark · 3D Visualization &amp; Visual Asset Platform
              </p>
              <h1
                className="font-display font-bold text-[#171715] tracking-tight leading-[1.08] mb-5"
                style={{
                  fontSize: 'clamp(2.25rem, 3.6vw, 3.4rem)',
                  textWrap: 'balance',
                }}
              >
                Photorealistic CGI and digital twins built for furniture scale.
              </h1>
              <p className="text-[15px] sm:text-base text-[#575651] leading-relaxed max-w-[48ch] mb-8">
                Phiro transforms physical furniture, CAD drawings, and textile swatches into
                ISO-calibrated 3D models, lifestyle scenes, and interactive webshop assets—delivered
                through a fast client media library and 360° browser studio.
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-4 mb-8">
                <Link
                  href="/library"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  Open Asset Library
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-[#171715] hover:text-[#234B6E] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  Inspect 360° &amp; 3D Viewer
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-5 border-t border-[#E4E0D8] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#575651]">
                <span>ISO 12647 Color Calibrated</span>
                <span aria-hidden="true">·</span>
                <span>React + TypeScript Client Portal</span>
                <span aria-hidden="true">·</span>
                <span>FastAPI &amp; PostgreSQL Ready</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EDITORIAL_EASE }}
            className="lg:col-span-7"
          >
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px] sm:min-h-[420px] rounded-xl overflow-hidden bg-[#EFECE7] border border-[#E4E0D8]">
              <ParallaxMedia offset={16} className="w-full h-full">
                <div className="relative w-full h-[108%] -top-[4%]">
                  <Image
                    src={MEDIA_REGISTRY.hero_lounge.image}
                    alt={MEDIA_REGISTRY.hero_lounge.alt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </ParallaxMedia>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 sm:p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-white/80 font-mono tabular-nums">
                    PHR-100001 · 7680 × 5760 · ACEScg Master
                  </p>
                  <p className="text-sm sm:text-base font-medium text-white mt-0.5">
                    {MEDIA_REGISTRY.hero_lounge.caption}
                  </p>
                </div>
                <Link
                  href="/studio"
                  className="text-xs font-medium text-white/95 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  Rotate 360°
                </Link>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column Quantitative Proof Strip (Scroll-Triggered Stagger) */}
        <StaggerGrid className="mt-10 pt-8 border-t border-b border-[#E4E0D8] pb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {PROOF_METRICS.map((metric) => (
            <StaggerCard key={metric.label} className="space-y-1">
              <p className="font-mono text-2xl sm:text-3xl font-medium tracking-tight text-[#171715] tabular-nums">
                {metric.value}
              </p>
              <p className="text-sm font-semibold text-[#171715]">{metric.label}</p>
              <p className="text-xs text-[#575651] leading-relaxed">{metric.detail}</p>
            </StaggerCard>
          ))}
        </StaggerGrid>

        {/* Asymmetric Editorial Bento Showcase of Phiro Services */}
        <div className="mt-16">
          <ScrollReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-[#575651] mb-2">Production Pipeline</p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
                style={{ textWrap: 'balance' }}
              >
                One digital twin across every catalog, configurator, and campaign.
              </h2>
            </div>
            <p className="text-sm text-[#575651] max-w-md leading-relaxed">
              Replace studio shipping and seasonal reshoots with reusable geometry, calibrated
              fabrics, and automated multi-format web exports.
            </p>
          </ScrollReveal>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Marquee Wide Tile 1 */}
            <StaggerCard className="md:col-span-7 flex">
              <article className="w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col group">
                <div className="relative aspect-[16/9] bg-[#EFECE7] overflow-hidden">
                  <Image
                    src={MEDIA_REGISTRY.modular_sofa.image}
                    alt={MEDIA_REGISTRY.modular_sofa.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 58vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#171715]">
                      01. Virtual Room Environments
                    </h3>
                    <p className="text-sm text-[#575651] mt-1.5 leading-relaxed">
                      Place entire seasonal collections inside architectural Nordic apartments,
                      hospitality lobbies, or studio sweeps—adjusting daylight direction and wall
                      materials without building physical sets.
                    </p>
                  </div>
                  <p className="text-xs text-[#575651] font-mono tabular-nums">
                    Avg. turnaround 48h · Multi-angle lighting variations
                  </p>
                </div>
              </article>
            </StaggerCard>

            {/* Secondary Tile 2 */}
            <StaggerCard className="md:col-span-5 flex">
              <article className="w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col group">
                <div className="relative aspect-[4/3] md:flex-1 md:min-h-[220px] bg-[#EFECE7] overflow-hidden">
                  <Image
                    src={MEDIA_REGISTRY.boucle_armchair.image}
                    alt={MEDIA_REGISTRY.boucle_armchair.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 42vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-display text-lg font-semibold text-[#171715]">
                    02. 0.1 mm Material &amp; Textile Scanning
                  </h3>
                  <p className="text-sm text-[#575651] leading-relaxed">
                    Capture bouclé loops, open-pore white oak, and stitched leather seams as reusable
                    PBR shaders ready for instant swatch swapping.
                  </p>
                </div>
              </article>
            </StaggerCard>

            {/* Tile 3 */}
            <StaggerCard className="md:col-span-4 flex">
              <article className="w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col group">
                <div className="relative aspect-[4/3] bg-[#EFECE7] overflow-hidden">
                  <Image
                    src={MEDIA_REGISTRY.dining_table.image}
                    alt={MEDIA_REGISTRY.dining_table.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-[#171715]">
                    03. Packshots &amp; 360° Turntables
                  </h3>
                  <p className="text-sm text-[#575651] leading-relaxed">
                    Consistent camera angles across thousands of SKUs, compiled into smooth Canvas
                    360° sequences for product detail pages.
                  </p>
                </div>
              </article>
            </StaggerCard>

            {/* Tile 4 */}
            <StaggerCard className="md:col-span-4 flex">
              <article className="w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col group">
                <div className="relative aspect-[4/3] bg-[#EFECE7] overflow-hidden">
                  <Image
                    src={MEDIA_REGISTRY.pendant_lamp.image}
                    alt={MEDIA_REGISTRY.pendant_lamp.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-[#171715]">
                    04. Real-Time glTF &amp; AR Assets
                  </h3>
                  <p className="text-sm text-[#575651] leading-relaxed">
                    FBX/OBJ master meshes decimated and Draco-compressed into lightweight WebGL and
                    WebXR packages under 2.5 MB.
                  </p>
                </div>
              </article>
            </StaggerCard>

            {/* Tile 5 */}
            <StaggerCard className="md:col-span-4 flex">
              <article className="w-full bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden flex flex-col group">
                <div className="relative aspect-[4/3] bg-[#EFECE7] overflow-hidden">
                  <Image
                    src={MEDIA_REGISTRY.oak_sideboard.image}
                    alt={MEDIA_REGISTRY.oak_sideboard.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-[#171715]">
                    05. Self-Service Client DAM
                  </h3>
                  <p className="text-sm text-[#575651] leading-relaxed">
                    Search hundreds of thousands of renders, preview variants, and export bulk retail
                    bundles directly from the browser.
                  </p>
                </div>
              </article>
            </StaggerCard>
          </StaggerGrid>
        </div>
      </div>
    </section>
  );
}
