'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pause,
  Play,
  RotateCcw,
  Upload,
  X,
  FileDown,
} from 'lucide-react';
import {
  type TransferJob,
  getTransferEtaSeconds,
  getTransferProgressPct,
} from '@/lib/transferQueue';
import { formatBytes } from '@/lib/assetCatalog';

interface TransferQueuePanelProps {
  open: boolean;
  jobs: TransferJob[];
  onClose: () => void;
  onTogglePause: (id: string) => void;
  onRetry: (id: string) => void;
  onCancel: (id: string) => void;
  onSimulateError: (id: string) => void;
  onDownloadManifest: (job: TransferJob) => void;
  onTriggerPresetUpload: (preset: 'fbx' | 'exr') => void;
  onFileSelected: (file: File) => void;
  uploadError: string | null;
}

const STATUS_LABELS: Record<TransferJob['status'], { text: string; tone: string }> = {
  queued: { text: 'Queued', tone: 'text-[#575651]' },
  running: { text: 'Transferring', tone: 'text-[#234B6E]' },
  paused: { text: 'Paused', tone: 'text-[#B45309]' },
  error: { text: 'Interrupted', tone: 'text-[#B91C1C]' },
  completed: { text: 'Completed', tone: 'text-[#15803D]' },
  canceled: { text: 'Canceled', tone: 'text-[#575651]' },
};

export default function TransferQueuePanel({
  open,
  jobs,
  onClose,
  onTogglePause,
  onRetry,
  onCancel,
  onSimulateError,
  onDownloadManifest,
  onTriggerPresetUpload,
  onFileSelected,
  uploadError,
}: TransferQueuePanelProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Long-running transfer and export queue"
      className="fixed inset-0 z-50 flex justify-end bg-black/35"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] h-full border-l border-[#E4E0D8] flex flex-col shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E0D8] flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#171715]">
              Transfer &amp; Export Queue
            </h3>
            <p className="text-xs text-[#575651]">
              Resumable chunked transfers with checksum verification
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transfer queue"
            className="w-10 h-10 inline-flex items-center justify-center rounded-md text-[#575651] hover:text-[#171715] hover:bg-[#F7F6F3] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload Dropzone & Presets */}
        <div className="px-6 py-4 bg-[#F7F6F3] border-b border-[#E4E0D8] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#171715]">
              Ingest Large CAD / Render Master
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#234B6E] hover:underline cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Browse local file
              <input
                type="file"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onFileSelected(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onTriggerPresetUpload('fbx')}
              className="px-3 py-2 text-left text-xs bg-[#FFFFFF] border border-[#E4E0D8] rounded-md hover:border-[#234B6E] transition-colors"
            >
              <span className="block font-medium text-[#171715] truncate">
                Solvang_Chair_Scan.fbx
              </span>
              <span className="block font-mono text-[11px] text-[#575651] tabular-nums">
                428.0 MB · Multipart Upload
              </span>
            </button>
            <button
              type="button"
              onClick={() => onTriggerPresetUpload('exr')}
              className="px-3 py-2 text-left text-xs bg-[#FFFFFF] border border-[#E4E0D8] rounded-md hover:border-[#234B6E] transition-colors"
            >
              <span className="block font-medium text-[#171715] truncate">
                Copenhagen_Loft_8K.exr
              </span>
              <span className="block font-mono text-[11px] text-[#575651] tabular-nums">
                1.12 GB · ACEScg Linear
              </span>
            </button>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-[#B91C1C]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Job List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {jobs.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-medium text-[#171715]">No active transfers</p>
              <p className="text-xs text-[#575651] max-w-xs mx-auto">
                Select assets from the library to start a batch ZIP export, or upload a 3D master
                file above.
              </p>
            </div>
          ) : (
            jobs.map((job) => {
              const pct = getTransferProgressPct(job);
              const eta = getTransferEtaSeconds(job);
              const statusMeta = STATUS_LABELS[job.status];

              return (
                <div
                  key={job.id}
                  data-testid={`transfer-job-${job.status}`}
                  className="p-4 rounded-lg border border-[#E4E0D8] bg-[#FFFFFF] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {job.direction === 'export' ? (
                          <Download className="w-4 h-4 text-[#575651] shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#575651] shrink-0" />
                        )}
                        <p className="text-sm font-semibold text-[#171715] truncate">{job.label}</p>
                      </div>
                      <p className="text-xs text-[#575651] mt-1 font-mono tabular-nums">
                        {job.formatSummary} · {formatBytes(job.loadedBytes / 1024)} /{' '}
                        {formatBytes(job.totalBytes / 1024)} · Chunk {job.chunksCompleted}/
                        {job.totalChunks}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusMeta.tone}`}
                    >
                      {statusMeta.text}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${job.label} progress`}
                      className="h-2 w-full rounded-full bg-[#EFECE7] overflow-hidden"
                    >
                      <div
                        className={`h-full transition-all duration-150 ${
                          job.status === 'error'
                            ? 'bg-[#B91C1C]'
                            : job.status === 'completed'
                              ? 'bg-[#15803D]'
                              : job.status === 'paused'
                                ? 'bg-[#B45309]'
                                : 'bg-[#234B6E]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#575651] tabular-nums">
                      <span>{pct}%</span>
                      <span>
                        {job.status === 'running'
                          ? `${(job.speedBytesPerSec / 1_000_000).toFixed(1)} MB/s · ~${eta}s left`
                          : job.status === 'completed'
                            ? 'SHA-256 verified'
                            : job.status === 'paused'
                              ? 'Buffer held in memory'
                              : job.status === 'error'
                                ? 'Awaiting retry'
                                : 'Stopped'}
                      </span>
                    </div>
                  </div>

                  {/* Error Alert */}
                  {job.status === 'error' && job.errorMessage && (
                    <div
                      role="alert"
                      className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-[#B91C1C] flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{job.errorMessage}</span>
                    </div>
                  )}

                  {/* Job Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {(job.status === 'running' || job.status === 'paused') && (
                      <>
                        <button
                          type="button"
                          onClick={() => onTogglePause(job.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171715] bg-[#F7F6F3] border border-[#E4E0D8] rounded-md hover:bg-[#EFECE7]"
                        >
                          {job.status === 'running' ? (
                            <>
                              <Pause className="w-3.5 h-3.5" /> Pause
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5" /> Resume
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSimulateError(job.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-red-200 rounded-md hover:bg-red-50"
                        >
                          Simulate 504 Error
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancel(job.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#575651] hover:text-[#171715]"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {job.status === 'error' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onRetry(job.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#171715] rounded-md hover:bg-[#234B6E]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Retry from Chunk{' '}
                          {job.chunksCompleted}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancel(job.id)}
                          className="px-3 py-1.5 text-xs font-medium text-[#575651] hover:text-[#171715]"
                        >
                          Cancel
                        </button>
                      </>
                    )}

                    {job.status === 'completed' && (
                      <button
                        type="button"
                        onClick={() => onDownloadManifest(job)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Download Manifest JSON
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
