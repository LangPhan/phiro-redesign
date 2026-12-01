'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  Download,
  Eye,
  FolderArchive,
  RotateCw,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  type AssetCategory,
  type AssetFormat,
  type AssetResolution,
  type AssetSortKey,
  type DamAsset,
  TOTAL_CATALOG_COUNT,
  formatBytes,
  getAssetById,
  queryAssetIds,
} from '@/lib/assetCatalog';
import { computeVirtualGridWindow } from '@/lib/virtualizer';
import { MEDIA_REGISTRY } from '@/lib/mediaAssets';
import {
  type TransferJob,
  advanceTransferJob,
  cancelTransferJob,
  createTransferJob,
  retryTransferJob,
  togglePauseTransfer,
  triggerTransferFailure,
} from '@/lib/transferQueue';
import { validateUploadFile } from '@/lib/validators';
import TransferQueuePanel from './TransferQueuePanel';
import { ScrollReveal } from './ScrollReveal';

const CATEGORIES: readonly (AssetCategory | 'All')[] = [
  'All',
  'Seating',
  'Tables',
  'Lighting',
  'Storage',
  'Environments',
];

const FORMATS: readonly (AssetFormat | 'All')[] = ['All', 'AVIF', 'WebP', 'PNG', 'EXR', 'glTF'];
const RESOLUTIONS: readonly (AssetResolution | 'All')[] = [
  'All',
  'Web 1600w',
  '4K Studio',
  '8K Master',
];

const ROW_HEIGHT = 296;
const GRID_GAP = 16;

interface AssetLibrarySectionProps {
  onInspectAssetInStudio?: (asset: DamAsset) => void;
}

