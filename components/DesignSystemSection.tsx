'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';

type DsTab = 'tokens' | 'specimens' | 'jinja-bridge';

const COLOR_TOKENS = [
  {
    token: '--phiro-canvas',
    hex: '#F7F6F3',
    role: 'Dominant page background (60%)',
    contrast: '16.2:1 vs Ink',
  },
  {
    token: '--phiro-surface',
    hex: '#FFFFFF',
    role: 'Elevated panels & DAM cards (30%)',
    contrast: '17.6:1 vs Ink',
  },
  {
    token: '--phiro-border',
    hex: '#E4E0D8',
    role: '1px structural hairline borders',
    contrast: 'Subtle separator',
  },
  {
    token: '--phiro-ink',
    hex: '#171715',
    role: 'Primary headings & primary CTA',
    contrast: 'WCAG AAA',
  },
  {
    token: '--phiro-ink-muted',
    hex: '#575651',
    role: 'Body copy & tabular metadata',
    contrast: '7.1:1 vs White',
  },
  {
    token: '--phiro-accent',
    hex: '#234B6E',
    role: 'Interactive focus, active progress (10%)',
    contrast: '8.9:1 vs White',
  },
] as const;

const SHARED_TOKENS_CSS = `:root {
  /* Phiro Shared Design Tokens — React Portal & Jinja2 Internal Tools */
  --phiro-canvas: #F7F6F3;
  --phiro-surface: #FFFFFF;
  --phiro-surface-subtle: #EFECE7;
  --phiro-border: #E4E0D8;
  --phiro-ink: #171715;
  --phiro-ink-muted: #575651;
  --phiro-accent: #234B6E;
  --phiro-radius-md: 0.375rem;
  --phiro-radius-lg: 0.75rem;
  --phiro-focus-ring: 0 0 0 2px #FFFFFF, 0 0 0 4px #234B6E;
}`;

const JINJA_SNIPPET = `{# templates/internal/render_job_row.html (Served via FastAPI + Jinja2 + NGINX) #}
<tr class="phiro-row">
  <td class="phiro-mono">{{ job.sku }}</td>
  <td>{{ job.collection }} — {{ job.finish }}</td>
  <td class="phiro-mono">{{ job.frames_done }}/{{ job.frames_total }}</td>
  <td>
    <button class="phiro-btn phiro-btn--primary" data-job-id="{{ job.id }}">
      Publish to DAM
    </button>
  </td>
</tr>`;

