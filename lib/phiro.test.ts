import test from 'node:test';
import assert from 'node:assert/strict';

import { computeVirtualGridWindow, getResponsiveColumns } from './virtualizer';
import {
  TOTAL_CATALOG_COUNT,
  formatBytes,
  getAssetById,
  queryAssetIds,
} from './assetCatalog';
import {
  advanceTransferJob,
  cancelTransferJob,
  createTransferJob,
  getTransferProgressPct,
  retryTransferJob,
  togglePauseTransfer,
  triggerTransferFailure,
} from './transferQueue';
import {
  TURNTABLE_FRAME_COUNT,
  clampPanOffset,
  clampZoom,
  computePreloadOrder,
  frameToDegrees,
  wrapFrameIndex,
} from './turntableMath';
import {
  sanitizeFilename,
  validateReviewRequest,
  validateUploadFile,
} from './validators';

test('virtualizer computes responsive column counts accurately', () => {
  assert.equal(getResponsiveColumns(1280), 4);
  assert.equal(getResponsiveColumns(800), 3);
  assert.equal(getResponsiveColumns(500), 2);
  assert.equal(getResponsiveColumns(360), 1);
});

test('virtualizer bounds rendered DOM slice for 120,000 items', () => {
  const win = computeVirtualGridWindow({
    totalItems: 120_000,
    containerWidth: 1200,
    viewportHeight: 680,
    scrollTop: 50_000,
    rowHeight: 300,
    gap: 16,
    overscanRows: 2,
  });

  assert.equal(win.columns, 4);
  assert.equal(win.totalRows, 30_000);
  assert.ok(win.renderedCount > 0 && win.renderedCount <= 36);
  assert.ok(win.startIndex > 0);
  assert.ok(win.endIndex <= 120_000);
});

test('virtualizer handles empty state cleanly', () => {
  const win = computeVirtualGridWindow({
    totalItems: 0,
    containerWidth: 1200,
    viewportHeight: 680,
    scrollTop: 0,
    rowHeight: 300,
    gap: 16,
  });
  assert.equal(win.renderedCount, 0);
  assert.equal(win.totalHeight, 0);
});

test('asset catalog deterministically serves and filters 120,000 assets', () => {
  const first = getAssetById(0);
  assert.equal(first.sku, 'PHR-100001');
  assert.ok(first.title.length > 0);

  const all = queryAssetIds({
    search: '',
    category: 'All',
    format: 'All',
    resolution: 'All',
    only360: false,
    sortBy: 'newest',
  });
  assert.equal(all.length, TOTAL_CATALOG_COUNT);

  const osloSeating = queryAssetIds({
    search: 'Oslo',
    category: 'Seating',
    format: 'AVIF',
    resolution: 'All',
    only360: true,
    sortBy: 'sku_asc',
  });
  assert.ok(osloSeating.length > 0 && osloSeating.length < TOTAL_CATALOG_COUNT);
  const sample = getAssetById(osloSeating[0]);
  assert.equal(sample.category, 'Seating');
  assert.equal(sample.format, 'AVIF');
  assert.equal(sample.has360, true);
  assert.ok(sample.collection.toLowerCase().includes('oslo'));

  assert.equal(formatBytes(512), '512 KB');
  assert.equal(formatBytes(2048), '2.0 MB');
});

test('transfer queue supports chunked progress, pause, failure recovery, and completion', () => {
  let job = createTransferJob({
    id: 'job-1',
    label: 'Batch Export (24 Assets)',
    direction: 'export',
    assetCount: 24,
    formatSummary: 'AVIF + 4K EXR',
    totalBytes: 100_000_000,
  });

  assert.equal(job.status, 'running');
  assert.equal(getTransferProgressPct(job), 0);

  job = advanceTransferJob(job, 1000);
  assert.ok(job.loadedBytes > 0 && job.loadedBytes < job.totalBytes);

  job = togglePauseTransfer(job);
  assert.equal(job.status, 'paused');
  const frozenBytes = job.loadedBytes;
  job = advanceTransferJob(job, 1000);
  assert.equal(job.loadedBytes, frozenBytes);

  job = togglePauseTransfer(job);
  job = triggerTransferFailure(job);
  assert.equal(job.status, 'error');
  assert.ok(job.errorMessage && job.errorMessage.length > 0);

  job = retryTransferJob(job);
  assert.equal(job.status, 'running');
  job = advanceTransferJob(job, 10_000);
  assert.equal(job.status, 'completed');
  assert.equal(getTransferProgressPct(job), 100);

  const canceled = cancelTransferJob(
    createTransferJob({
      id: 'job-2',
      label: 'Upload',
      direction: 'upload',
      assetCount: 1,
      formatSummary: 'GLB',
      totalBytes: 5_000_000,
    })
  );
  assert.equal(canceled.status, 'canceled');
});

test('turntable math wraps frames, clamps pan/zoom, and schedules all 36 frames', () => {
  assert.equal(wrapFrameIndex(-1, 36), 35);
  assert.equal(wrapFrameIndex(37, 36), 1);
  assert.equal(frameToDegrees(9, 36), 90);
  assert.equal(clampZoom(4.5), 3);
  assert.equal(clampZoom(0.2), 1);

  const panAt1x = clampPanOffset(200, -150, 1, 800, 600);
  assert.deepEqual(panAt1x, { x: 0, y: 0 });

  const panAt2x = clampPanOffset(999, -999, 2, 800, 600);
  assert.deepEqual(panAt2x, { x: 400, y: -300 });

  const order = computePreloadOrder(0, TURNTABLE_FRAME_COUNT);
  assert.equal(order.length, TURNTABLE_FRAME_COUNT);
  assert.equal(new Set(order).size, TURNTABLE_FRAME_COUNT);
  assert.equal(order[0], 0);
  assert.equal(order[1], 9);
  assert.equal(order[2], 18);
  assert.equal(order[3], 27);
});

test('validators sanitize XSS filenames and enforce form constraints', () => {
  const safe = sanitizeFilename('../../<script>alert(1)</script>chair.glb');
  assert.equal(safe, 'scriptchair.glb');
  assert.ok(!safe.includes('<') && !safe.includes('>') && !safe.includes('..'));
  assert.equal(validateUploadFile('solvang_chair.glb', 1024 * 500).valid, true);
  assert.equal(validateUploadFile('malware.exe', 1024).valid, false);
  assert.equal(validateUploadFile('empty.exr', 0).valid, false);

  const badForm = validateReviewRequest({
    name: 'A',
    email: 'invalid-email',
    company: '',
    focusArea: 'DAM',
    message: 'Hi',
  });
  assert.ok(badForm.name && badForm.email && badForm.message);

  const goodForm = validateReviewRequest({
    name: 'Mads Lindholm',
    email: 'mads@phiro.dk',
    company: 'Phiro ApS',
    focusArea: 'Frontend Engineering',
    message: 'Would love to review your 360 Canvas architecture and virtualized DAM.',
  });
  assert.deepEqual(goodForm, {});
});
