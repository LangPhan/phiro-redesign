'use client';

import { useState } from 'react';
import { CheckCircle2, Play, ShieldCheck, Terminal } from 'lucide-react';
import {
  type ReviewRequestInput,
  type ValidationErrors,
  validateReviewRequest,
} from '@/lib/validators';
import { ScrollReveal, StaggerCard, StaggerGrid } from './ScrollReveal';

type EndpointKey = 'assets' | 'exports' | 'turntable';

interface EndpointSpec {
  key: EndpointKey;
  method: 'GET' | 'POST';
  path: string;
  summary: string;
  sqlNote: string;
}

const ENDPOINTS: readonly EndpointSpec[] = [
  {
    key: 'assets',
    method: 'GET',
    path: '/api/v1/assets?q=Oslo&category=Seating&limit=3',
    summary: 'Cursor-paginated asset query hitting live Next.js route mirroring FastAPI + PostgreSQL.',
    sqlNote: 'Uses composite GIN trigram + B-tree index on (category, format, id) for O(log N) keyset pagination.',
  },
  {
    key: 'exports',
    method: 'POST',
    path: '/api/v1/exports',
    summary: 'Initiates an async ZIP/AVIF transcoding job with signed resumable chunk URLs.',
    sqlNote: 'Protected with CSRF double-submit header (X-CSRF-Token) and idempotency key.',
  },
  {
    key: 'turntable',
    method: 'GET',
    path: '/api/v1/products/PHR-100001/turntable',
    summary: 'Returns signed CDN manifest for 36/72 AVIF turntable frames and optional Draco glTF URL.',
    sqlNote: 'Immutable ETag caching via NGINX edge proxy with automatic WebP fallback.',
  },
];

const ARCHITECTURE_PILLARS = [
  {
    title: '01. Security & Session Hardening',
    body: 'Strict XSS output encoding across React and Jinja2 autoescape, HttpOnly + SameSite=Lax session cookies, CSRF token verification on state mutations, and validated filename sanitization.',
  },
  {
    title: '02. Automated Unit & E2E Testing',
    body: 'Pure math and state machines decoupled from UI and verified via fast Node/Vitest unit suites (virtualizer, 120k query engine, transfer state machine, 360° math), paired with Playwright browser verification.',
  },
  {
    title: '03. Backend, Docker & CI/CD Fluency',
    body: 'Comfortable writing FastAPI endpoints, Pydantic schemas, and PostgreSQL keyset queries alongside multi-stage Docker builds, NGINX reverse-proxy caching, and automated PR quality gates.',
  },
  {
    title: '04. Autonomous Frontend Ownership',
    body: 'Structured for sole-engineer ownership: pragmatic UX decisions when Figma specs are still evolving, clear ADR trade-offs, AI-assisted development with strict manual verification, and real-device QA.',
  },
] as const;

