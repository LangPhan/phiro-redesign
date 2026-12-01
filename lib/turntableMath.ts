/**
 * Pure math utilities for the 360-degree Canvas turntable viewer:
 * frame wrapping, drag sensitivity, zoom/pan clamping, and priority frame preloading.
 */

export const TURNTABLE_FRAME_COUNT = 36;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

export function wrapFrameIndex(index: number, totalFrames = TURNTABLE_FRAME_COUNT): number {
  if (totalFrames <= 0) return 0;
  const mod = Math.round(index) % totalFrames;
  return mod < 0 ? mod + totalFrames : mod;
}

export function frameToDegrees(frameIndex: number, totalFrames = TURNTABLE_FRAME_COUNT): number {
  const safe = wrapFrameIndex(frameIndex, totalFrames);
  return Math.round((safe / totalFrames) * 360);
}

export function clampZoom(zoom: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zoom * 100) / 100));
}

export function clampPanOffset(
  panX: number,
  panY: number,
  zoom: number,
  viewportWidth: number,
  viewportHeight: number
): { x: number; y: number } {
  const safeZoom = clampZoom(zoom);
  if (safeZoom <= 1) return { x: 0, y: 0 };

  const maxPanX = ((safeZoom - 1) * viewportWidth) / 2;
  const maxPanY = ((safeZoom - 1) * viewportHeight) / 2;

  return {
    x: Math.max(-maxPanX, Math.min(maxPanX, panX)),
    y: Math.max(-maxPanY, Math.min(maxPanY, panY)),
  };
}

/**
 * Compute optimal progressive preload order for a 360-degree render sequence:
 * 1. Initial frame
 * 2. Cardinal angles (90°, 180°, 270°) so scrubbing immediately hits crisp anchors
 * 3. Interleaved octants, then outward neighbors for gap-free rotation.
 */
export function computePreloadOrder(startFrame = 0, totalFrames = TURNTABLE_FRAME_COUNT): number[] {
  const seen = new Set<number>();
  const order: number[] = [];

  const push = (idx: number) => {
    const wrapped = wrapFrameIndex(idx, totalFrames);
    if (!seen.has(wrapped)) {
      seen.add(wrapped);
      order.push(wrapped);
    }
  };

  push(startFrame);

  // Cardinal angles (every 90 degrees)
  const quarter = Math.max(1, Math.floor(totalFrames / 4));
  for (let i = 1; i < 4; i++) {
    push(startFrame + i * quarter);
  }

  // Interleaved step passes (step 4, step 2, then fill remaining)
  for (const step of [4, 2, 1]) {
    for (let offset = 1; offset <= Math.ceil(totalFrames / 2); offset += step) {
      push(startFrame + offset);
      push(startFrame - offset);
    }
  }

  // Guarantee complete coverage even for non-power-of-2 counts
  for (let i = 0; i < totalFrames; i++) {
    push(startFrame + i);
  }

  return order;
}

/**
 * Convert horizontal pointer drag distance into continuous frame delta.
 */
export function dragDeltaToFrameStep(deltaPx: number, pixelsPerFrame = 14): number {
  if (pixelsPerFrame <= 0) return 0;
  return deltaPx / pixelsPerFrame;
}
