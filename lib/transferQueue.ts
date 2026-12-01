export type TransferDirection = 'export' | 'upload';
export type TransferStatus = 'queued' | 'running' | 'paused' | 'error' | 'completed' | 'canceled';

export interface TransferJob {
  id: string;
  label: string;
  direction: TransferDirection;
  assetCount: number;
  formatSummary: string;
  totalBytes: number;
  loadedBytes: number;
  speedBytesPerSec: number;
  status: TransferStatus;
  errorMessage?: string;
  createdAt: string;
  chunksCompleted: number;
  totalChunks: number;
}

export function createTransferJob(params: {
  id: string;
  label: string;
  direction: TransferDirection;
  assetCount: number;
  formatSummary: string;
  totalBytes: number;
  createdAt?: string;
}): TransferJob {
  const safeBytes = Math.max(1024, Math.round(params.totalBytes));
  const totalChunks = Math.max(4, Math.min(64, Math.ceil(safeBytes / (8 * 1024 * 1024))));
  return {
    id: params.id,
    label: params.label,
    direction: params.direction,
    assetCount: Math.max(1, params.assetCount),
    formatSummary: params.formatSummary,
    totalBytes: safeBytes,
    loadedBytes: 0,
    speedBytesPerSec: params.direction === 'export' ? 28_500_000 : 16_200_000,
    status: 'running',
    createdAt: params.createdAt ?? new Date().toISOString(),
    chunksCompleted: 0,
    totalChunks,
  };
}

/**
 * Pure state-transition tick for chunked transfer progress.
 */
export function advanceTransferJob(
  job: TransferJob,
  deltaMs: number,
  options?: { failAtRatio?: number }
): TransferJob {
  if (job.status !== 'running') return job;

  const deltaSec = Math.max(0.01, deltaMs / 1000);
  const stepBytes = Math.round(job.speedBytesPerSec * deltaSec);
  const nextLoaded = Math.min(job.totalBytes, job.loadedBytes + stepBytes);
  const ratio = nextLoaded / job.totalBytes;

  if (options?.failAtRatio !== undefined && ratio >= options.failAtRatio && job.loadedBytes / job.totalBytes < options.failAtRatio) {
    return {
      ...job,
      loadedBytes: Math.round(job.totalBytes * options.failAtRatio),
      chunksCompleted: Math.floor(job.totalChunks * options.failAtRatio),
      status: 'error',
      errorMessage: 'Chunk checksum mismatch (HTTP 503 Gateway Timeout). Resume from last verified chunk.',
    };
  }

  const chunksCompleted = Math.min(
    job.totalChunks,
    Math.floor((nextLoaded / job.totalBytes) * job.totalChunks)
  );

  if (nextLoaded >= job.totalBytes) {
    return {
      ...job,
      loadedBytes: job.totalBytes,
      chunksCompleted: job.totalChunks,
      status: 'completed',
      errorMessage: undefined,
    };
  }

  return {
    ...job,
    loadedBytes: nextLoaded,
    chunksCompleted,
    errorMessage: undefined,
  };
}

export function togglePauseTransfer(job: TransferJob): TransferJob {
  if (job.status === 'running') return { ...job, status: 'paused' };
  if (job.status === 'paused') return { ...job, status: 'running', errorMessage: undefined };
  return job;
}

export function retryTransferJob(job: TransferJob): TransferJob {
  if (job.status !== 'error') return job;
  return {
    ...job,
    status: 'running',
    errorMessage: undefined,
  };
}

export function cancelTransferJob(job: TransferJob): TransferJob {
  if (job.status === 'completed') return job;
  return {
    ...job,
    status: 'canceled',
    errorMessage: undefined,
  };
}

export function triggerTransferFailure(job: TransferJob, reason?: string): TransferJob {
  if (job.status === 'completed' || job.status === 'canceled') return job;
  return {
    ...job,
    status: 'error',
    errorMessage:
      reason ?? 'Upstream NGINX chunk timeout (HTTP 504). Partial chunks preserved for resumable retry.',
  };
}

export function getTransferProgressPct(job: TransferJob): number {
  if (job.totalBytes <= 0) return 0;
  return Math.min(100, Math.round((job.loadedBytes / job.totalBytes) * 100));
}

export function getTransferEtaSeconds(job: TransferJob): number {
  if (job.status !== 'running' || job.speedBytesPerSec <= 0) return 0;
  const remaining = Math.max(0, job.totalBytes - job.loadedBytes);
  return Math.ceil(remaining / job.speedBytesPerSec);
}