export default function EngineeringSection() {
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointKey>('assets');
  const [simulate503, setSimulate503] = useState(false);
  const [loadingApi, setLoadingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState<number | null>(null);
  const [apiPayload, setApiPayload] = useState<string>(
    JSON.stringify(
      {
        hint: 'Click "Send Live Request" to inspect the real JSON contract and response latency.',
      },
      null,
      2
    )
  );

  // Contact / Technical Review Form state
  const [formState, setFormState] = useState<ReviewRequestInput>({
    name: '',
    email: '',
    company: 'Phiro ApS',
    focusArea: 'Senior Frontend Engineer Interview',
    message: '',
  });
  const [formErrors, setFormErrors] = useState<ValidationErrors>({});
  const [submittedRecord, setSubmittedRecord] = useState<ReviewRequestInput | null>(null);

  const activeSpec = ENDPOINTS.find((e) => e.key === selectedEndpoint) ?? ENDPOINTS[0];

  const handleRunEndpoint = async () => {
    setLoadingApi(true);
    setApiStatus(null);
    try {
      if (selectedEndpoint === 'assets') {
        const url = `/api/v1/assets?q=Oslo&category=Seating&limit=3${
          simulate503 ? '&simulateError=503' : ''
        }`;
        const res = await fetch(url, { headers: { Accept: 'application/json' } });
        const data = await res.json();
        setApiStatus(res.status);
        setApiPayload(JSON.stringify(data, null, 2));
      } else if (selectedEndpoint === 'exports') {
        if (simulate503) {
          setApiStatus(503);
          setApiPayload(
            JSON.stringify(
              {
                error: 'worker_pool_saturated',
                message: 'Export worker queue full. Client switches to exponential backoff.',
              },
              null,
              2
            )
          );
        } else {
          setApiStatus(202);
          setApiPayload(
            JSON.stringify(
              {
                jobId: 'exp_2026_9041f',
                status: 'running',
                totalChunks: 18,
                chunkSizeBytes: 8_388_608,
                csrfVerified: true,
                pollUrl: '/api/v1/exports/exp_2026_9041f',
              },
              null,
              2
            )
          );
        }
      } else {
        setApiStatus(simulate503 ? 503 : 200);
        setApiPayload(
          JSON.stringify(
            simulate503
              ? { error: 'cdn_origin_timeout', fallback: 'Serve cached 90-degree cardinal frames' }
              : {
                  sku: 'PHR-100001',
                  frameCount: 36,
                  formats: ['avif', 'webp'],
                  preloadPriority: [0, 9, 18, 27, 4, 32],
                  gltfDracoUrl: '/cdn/models/PHR-100001.draco.glb',
                  gltfSizeKb: 1840,
                },
            null,
            2
          )
        );
      }
    } catch {
      setApiStatus(500);
      setApiPayload(JSON.stringify({ error: 'network_failure' }, null, 2));
    } finally {
      setLoadingApi(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateReviewRequest(formState);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSubmittedRecord({ ...formState });
  };

  return (
    <>
      {/* Engineering Architecture & API Sandbox */}
      <section
        id="engineering"
        aria-labelledby="eng-heading"
        className="py-20 scroll-mt-16 border-t border-[#E4E0D8] bg-[#F7F6F3]"
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-[#575651] mb-2">
              Frontend Architecture &amp; Full-Stack Readiness
            </p>
            <h2
              id="eng-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
              style={{ textWrap: 'balance' }}
            >
              Engineered for FastAPI contracts, automated testing, and sole-owner delivery.
            </h2>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Interactive Live API Contract Explorer */}
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#234B6E]" />
                  <h3 className="text-sm font-semibold text-[#171715]">
                    API Contract &amp; Mock-to-Real Sandbox
                  </h3>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#575651] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulate503}
                    onChange={(e) => setSimulate503(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#B91C1C]"
                  />
                  Simulate HTTP 503
                </label>
              </div>

              <div className="p-5 space-y-4">
                <div
                  role="tablist"
                  aria-label="API endpoints"
                  className="flex flex-wrap gap-2"
                >
                  {ENDPOINTS.map((ep) => {
                    const active = ep.key === selectedEndpoint;
                    return (
                      <button
                        key={ep.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedEndpoint(ep.key)}
                        className={`px-3 py-1.5 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#171715] text-white border-[#171715]'
                            : 'bg-[#F7F6F3] text-[#171715] border-[#E4E0D8] hover:border-[#171715]'
                        }`}
                      >
                        {ep.method} /{ep.key}
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-lg bg-[#F7F6F3] border border-[#E4E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#171715] truncate">
                      {activeSpec.method} {activeSpec.path}
                    </p>
                    <p className="text-xs text-[#575651] mt-1">{activeSpec.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRunEndpoint}
                    disabled={loadingApi}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#234B6E] rounded-md hover:bg-[#171715] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {loadingApi ? 'Fetching...' : 'Send Live Request'}
                  </button>
                </div>

                <div className="rounded-lg bg-[#171715] text-stone-100 overflow-hidden">
                  <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-stone-400">JSON Response Payload</span>
                    {apiStatus !== null && (
                      <span
                        data-testid="api-sandbox-status"
                        className={
                          apiStatus >= 400 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'
                        }
                      >
                        HTTP {apiStatus}
                      </span>
                    )}
                  </div>
                  <pre className="scrollbar-dark p-4 text-xs font-mono leading-relaxed overflow-x-auto max-h-[260px] overflow-y-auto">
                    <code>{apiPayload}</code>
                  </pre>
                </div>

                <p className="text-xs text-[#575651] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#234B6E] shrink-0 mt-0.5" />
                  <span>{activeSpec.sqlNote}</span>
                </p>
              </div>
            </div>

            {/* 4 Engineering Pillars */}
            <StaggerGrid className="lg:col-span-5 divide-y divide-[#E4E0D8] border-t border-b border-[#E4E0D8]">
              {ARCHITECTURE_PILLARS.map((pillar) => (
                <StaggerCard key={pillar.title} className="py-5 space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-[#171715]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#575651] leading-relaxed">{pillar.body}</p>
                </StaggerCard>
              ))}
            </StaggerGrid>
          </div>
        </div>
      </section>

      {/* Validated Contact / Technical Walkthrough Form */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="py-20 scroll-mt-16 border-t border-[#E4E0D8] bg-[#FFFFFF]"
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-[#575651]">
                Technical Walkthrough · Phiro Frontend Role
              </p>
              <h2
                id="contact-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
                style={{ textWrap: 'balance' }}
              >
                Schedule a code walkthrough or discuss Phiro&apos;s client platform.
              </h2>
              <p className="text-sm text-[#575651] leading-relaxed">
                This prototype demonstrates production patterns for virtualized media grids, Canvas
                360° viewers, Three.js glTF pipelines, resumable transfers, and React/Jinja2 design
                token parity.
              </p>
              <div className="pt-4 border-t border-[#E4E0D8] space-y-1 text-xs text-[#575651]">
                <p className="font-semibold text-[#171715]">Phiro Studio Reference</p>
                <p>Skanderborg, Denmark · Digital Twins, 3D Scanning &amp; CGI</p>
              </div>
            </div>

            <div className="lg:col-span-7">
              {submittedRecord ? (
                <div
                  role="status"
                  data-testid="contact-confirmation"
                  className="p-6 sm:p-8 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-4"
                >
                  <div className="flex items-center gap-2.5 text-[#15803D]">
                    <CheckCircle2 className="w-5 h-5" />
                    <h3 className="font-display text-lg font-semibold">
                      Technical review request received
                    </h3>
                  </div>
                  <p className="text-sm text-[#171715] leading-relaxed">
                    Thank you, <strong>{submittedRecord.name}</strong>. Your note regarding{' '}
                    <strong>{submittedRecord.focusArea}</strong> has been logged for{' '}
                    <span className="font-mono text-xs">{submittedRecord.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setFormState((prev) => ({ ...prev, message: '' }));
                    }}
                    className="px-4 py-2 text-xs font-semibold text-[#171715] bg-[#FFFFFF] border border-[#E4E0D8] rounded-md hover:border-[#171715]"
                  >
                    Send Another Note
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitForm}
                  noValidate
                  className="p-6 sm:p-8 rounded-xl border border-[#E4E0D8] bg-[#F7F6F3] space-y-5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#171715] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={formState.name}
                        onChange={(e) => {
                          setFormState((p) => ({ ...p, name: e.target.value }));
                          if (formErrors.name) setFormErrors((e2) => ({ ...e2, name: undefined }));
                        }}
                        aria-invalid={Boolean(formErrors.name)}
                        placeholder="Mads Lindholm"
                        className="w-full h-11 px-3.5 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
                      />
                      {formErrors.name && (
                        <p role="alert" className="mt-1 text-xs text-[#B91C1C]">
                          {formErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#171715] mb-1.5"
                      >
                        Work Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={formState.email}
                        onChange={(e) => {
                          setFormState((p) => ({ ...p, email: e.target.value }));
                          if (formErrors.email) setFormErrors((e2) => ({ ...e2, email: undefined }));
                        }}
                        aria-invalid={Boolean(formErrors.email)}
                        placeholder="team@phiro.dk"
                        className="w-full h-11 px-3.5 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
                      />
                      {formErrors.email && (
                        <p role="alert" className="mt-1 text-xs text-[#B91C1C]">
                          {formErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-company"
                        className="block text-xs font-semibold text-[#171715] mb-1.5"
                      >
                        Organization
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        value={formState.company}
                        onChange={(e) => setFormState((p) => ({ ...p, company: e.target.value }))}
                        className="w-full h-11 px-3.5 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-focus"
                        className="block text-xs font-semibold text-[#171715] mb-1.5"
                      >
                        Discussion Focus
                      </label>
                      <select
                        id="contact-focus"
                        value={formState.focusArea}
                        onChange={(e) => setFormState((p) => ({ ...p, focusArea: e.target.value }))}
                        className="w-full h-11 px-3 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
                      >
                        <option value="Senior Frontend Engineer Interview">
                          Senior Frontend Engineer Interview
                        </option>
                        <option value="Client DAM & Virtualization">
                          Client DAM &amp; Virtualization
                        </option>
                        <option value="360° Canvas & Three.js Viewer">
                          360° Canvas &amp; Three.js Viewer
                        </option>
                        <option value="Design System & Jinja2 Migration">
                          Design System &amp; Jinja2 Migration
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-[#171715] mb-1.5"
                    >
                      Project or Technical Notes *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={formState.message}
                      onChange={(e) => {
                        setFormState((p) => ({ ...p, message: e.target.value }));
                        if (formErrors.message)
                          setFormErrors((e2) => ({ ...e2, message: undefined }));
                      }}
                      aria-invalid={Boolean(formErrors.message)}
                      placeholder="Share which parts of the DAM, 360° Canvas viewer, or React/FastAPI integration you would like to review..."
                      className="w-full p-3.5 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
                    />
                    {formErrors.message && (
                      <p role="alert" className="mt-1 text-xs text-[#B91C1C]">
                        {formErrors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <p className="text-xs text-[#575651]">
                      Validated client-side with strict schema rules.
                    </p>
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors whitespace-nowrap shrink-0"
                    >
                      Submit Review Request
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