export default function DesignSystemSection() {
  const [activeTab, setActiveTab] = useState<DsTab>('tokens');
  const [copied, setCopied] = useState(false);
  const [specimenDensity, setSpecimenDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [specimenInput, setSpecimenInput] = useState('PHR-100042');
  const [specimenSubmitted, setSpecimenSubmitted] = useState<string | null>(null);

  const handleCopyTokens = async () => {
    try {
      await navigator.clipboard.writeText(SHARED_TOKENS_CSS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      id="design-system"
      aria-labelledby="ds-heading"
      className="py-20 scroll-mt-16 border-t border-[#E4E0D8] bg-[#FFFFFF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-medium text-[#575651] mb-2">
              Design System · React + TypeScript &amp; Jinja2 Internal Tool Parity
            </p>
            <h2
              id="ds-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
              style={{ textWrap: 'balance' }}
            >
              One token layer unifying the client portal and internal production tools.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Design system views"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 bg-[#EFECE7] border border-[#E4E0D8] rounded-lg w-fit shrink-0"
          >
            {(
              [
                { id: 'tokens', label: 'Tokens & Contrast' },
                { id: 'specimens', label: 'Component Specimens' },
                { id: 'jinja-bridge', label: 'React / Jinja2 Parity' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#FFFFFF] text-[#171715] shadow-xs'
                    : 'text-[#575651] hover:text-[#171715]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </ScrollReveal>

        {/* Tab 1: Tokens & WCAG Contrast Matrix */}
        {activeTab === 'tokens' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 border border-[#E4E0D8] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F7F6F3] border-b border-[#E4E0D8] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Semantic Color &amp; Contrast Tokens
                </h3>
                <span className="font-mono text-[11px] text-[#575651]">60 / 30 / 10 Ratio</span>
              </div>
              <div className="divide-y divide-[#EFECE7]">
                {COLOR_TOKENS.map((item) => (
                  <div
                    key={item.token}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 bg-[#FFFFFF]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-md border border-black/10 shrink-0"
                        style={{ backgroundColor: item.hex }}
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-medium text-[#171715]">{item.token}</p>
                        <p className="text-xs text-[#575651]">{item.role}</p>
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <p className="text-[#171715]">{item.hex}</p>
                      <p className="text-[11px] text-[#575651]">{item.contrast}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 border border-[#E4E0D8] rounded-xl p-6 bg-[#F7F6F3] flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Typographic Hierarchy (2+1 System)
                </h3>
                <div className="space-y-4 pt-2 border-t border-[#E4E0D8]">
                  <div>
                    <p className="text-[11px] font-mono text-[#575651] mb-1">
                      Display · Plus Jakarta Sans · 600–700
                    </p>
                    <p className="font-display text-2xl font-bold tracking-tight text-[#171715]">
                      Scandinavian Precision
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-[#575651] mb-1">
                      Body Prose · DM Sans · 15–16px / 1.6
                    </p>
                    <p className="text-sm text-[#575651] leading-relaxed">
                      Designed for rapid visual scanning across asset specs, material swatches, and
                      render queue statuses without decorative clutter.
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-[#575651] mb-1">
                      Data &amp; Coordinates · JetBrains Mono · tabular-nums
                    </p>
                    <p className="font-mono text-sm text-[#171715] tabular-nums">
                      PHR-100042 · 3840 × 2880 · 0.1 mm · 68.4% AVIF
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E0D8] text-xs text-[#575651] space-y-1">
                <p className="font-semibold text-[#171715]">Accessibility Baseline</p>
                <p>
                  WCAG 2.1 AA contrast ratios, 44px mobile touch targets, semantic landmarks, and
                  global prefers-reduced-motion compliance.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Interactive Component Specimens */}
        {activeTab === 'specimens' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 p-6 border border-[#E4E0D8] rounded-xl bg-[#F7F6F3] space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#171715]">
                  Action Hierarchy &amp; Density
                </h3>
                <div className="inline-flex items-center gap-1 p-0.5 bg-[#EFECE7] rounded-md text-xs">
                  <button
                    type="button"
                    onClick={() => setSpecimenDensity('comfortable')}
                    aria-pressed={specimenDensity === 'comfortable'}
                    className={`px-2.5 py-1 rounded ${
                      specimenDensity === 'comfortable'
                        ? 'bg-[#FFFFFF] text-[#171715] font-medium'
                        : 'text-[#575651]'
                    }`}
                  >
                    Comfortable
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpecimenDensity('compact')}
                    aria-pressed={specimenDensity === 'compact'}
                    className={`px-2.5 py-1 rounded ${
                      specimenDensity === 'compact'
                        ? 'bg-[#FFFFFF] text-[#171715] font-medium'
                        : 'text-[#575651]'
                    }`}
                  >
                    Dense Tooling
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSpecimenSubmitted('Primary export triggered')}
                  className={`${
                    specimenDensity === 'compact' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
                  } font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors`}
                >
                  Primary Action
                </button>
                <button
                  type="button"
                  onClick={() => setSpecimenSubmitted('Secondary draft saved')}
                  className={`${
                    specimenDensity === 'compact' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
                  } font-medium text-[#171715] bg-[#FFFFFF] border border-[#E4E0D8] rounded-md hover:border-[#171715] transition-colors`}
                >
                  Secondary Surface
                </button>
                <button
                  type="button"
                  onClick={() => setSpecimenSubmitted('Destructive action confirmed')}
                  className={`${
                    specimenDensity === 'compact' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
                  } font-medium text-[#B91C1C] bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors`}
                >
                  Cancel Render Job
                </button>
              </div>

              <div className="pt-4 border-t border-[#E4E0D8] space-y-2">
                <p className="text-xs font-semibold text-[#171715]">
                  Semantic State Feedback (Color + Explicit Text Label)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#15803D] font-medium">
                    Verified · ISO OK
                  </div>
                  <div className="p-2.5 rounded-md bg-amber-50 border border-amber-200 text-[#B45309] font-medium">
                    Queued · 4K Pass
                  </div>
                  <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-[#B91C1C] font-medium">
                    Error · Checksum
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 p-6 border border-[#E4E0D8] rounded-xl bg-[#FFFFFF] space-y-4">
              <h3 className="text-sm font-semibold text-[#171715]">
                Validated SKU Input Pattern
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!/^PHR-\d{6}$/.test(specimenInput.trim())) {
                    setSpecimenSubmitted('Validation error: SKU must match PHR-000000 format.');
                  } else {
                    setSpecimenSubmitted(`Validated SKU ${specimenInput.trim()} ready for API query.`);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label
                    htmlFor="ds-sku-specimen"
                    className="block text-xs font-medium text-[#171715] mb-1.5"
                  >
                    Product SKU Identifier
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ds-sku-specimen"
                      type="text"
                      value={specimenInput}
                      onChange={(e) => setSpecimenInput(e.target.value)}
                      className="flex-1 h-10 px-3 text-sm font-mono bg-[#F7F6F3] border border-[#E4E0D8] rounded-md text-[#171715]"
                    />
                    <button
                      type="submit"
                      className="px-4 h-10 text-xs font-semibold text-white bg-[#234B6E] rounded-md hover:bg-[#171715] transition-colors whitespace-nowrap shrink-0"
                    >
                      Validate
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#575651]">
                  Try entering an invalid code like <code className="font-mono">BAD-12</code> to
                  test accessible validation feedback.
                </p>
                {specimenSubmitted && (
                  <p
                    role="status"
                    className={`text-xs font-medium p-2.5 rounded-md border ${
                      specimenSubmitted.startsWith('Validation error')
                        ? 'bg-red-50 border-red-200 text-[#B91C1C]'
                        : 'bg-[#F7F6F3] border-[#E4E0D8] text-[#171715]'
                    }`}
                  >
                    {specimenSubmitted}
                  </p>
                )}
              </form>
            </div>
          </div>
        )}

        {/* Tab 3: React + Jinja2 Incremental Migration Bridge */}
        {activeTab === 'jinja-bridge' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 border border-[#E4E0D8] rounded-xl overflow-hidden bg-[#171715] text-[#F7F6F3] flex flex-col">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-white/80">
                  static/css/phiro-tokens.css (Served via NGINX)
                </span>
                <button
                  type="button"
                  onClick={handleCopyTokens}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium bg-white/10 hover:bg-white/20 rounded text-white transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy CSS
                    </>
                  )}
                </button>
              </div>
              <pre className="scrollbar-dark p-4 text-xs font-mono leading-relaxed overflow-x-auto text-stone-200 flex-1">
                <code>{SHARED_TOKENS_CSS}</code>
              </pre>
            </div>

            <div className="lg:col-span-6 border border-[#E4E0D8] rounded-xl overflow-hidden bg-[#FFFFFF] flex flex-col justify-between">
              <div>
                <div className="px-4 py-3 bg-[#F7F6F3] border-b border-[#E4E0D8]">
                  <span className="font-mono text-xs text-[#575651]">
                    Jinja2 Internal Render Queue Template
                  </span>
                </div>
                <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-[#171715] bg-[#FCFBF9] border-b border-[#EFECE7]">
                  <code>{JINJA_SNIPPET}</code>
                </pre>
              </div>
              <div className="p-5 space-y-2 text-xs text-[#575651]">
                <h3 className="font-semibold text-[#171715]">Incremental Unification Strategy</h3>
                <p className="leading-relaxed">
                  Rather than rewriting working FastAPI + Jinja2 internal tools overnight, both
                  stacks import a single versioned <code className="font-mono">phiro-tokens.css</code>{' '}
                  stylesheet cached at NGINX. React components consume the exact same CSS variables
                  via Tailwind v4 <code className="font-mono">@theme</code>, ensuring visual
                  consistency during phased migration.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
