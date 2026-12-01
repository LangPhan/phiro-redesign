'use client';

import { useState } from 'react';
import { Box, RotateCw } from 'lucide-react';
import Canvas360Viewer, {
  STUDIO_FINISHES,
  type StudioFinishPreset,
} from './Canvas360Viewer';
import ThreeProductViewer from './ThreeProductViewer';
import { ScrollReveal, StaggerCard, StaggerGrid } from './ScrollReveal';

interface ProductStudioSectionProps {
  activeProductTitle?: string;
  activeProductSku?: string;
}

export default function ProductStudioSection({
  activeProductTitle = 'Solvang Lounge Chair',
  activeProductSku = 'PHR-100001',
}: ProductStudioSectionProps) {
  const [viewerMode, setViewerMode] = useState<'canvas360' | 'webgl3d'>('canvas360');
  const [selectedFinish, setSelectedFinish] = useState<StudioFinishPreset>(STUDIO_FINISHES[0]);

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="py-20 scroll-mt-16 border-t border-[#E4E0D8] bg-[#F7F6F3]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header + Mode Switcher */}
        <ScrollReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium text-[#575651] mb-2">
                Interactive Product Studio · Phase 1 (Canvas 360°) &amp; Phase 2 (Three.js WebGL)
              </p>
              <h2
                id="studio-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
                style={{ textWrap: 'balance' }}
              >
                Inspect furniture at every angle, from 36-frame sequences to real-time PBR.
              </h2>
            </div>

            {/* Segmented Engine Mode Switcher */}
            <div
              role="tablist"
              aria-label="Product viewer rendering engine"
              className="inline-flex items-center gap-1 p-1 bg-[#EFECE7] border border-[#E4E0D8] rounded-lg w-fit shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewerMode === 'canvas360'}
                onClick={() => setViewerMode('canvas360')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewerMode === 'canvas360'
                    ? 'bg-[#FFFFFF] text-[#171715] shadow-xs'
                    : 'text-[#575651] hover:text-[#171715]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                360° Canvas Sequence
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewerMode === 'webgl3d'}
                onClick={() => setViewerMode('webgl3d')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewerMode === 'webgl3d'
                    ? 'bg-[#FFFFFF] text-[#171715] shadow-xs'
                    : 'text-[#575651] hover:text-[#171715]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                Real-Time 3D (WebGL)
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Shared Finish Configuration Strip */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E0D8]">
          <div>
            <p className="text-xs font-semibold text-[#171715]">Active Material Twin</p>
            <p className="text-xs text-[#575651] mt-0.5">
              {selectedFinish.woodLabel} · {selectedFinish.fabricLabel}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Choose furniture finish variant"
            className="flex flex-wrap items-center gap-2"
          >
            {STUDIO_FINISHES.map((preset) => {
              const active = preset.id === selectedFinish.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedFinish(preset)}
                  className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] border-[#234B6E] text-[#171715] ring-1 ring-[#234B6E]'
                      : 'bg-[#FFFFFF]/70 border-[#E4E0D8] text-[#575651] hover:text-[#171715]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${preset.woodHex} 50%, ${preset.fabricHex} 50%)`,
                    }}
                  />
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Viewer Viewport */}
        {viewerMode === 'canvas360' ? (
          <Canvas360Viewer
            finish={selectedFinish}
            productTitle={activeProductTitle}
            productSku={activeProductSku}
          />
        ) : (
          <ThreeProductViewer
            finish={selectedFinish}
            productTitle={activeProductTitle}
            productSku={activeProductSku}
          />
        )}

        {/* Technical Architecture Footnotes (Concise 3-column engineering breakdown) */}
        <StaggerGrid className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#E4E0D8] text-xs">
          <StaggerCard className="space-y-1">
            <h3 className="font-semibold text-[#171715]">Priority-Ring Preloading</h3>
            <p className="text-[#575651] leading-relaxed">
              Cardinal angles (0°, 90°, 180°, 270°) decode first into the offscreen Canvas cache,
              followed by outward interleaved passes so dragging never blocks on network latency.
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1">
            <h3 className="font-semibold text-[#171715]">Touch, Pointer &amp; Keyboard Parity</h3>
            <p className="text-[#575651] leading-relaxed">
              Pointer capture unifies mouse, trackpad, and mobile touch gestures alongside full
              keyboard rotation{' '}
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-white border border-[#E4E0D8] rounded">
                ←
              </kbd>{' '}
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-white border border-[#E4E0D8] rounded">
                →
              </kbd>
              , zoom{' '}
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-white border border-[#E4E0D8] rounded">
                +
              </kbd>{' '}
              <kbd className="px-1 py-0.5 font-mono text-[10px] bg-white border border-[#E4E0D8] rounded">
                −
              </kbd>
              , and pan clamping.
            </p>
          </StaggerCard>
          <StaggerCard className="space-y-1">
            <h3 className="font-semibold text-[#171715]">FBX / OBJ to Web-Ready glTF</h3>
            <p className="text-[#575651] leading-relaxed">
              Phase-2 Three.js viewport demonstrates procedural PBR roughness/metalness calibration,
              RoomEnvironment reflections, and on-demand rendering that respects battery life.
            </p>
          </StaggerCard>
        </StaggerGrid>
      </div>
    </section>
  );
}