export default function AssetLibrarySection({
  onInspectAssetInStudio,
}: AssetLibrarySectionProps) {
  // Filter state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<AssetCategory | 'All'>('All');
  const [format, setFormat] = useState<AssetFormat | 'All'>('All');
  const [resolution, setResolution] = useState<AssetResolution | 'All'>('All');
  const [only360, setOnly360] = useState(false);
  const [sortBy, setSortBy] = useState<AssetSortKey>('newest');
  const [showSkeleton, setShowSkeleton] = useState(false);

  // Selection & Preview state
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [previewAsset, setPreviewAsset] = useState<DamAsset | null>(null);

  // Virtualizer scroll metrics
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerSize, setContainerSize] = useState({ width: 1200, height: 640 });

  // Transfer Queue state
  const [queueOpen, setQueueOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [jobs, setJobs] = useState<TransferJob[]>(() => [
    {
      ...createTransferJob({
        id: 'seed-completed-1',
        label: 'Autumn_2026_Webshop_AVIF.zip',
        direction: 'export',
        assetCount: 48,
        formatSummary: 'AVIF · 1600w + 4K',
        totalBytes: 142_400_000,
      }),
      loadedBytes: 142_400_000,
      chunksCompleted: 18,
      totalChunks: 18,
      status: 'completed',
    },
  ]);

  // Measure virtual scroll viewport cleanly
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const measure = () => {
      setContainerSize({
        width: el.clientWidth || 1200,
        height: el.clientHeight || 640,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Tick active transfer jobs cleanly at 250ms intervals
  const hasRunningJobs = jobs.some((j) => j.status === 'running');
  useEffect(() => {
    if (!hasRunningJobs) return;
    const timer = window.setInterval(() => {
      setJobs((prev) => prev.map((job) => advanceTransferJob(job, 250)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [hasRunningJobs]);

  // Filtered 120k index
  const matchedIds = useMemo(
    () =>
      queryAssetIds({
        search,
        category,
        format,
        resolution,
        only360,
        sortBy,
      }),
    [search, category, format, resolution, only360, sortBy]
  );

  const resetScrollPosition = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    setScrollTop(0);
  };

  // Compute virtualized slice
  const vWindow = useMemo(
    () =>
      computeVirtualGridWindow({
        totalItems: matchedIds.length,
        containerWidth: containerSize.width,
        viewportHeight: containerSize.height,
        scrollTop,
        rowHeight: ROW_HEIGHT,
        gap: GRID_GAP,
        overscanRows: 2,
      }),
    [matchedIds.length, containerSize.width, containerSize.height, scrollTop]
  );

  const visibleAssets = useMemo(() => {
    const list: DamAsset[] = [];
    for (let i = vWindow.startIndex; i < vWindow.endIndex; i++) {
      list.push(getAssetById(matchedIds[i]));
    }
    return list;
  }, [matchedIds, vWindow.startIndex, vWindow.endIndex]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setFormat('All');
    setResolution('All');
    setOnly360(false);
    setSortBy('newest');
    setShowSkeleton(false);
    resetScrollPosition();
  };

  const startBatchExport = (ids: number[], customLabel?: string) => {
    const safeCount = Math.max(1, ids.length);
    const totalKb = ids.reduce((acc, id) => acc + getAssetById(id).fileSizeKb, 0);
    const simulatedBytes = Math.max(24_000_000, totalKb * 1024 * 12);

    const newJob = createTransferJob({
      id: `export-${Date.now()}`,
      label: customLabel ?? `Phiro_Export_${safeCount}_Assets.zip`,
      direction: 'export',
      assetCount: safeCount,
      formatSummary: format === 'All' ? 'AVIF + 4K Studio Bundle' : `${format} · ${resolution}`,
      totalBytes: simulatedBytes,
    });

    setJobs((prev) => [newJob, ...prev]);
    setQueueOpen(true);
  };

  const handlePresetUpload = (preset: 'fbx' | 'exr') => {
    setUploadError(null);
    const filename = preset === 'fbx' ? 'Solvang_Chair_Scan_01mm.fbx' : 'Copenhagen_Loft_8K.exr';
    const bytes = preset === 'fbx' ? 428_000_000 : 1_120_000_000;
    const validation = validateUploadFile(filename, bytes);
    if (!validation.valid) {
      setUploadError(validation.error ?? 'Invalid file.');
      return;
    }

    const newJob = createTransferJob({
      id: `upload-${Date.now()}`,
      label: validation.sanitizedName,
      direction: 'upload',
      assetCount: 1,
      formatSummary: preset === 'fbx' ? 'FBX Master -> glTF Pipeline' : 'ACEScg Linear EXR',
      totalBytes: bytes,
    });
    setJobs((prev) => [newJob, ...prev]);
  };

  const handleLocalFileSelected = (file: File) => {
    setUploadError(null);
    const validation = validateUploadFile(file.name, file.size);
    if (!validation.valid) {
      setUploadError(validation.error ?? 'Unsupported file.');
      return;
    }

    const newJob = createTransferJob({
      id: `upload-${Date.now()}`,
      label: validation.sanitizedName,
      direction: 'upload',
      assetCount: 1,
      formatSummary: 'Validated Multipart Upload',
      totalBytes: Math.max(file.size, 12_000_000),
    });
    setJobs((prev) => [newJob, ...prev]);
  };

  const handleDownloadManifest = (job: TransferJob) => {
    const manifest = {
      platform: 'Phiro Client DAM',
      jobId: job.id,
      archive: job.label,
      assetCount: job.assetCount,
      formatSummary: job.formatSummary,
      totalBytes: job.totalBytes,
      verifiedChunks: `${job.chunksCompleted}/${job.totalChunks}`,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${job.label.replace(/\.[^.]+$/, '')}_manifest.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const activeRunningCount = jobs.filter(
    (j) => j.status === 'running' || j.status === 'error'
  ).length;

  return (
    <section
      id="library"
      aria-labelledby="library-heading"
      className="py-20 scroll-mt-16 border-t border-[#E4E0D8] bg-[#FFFFFF]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <ScrollReveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-medium text-[#575651] mb-2">
                Client Media Portal · Virtualized DAM
              </p>
              <h2
                id="library-heading"
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171715]"
                style={{ textWrap: 'balance' }}
              >
                Search and export across 120,000 CGI assets without frame drops.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  startBatchExport(
                    matchedIds.slice(0, 24),
                    'Retail_Campaign_24_Assets_4K.zip'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors whitespace-nowrap shrink-0"
              >
                <FolderArchive className="w-4 h-4" />
                Batch Export 24 Assets
              </button>
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#171715] bg-[#F7F6F3] border border-[#E4E0D8] rounded-md hover:bg-[#EFECE7] transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-4 h-4" />
                Transfers &amp; Uploads
                <span className="font-mono tabular-nums text-[#234B6E]">
                  ({activeRunningCount > 0 ? `${activeRunningCount} active` : jobs.length})
                </span>
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Filter & Search Workspace Toolbar */}
        <div className="p-4 sm:p-5 bg-[#F7F6F3] border border-[#E4E0D8] rounded-xl space-y-4 mb-5">
          <div className="flex flex-col lg:flex-row gap-3">
            {/* Search input */}
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[#575651] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <label htmlFor="dam-search-input" className="sr-only">
                Search assets by SKU, collection, or material
              </label>
              <input
                id="dam-search-input"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  resetScrollPosition();
                }}
                placeholder="Search 120,000 assets by SKU (PHR-100042), collection (Oslo, Solvang), or material..."
                className="w-full h-11 pl-10 pr-4 text-sm bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715] placeholder:text-[#575651]/70 focus:border-[#234B6E]"
              />
            </div>

            {/* Facet Dropdowns */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <label className="sr-only" htmlFor="dam-format-select">
                Format filter
              </label>
              <select
                id="dam-format-select"
                value={format}
                onChange={(e) => {
                  setFormat(e.target.value as AssetFormat | 'All');
                  resetScrollPosition();
                }}
                className="h-11 px-3 text-xs font-medium bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f === 'All' ? 'All Formats' : f}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="dam-resolution-select">
                Resolution filter
              </label>
              <select
                id="dam-resolution-select"
                value={resolution}
                onChange={(e) => {
                  setResolution(e.target.value as AssetResolution | 'All');
                  resetScrollPosition();
                }}
                className="h-11 px-3 text-xs font-medium bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
              >
                {RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r === 'All' ? 'All Resolutions' : r}
                  </option>
                ))}
              </select>

              <label className="sr-only" htmlFor="dam-sort-select">
                Sort assets
              </label>
              <select
                id="dam-sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as AssetSortKey);
                  resetScrollPosition();
                }}
                className="h-11 px-3 text-xs font-medium bg-[#FFFFFF] border border-[#E4E0D8] rounded-md text-[#171715]"
              >
                <option value="newest">Sort: Recently Updated</option>
                <option value="sku_asc">Sort: SKU Ascending</option>
                <option value="size_desc">Sort: File Size (High–Low)</option>
                <option value="savings_desc">Sort: AVIF Bandwidth Savings</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Segmented Controls & Utility Toggles */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
            <div
              role="group"
              aria-label="Filter by furniture category"
              className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE7] rounded-lg w-fit"
            >
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      resetScrollPosition();
                    }}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#FFFFFF] text-[#171715] shadow-xs'
                        : 'text-[#575651] hover:text-[#171715]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#171715] font-medium">
                <input
                  type="checkbox"
                  checked={only360}
                  onChange={(e) => {
                    setOnly360(e.target.checked);
                    resetScrollPosition();
                  }}
                  className="w-4 h-4 accent-[#234B6E] rounded"
                />
                360° Turntable Ready
              </label>

              <button
                type="button"
                onClick={() => setShowSkeleton((s) => !s)}
                className="inline-flex items-center gap-1.5 text-[#575651] hover:text-[#171715] font-medium whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {showSkeleton ? 'Exit Skeleton Preview' : 'Preview Skeleton State'}
              </button>
            </div>
          </div>
        </div>

        {/* Status & Batch Selection Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 text-xs text-[#575651]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums">
            <span data-testid="dam-match-count" className="font-semibold text-[#171715]">
              {matchedIds.length.toLocaleString('en-US')} / {TOTAL_CATALOG_COUNT.toLocaleString('en-US')} assets
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {showSkeleton ? 12 : vWindow.renderedCount} DOM cards mounted ({vWindow.columns} cols)
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Row {matchedIds.length > 0 ? vWindow.startRow + 1 : 0} of{' '}
              {vWindow.totalRows.toLocaleString('en-US')}
            </span>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex items-center gap-3">
              <span className="font-mono font-medium text-[#234B6E] tabular-nums">
                {selectedIds.size} selected
              </span>
              <button
                type="button"
                onClick={() => startBatchExport(Array.from(selectedIds))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#234B6E] rounded-md hover:bg-[#171715] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Export Selected ({selectedIds.size})
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs text-[#575651] hover:text-[#171715] underline underline-offset-2"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Virtualized Scroll Viewport */}
        <div
          ref={scrollContainerRef}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          data-testid="virtualized-dam-viewport"
          aria-label="Virtualized furniture CGI asset grid"
          tabIndex={0}
          className="h-[620px] overflow-y-auto border border-[#E4E0D8] rounded-xl bg-[#F7F6F3] p-4"
        >
          {showSkeleton ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[296px] rounded-lg border border-[#E4E0D8] bg-[#FFFFFF] overflow-hidden animate-pulse"
                >
                  <div className="h-[188px] bg-[#EFECE7]" />
                  <div className="p-3.5 space-y-2.5">
                    <div className="h-4 w-3/4 bg-[#EFECE7] rounded" />
                    <div className="h-3 w-1/2 bg-[#EFECE7] rounded" />
                    <div className="h-3 w-2/3 bg-[#EFECE7] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : matchedIds.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-16">
              <p className="font-display text-lg font-semibold text-[#171715]">
                No assets match your active filters
              </p>
              <p className="text-sm text-[#575651] mt-1.5 max-w-md">
                Try broadening your search query, switching back to all formats, or clearing the
                360° turntable filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-4 py-2.5 text-xs font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div style={{ height: `${vWindow.totalHeight}px`, position: 'relative' }}>
              <div
                style={{
                  transform: `translateY(${vWindow.offsetY}px)`,
                  display: 'grid',
                  gridTemplateColumns: `repeat(${vWindow.columns}, minmax(0, 1fr))`,
                  gap: `${GRID_GAP}px`,
                }}
              >
                {visibleAssets.map((asset) => {
                  const media = MEDIA_REGISTRY[asset.mediaKey];
                  const isSelected = selectedIds.has(asset.id);

                  return (
                    <article
                      key={asset.id}
                      style={{ height: `${ROW_HEIGHT}px` }}
                      className={`group rounded-lg bg-[#FFFFFF] border transition-colors overflow-hidden flex flex-col ${
                        isSelected
                          ? 'border-[#234B6E] ring-1 ring-[#234B6E]'
                          : 'border-[#E4E0D8] hover:border-[#171715]/40'
                      }`}
                    >
                      {/* Thumbnail Container */}
                      <div className="relative h-[182px] bg-[#EFECE7] overflow-hidden shrink-0">
                        <Image
                          src={media.image}
                          alt={`${asset.title} in ${asset.material}`}
                          fill
                          loading="lazy"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          referrerPolicy="no-referrer"
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />

                        {/* Selection Checkbox */}
                        <button
                          type="button"
                          onClick={() => toggleSelect(asset.id)}
                          aria-label={`Select ${asset.title} (${asset.sku})`}
                          aria-pressed={isSelected}
                          className={`absolute top-2.5 left-2.5 w-7 h-7 rounded-md border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'bg-[#234B6E] border-[#234B6E] text-white'
                              : 'bg-white/90 border-[#171715]/30 text-[#171715]/20 hover:text-[#171715]/60 hover:border-[#171715]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>

                        {/* Quick Preview Trigger */}
                        <button
                          type="button"
                          onClick={() => setPreviewAsset(asset)}
                          aria-label={`Preview ${asset.title} (${asset.sku})`}
                          className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-[#171715]/85 text-white rounded-md opacity-95 hover:bg-[#234B6E] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect
                        </button>
                      </div>

                      {/* Clean Zero-Pill Card Body */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#171715] truncate">
                              {asset.title}
                            </h3>
                            <span className="font-mono text-[11px] text-[#575651] shrink-0 tabular-nums">
                              {asset.format}
                            </span>
                          </div>
                          <p className="text-xs text-[#575651] truncate mt-0.5">
                            {asset.material} · {asset.finish}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#EFECE7] flex items-center justify-between text-[11px] font-mono text-[#575651] tabular-nums">
                          <span>
                            {asset.sku} · {formatBytes(asset.fileSizeKb)}
                          </span>
                          <span className="text-[#234B6E]">
                            {asset.has360 ? '360°' : asset.resolution.split(' ')[0]}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Asset Preview Modal */}
      {previewAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Asset details for ${previewAsset.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewAsset(null);
          }}
        >
          <div className="bg-[#FFFFFF] border border-[#E4E0D8] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-7 relative min-h-[260px] sm:min-h-[360px] bg-[#EFECE7]">
              <Image
                src={MEDIA_REGISTRY[previewAsset.mediaKey].image}
                alt={`${previewAsset.title} high-resolution preview`}
                fill
                sizes="(max-width: 768px) 100vw, 55vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>

            <div className="md:col-span-5 p-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-[#575651] tabular-nums">
                      {previewAsset.sku} · {previewAsset.category}
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#171715] mt-1">
                      {previewAsset.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewAsset(null)}
                    aria-label="Close asset preview"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#575651] hover:bg-[#F7F6F3] hover:text-[#171715]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <dl className="mt-5 divide-y divide-[#EFECE7] text-xs">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#575651]">Material &amp; Finish</dt>
                    <dd className="font-medium text-[#171715] text-right">
                      {previewAsset.material} · {previewAsset.finish}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#575651]">Dimensions (W×D×H)</dt>
                    <dd className="font-mono tabular-nums text-[#171715]">
                      {previewAsset.physicalCm}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#575651]">Resolution &amp; Format</dt>
                    <dd className="font-mono tabular-nums text-[#171715]">
                      {previewAsset.dimensionsPx} · {previewAsset.format}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#575651]">Color Pipeline</dt>
                    <dd className="font-mono text-[#171715]">{previewAsset.colorProfile}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#575651]">AVIF Payload Savings</dt>
                    <dd className="font-mono tabular-nums text-[#15803D] font-medium">
                      −{previewAsset.avifSavingsPct}% vs PNG master
                    </dd>
                  </div>
                </dl>

                {/* Responsive srcSet delivery breakdown */}
                <div className="mt-4 pt-4 border-t border-[#E4E0D8]">
                  <p className="text-xs font-semibold text-[#171715] mb-2">
                    Responsive Delivery Variants
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums text-[#575651]">
                    <div className="p-2 rounded bg-[#F7F6F3]">400w AVIF · 18 KB</div>
                    <div className="p-2 rounded bg-[#F7F6F3]">800w AVIF · 54 KB</div>
                    <div className="p-2 rounded bg-[#F7F6F3]">1600w WebP · 192 KB</div>
                    <div className="p-2 rounded bg-[#F7F6F3]">
                      Master · {formatBytes(previewAsset.fileSizeKb)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewAsset;
                    setPreviewAsset(null);
                    startBatchExport([target.id], `${target.sku}_${target.format}_Master.zip`);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Queue Master Export ({formatBytes(previewAsset.fileSizeKb)})
                </button>
                {previewAsset.has360 && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewAsset;
                      setPreviewAsset(null);
                      onInspectAssetInStudio?.(target);
                      document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-[#171715] bg-[#F7F6F3] border border-[#E4E0D8] rounded-md hover:bg-[#EFECE7] transition-colors"
                  >
                    <RotateCw className="w-4 h-4" />
                    Open in 360° &amp; 3D Studio
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Long-running Transfer & Upload Queue Drawer */}
      <TransferQueuePanel
        open={queueOpen}
        jobs={jobs}
        onClose={() => setQueueOpen(false)}
        onTogglePause={(id) =>
          setJobs((prev) => prev.map((j) => (j.id === id ? togglePauseTransfer(j) : j)))
        }
        onRetry={(id) =>
          setJobs((prev) => prev.map((j) => (j.id === id ? retryTransferJob(j) : j)))
        }
        onCancel={(id) =>
          setJobs((prev) => prev.map((j) => (j.id === id ? cancelTransferJob(j) : j)))
        }
        onSimulateError={(id) =>
          setJobs((prev) => prev.map((j) => (j.id === id ? triggerTransferFailure(j) : j)))
        }
        onDownloadManifest={handleDownloadManifest}
        onTriggerPresetUpload={handlePresetUpload}
        onFileSelected={handleLocalFileSelected}
        uploadError={uploadError}
      />
    </section>
  );
}
