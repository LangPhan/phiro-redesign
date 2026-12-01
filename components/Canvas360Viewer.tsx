'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  TURNTABLE_FRAME_COUNT,
  clampPanOffset,
  clampZoom,
  computePreloadOrder,
  dragDeltaToFrameStep,
  frameToDegrees,
  wrapFrameIndex,
} from '@/lib/turntableMath';

export interface StudioFinishPreset {
  id: string;
  name: string;
  woodLabel: string;
  fabricLabel: string;
  woodHex: string;
  woodShadowHex: string;
  fabricHex: string;
  fabricShadeHex: string;
  metalHex: string;
}

export const STUDIO_FINISHES: readonly StudioFinishPreset[] = [
  {
    id: 'oak-boucle',
    name: 'Nordic Oak & Chalk Bouclé',
    woodLabel: 'Soaped White Oak',
    fabricLabel: 'Kvadrat Chalk Bouclé',
    woodHex: '#C5A276',
    woodShadowHex: '#8C6B43',
    fabricHex: '#EDE9DF',
    fabricShadeHex: '#CBC4B6',
    metalHex: '#B69A64',
  },
  {
    id: 'walnut-linen',
    name: 'Smoked Walnut & Warm Sand',
    woodLabel: 'Smoked Walnut',
    fabricLabel: 'Belgian Sand Linen',
    woodHex: '#684732',
    woodShadowHex: '#3E281B',
    fabricHex: '#D8CEBC',
    fabricShadeHex: '#AFA28D',
    metalHex: '#9C804D',
  },
  {
    id: 'ash-moss',
    name: 'Charcoal Ash & Moss Wool',
    woodLabel: 'Stained Charcoal Ash',
    fabricLabel: 'Hallingdal Moss Wool',
    woodHex: '#2F2F2D',
    woodShadowHex: '#181817',
    fabricHex: '#6F7B68',
    fabricShadeHex: '#4B5546',
    metalHex: '#A6936B',
  },
  {
    id: 'oak-cognac',
    name: 'Natural Oak & Cognac Leather',
    woodLabel: 'Natural Oil Oak',
    fabricLabel: 'Aniline Cognac Leather',
    woodHex: '#BE9A6B',
    woodShadowHex: '#84633B',
    fabricHex: '#9F5C38',
    fabricShadeHex: '#6E3B21',
    metalHex: '#B89D68',
  },
] as const;

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface BoxPart {
  center: Vec3;
  size: Vec3;
  rotX?: number;
  kind: 'wood' | 'fabric' | 'metal';
}

// 11-part architectural Scandinavian Lounge Chair geometry projected across 36 studio turntable angles
const CHAIR_PARTS: readonly BoxPart[] = [
  // 4 splayed legs
  { center: { x: -0.62, y: -0.52, z: 0.56 }, size: { x: 0.08, y: 0.96, z: 0.08 }, kind: 'wood' },
  { center: { x: 0.62, y: -0.52, z: 0.56 }, size: { x: 0.08, y: 0.96, z: 0.08 }, kind: 'wood' },
  { center: { x: -0.62, y: -0.52, z: -0.56 }, size: { x: 0.08, y: 0.96, z: 0.08 }, kind: 'wood' },
  { center: { x: 0.62, y: -0.52, z: -0.56 }, size: { x: 0.08, y: 0.96, z: 0.08 }, kind: 'wood' },
  // 4 brass ferrules
  { center: { x: -0.62, y: -0.96, z: 0.56 }, size: { x: 0.085, y: 0.1, z: 0.085 }, kind: 'metal' },
  { center: { x: 0.62, y: -0.96, z: 0.56 }, size: { x: 0.085, y: 0.1, z: 0.085 }, kind: 'metal' },
  { center: { x: -0.62, y: -0.96, z: -0.56 }, size: { x: 0.085, y: 0.1, z: 0.085 }, kind: 'metal' },
  { center: { x: 0.62, y: -0.96, z: -0.56 }, size: { x: 0.085, y: 0.1, z: 0.085 }, kind: 'metal' },
  // Side frame rails
  { center: { x: -0.62, y: -0.22, z: 0 }, size: { x: 0.08, y: 0.1, z: 1.18 }, kind: 'wood' },
  { center: { x: 0.62, y: -0.22, z: 0 }, size: { x: 0.08, y: 0.1, z: 1.18 }, kind: 'wood' },
  // Front & rear rails
  { center: { x: 0, y: -0.22, z: 0.55 }, size: { x: 1.24, y: 0.09, z: 0.08 }, kind: 'wood' },
  { center: { x: 0, y: -0.22, z: -0.55 }, size: { x: 1.24, y: 0.09, z: 0.08 }, kind: 'wood' },
  // Sculpted armrests
  { center: { x: -0.64, y: 0.25, z: 0.02 }, size: { x: 0.1, y: 0.08, z: 1.22 }, kind: 'wood' },
  { center: { x: 0.64, y: 0.25, z: 0.02 }, size: { x: 0.1, y: 0.08, z: 1.22 }, kind: 'wood' },
  // Armrest supports
  { center: { x: -0.62, y: 0.02, z: 0.54 }, size: { x: 0.075, y: 0.44, z: 0.075 }, kind: 'wood' },
  { center: { x: 0.62, y: 0.02, z: 0.54 }, size: { x: 0.075, y: 0.44, z: 0.075 }, kind: 'wood' },
  { center: { x: -0.62, y: 0.05, z: -0.52 }, size: { x: 0.075, y: 0.5, z: 0.075 }, kind: 'wood' },
  { center: { x: 0.62, y: 0.05, z: -0.52 }, size: { x: 0.075, y: 0.5, z: 0.075 }, kind: 'wood' },
  // Seat cushion
  { center: { x: 0, y: -0.02, z: 0.06 }, size: { x: 1.16, y: 0.28, z: 1.14 }, kind: 'fabric' },
  // Backrest cushion (reclined)
  { center: { x: 0, y: 0.56, z: -0.44 }, size: { x: 1.14, y: 0.94, z: 0.24 }, rotX: -0.22, kind: 'fabric' },
  // Lumbar pillow
  { center: { x: 0, y: 0.24, z: -0.24 }, size: { x: 0.88, y: 0.3, z: 0.18 }, rotX: -0.15, kind: 'fabric' },
];

const FACES: readonly { indices: [number, number, number, number]; normal: Vec3 }[] = [
  { indices: [4, 5, 6, 7], normal: { x: 0, y: 0, z: 1 } }, // front
  { indices: [1, 0, 3, 2], normal: { x: 0, y: 0, z: -1 } }, // back
  { indices: [3, 7, 6, 2], normal: { x: 0, y: 1, z: 0 } }, // top
  { indices: [0, 1, 5, 4], normal: { x: 0, y: -1, z: 0 } }, // bottom
  { indices: [1, 5, 6, 2], normal: { x: 1, y: 0, z: 0 } }, // right
  { indices: [0, 4, 7, 3], normal: { x: -1, y: 0, z: 0 } }, // left
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeColor(baseHex: string, shadowHex: string, intensity: number): string {
  const t = Math.max(0, Math.min(1, intensity));
  const [r1, g1, b1] = hexToRgb(shadowHex);
  const [r2, g2, b2] = hexToRgb(baseHex);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Render one high-resolution 360-degree turntable frame into an offscreen HTMLCanvasElement
 * simulating a studio CGI render pass ready for zero-jank frame scrubbing.
 */
function renderTurntableFrameCanvas(
  frameIndex: number,
  finish: StudioFinishPreset,
  width = 960,
  height = 640
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Studio cyclorama backdrop
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.38,
    40,
    width * 0.5,
    height * 0.52,
    width * 0.72
  );
  bg.addColorStop(0, '#FCFBF9');
  bg.addColorStop(0.65, '#F2EFE9');
  bg.addColorStop(1, '#E5E0D6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Studio floor horizon line
  const floorGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
  floorGrad.addColorStop(0, 'rgba(220, 214, 203, 0)');
  floorGrad.addColorStop(0.4, 'rgba(216, 210, 199, 0.45)');
  floorGrad.addColorStop(1, 'rgba(202, 195, 184, 0.72)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height * 0.62, width, height * 0.38);

  // Turntable yaw angle
  const yaw = (frameIndex / TURNTABLE_FRAME_COUNT) * Math.PI * 2 + 0.55;
  const pitch = 0.25;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Soft studio contact shadow ellipse
  ctx.save();
  ctx.translate(width * 0.5, height * 0.745);
  const shadowGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, 215);
  shadowGrad.addColorStop(0, 'rgba(23, 23, 21, 0.24)');
  shadowGrad.addColorStop(0.55, 'rgba(23, 23, 21, 0.10)');
  shadowGrad.addColorStop(1, 'rgba(23, 23, 21, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.scale(1, 0.34);
  ctx.beginPath();
  ctx.arc(0, 0, 215, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle calibration turntable ring on studio floor
  ctx.save();
  ctx.translate(width * 0.5, height * 0.75);
  ctx.scale(1, 0.28);
  ctx.strokeStyle = 'rgba(23, 23, 21, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 238, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Studio key light direction (normalized)
  const lightDir = { x: 0.48, y: 0.74, z: 0.47 };

  const projectPoint = (p: Vec3): { sx: number; sy: number; z: number } => {
    // Rotate around Y (turntable)
    const x1 = p.x * cosY - p.z * sinY;
    const z1 = p.x * sinY + p.z * cosY;
    const y1 = p.y;

    // Tilt camera pitch
    const y2 = y1 * cosP - z1 * sinP;
    const z2 = y1 * sinP + z1 * cosP;

    const camDist = 4.6;
    const focal = 660;
    const inv = focal / (camDist - z2);
    return {
      sx: width * 0.5 + x1 * inv,
      sy: height * 0.53 - y2 * inv,
      z: z2,
    };
  };

  interface DrawPoly {
    points: { sx: number; sy: number }[];
    depth: number;
    fill: string;
    stroke: string;
  }

  const polygons: DrawPoly[] = [];

  for (const part of CHAIR_PARTS) {
    const hx = part.size.x / 2;
    const hy = part.size.y / 2;
    const hz = part.size.z / 2;
    const rx = part.rotX ?? 0;
    const cosR = Math.cos(rx);
    const sinR = Math.sin(rx);

    const localCorners: Vec3[] = [
      { x: -hx, y: -hy, z: -hz },
      { x: hx, y: -hy, z: -hz },
      { x: hx, y: hy, z: -hz },
      { x: -hx, y: hy, z: -hz },
      { x: -hx, y: -hy, z: hz },
      { x: hx, y: -hy, z: hz },
      { x: hx, y: hy, z: hz },
      { x: -hx, y: hy, z: hz },
    ];

    const worldCorners = localCorners.map((v) => {
      const yr = v.y * cosR - v.z * sinR;
      const zr = v.y * sinR + v.z * cosR;
      return {
        x: v.x + part.center.x,
        y: yr + part.center.y,
        z: zr + part.center.z,
      };
    });

    const projected = worldCorners.map(projectPoint);

    for (const face of FACES) {
      // Transform normal by part rotX then turntable yaw & pitch
      const ny0 = face.normal.y * cosR - face.normal.z * sinR;
      const nz0 = face.normal.y * sinR + face.normal.z * cosR;
      const nx1 = face.normal.x * cosY - nz0 * sinY;
      const nz1 = face.normal.x * sinY + nz0 * cosY;
      const ny2 = ny0 * cosP - nz1 * sinP;
      const nz2 = ny0 * sinP + nz1 * cosP;

      // Backface culling in view space
      if (nz2 <= -0.05) continue;

      const pts = face.indices.map((idx) => projected[idx]);
      const avgDepth = pts.reduce((sum, pt) => sum + pt.z, 0) / 4;

      // Lambertian + studio wrap lighting
      const ndotl = nx1 * lightDir.x + ny2 * lightDir.y + nz2 * lightDir.z;
      const wrapLight = Math.max(0.15, Math.min(1, ndotl * 0.62 + 0.48));

      let fill = '#D4CEC3';
      let stroke = 'rgba(23,23,21,0.12)';
      if (part.kind === 'wood') {
        fill = shadeColor(finish.woodHex, finish.woodShadowHex, wrapLight);
        stroke = 'rgba(40, 28, 16, 0.18)';
      } else if (part.kind === 'fabric') {
        fill = shadeColor(finish.fabricHex, finish.fabricShadeHex, wrapLight);
        stroke = 'rgba(30, 28, 24, 0.10)';
      } else {
        fill = shadeColor(finish.metalHex, '#4A3C22', wrapLight * 1.05);
        stroke = 'rgba(30, 24, 12, 0.25)';
      }

      polygons.push({
        points: pts,
        depth: avgDepth,
        fill,
        stroke,
      });
    }
  }

  // Painter's algorithm sort (back to front)
  polygons.sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = 'round';
  for (const poly of polygons) {
    ctx.beginPath();
    ctx.moveTo(poly.points[0].sx, poly.points[0].sy);
    for (let i = 1; i < poly.points.length; i++) {
      ctx.lineTo(poly.points[i].sx, poly.points[i].sy);
    }
    ctx.closePath();
    ctx.fillStyle = poly.fill;
    ctx.fill();
    ctx.strokeStyle = poly.stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  return off;
}

interface Canvas360ViewerProps {
  finish: StudioFinishPreset;
  productTitle: string;
  productSku: string;
}

export default function Canvas360Viewer({
  finish,
  productTitle,
  productSku,
}: Canvas360ViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCacheRef = useRef<Map<number, HTMLCanvasElement>>(new Map());

  const [frameIndex, setFrameIndex] = useState(0);
  const [loadedCount, setLoadedCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [autoSpin, setAutoSpin] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  // Pointer drag state stored in refs to avoid re-render churn
  const dragRef = useRef({
    active: false,
    mode: 'rotate' as 'rotate' | 'pan',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    accumulatedFrames: 0,
    velocity: 0,
  });

  const currentFrameRef = useRef(0);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    currentFrameRef.current = frameIndex;
    zoomRef.current = zoom;
    panRef.current = pan;
  }, [frameIndex, zoom, pan]);

  const drawActiveFrame = useCallback(
    (idx: number, z: number, p: { x: number; y: number }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.round(rect.width * dpr));
      const targetH = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.clearRect(0, 0, targetW, targetH);

      const wrapped = wrapFrameIndex(idx, TURNTABLE_FRAME_COUNT);
      let source = frameCacheRef.current.get(wrapped);
      if (!source) {
        source = renderTurntableFrameCanvas(wrapped, finish);
        frameCacheRef.current.set(wrapped, source);
      }

      // Fit cover/contain cleanly with zoom & pan transform
      const scale = Math.min(targetW / source.width, targetH / source.height) * z;
      const drawW = source.width * scale;
      const drawH = source.height * scale;
      const drawX = (targetW - drawW) / 2 + p.x * dpr;
      const drawY = (targetH - drawH) / 2 + p.y * dpr;

      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(source, drawX, drawY, drawW, drawH);
      ctx.restore();
    },
    [finish]
  );

  // Progressive priority-ring frame preloader whenever finish changes
  useEffect(() => {
    let cancelled = false;
    let timerId = 0;
    frameCacheRef.current.clear();

    const order = computePreloadOrder(currentFrameRef.current, TURNTABLE_FRAME_COUNT);
    let cursor = 0;

    const loadBatch = () => {
      if (cancelled) return;
      const batchEnd = Math.min(order.length, cursor + 4);
      for (let i = cursor; i < batchEnd; i++) {
        const f = order[i];
        if (!frameCacheRef.current.has(f)) {
          frameCacheRef.current.set(f, renderTurntableFrameCanvas(f, finish));
        }
      }
      cursor = batchEnd;
      setLoadedCount(frameCacheRef.current.size);
      drawActiveFrame(currentFrameRef.current, zoomRef.current, panRef.current);

      if (cursor < order.length) {
        timerId = window.setTimeout(loadBatch, 18);
      }
    };

    timerId = window.setTimeout(loadBatch, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [finish, drawActiveFrame]);

  // Redraw when frame, zoom, or pan changes
  useEffect(() => {
    drawActiveFrame(frameIndex, zoom, pan);
  }, [frameIndex, zoom, pan, drawActiveFrame]);

  // Resize observer to keep canvas crisp across desktop/tablet/mobile
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const obs = new ResizeObserver(() => {
      drawActiveFrame(currentFrameRef.current, zoomRef.current, panRef.current);
    });
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [drawActiveFrame]);

  // Auto-spin timer
  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      setFrameIndex((f) => wrapFrameIndex(f + 1, TURNTABLE_FRAME_COUNT));
    }, 85);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  const handleZoomChange = (nextZoom: number) => {
    const clamped = clampZoom(nextZoom);
    const rect = canvasRef.current?.getBoundingClientRect();
    setZoom(clamped);
    setPan((prev) =>
      clampPanOffset(prev.x, prev.y, clamped, rect?.width ?? 800, rect?.height ?? 520)
    );
  };

  const resetView = () => {
    setAutoSpin(false);
    setFrameIndex(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveHotspot(null);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setAutoSpin(false);
    dragRef.current = {
      active: true,
      mode: zoomRef.current > 1.05 && e.shiftKey ? 'pan' : 'rotate',
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      accumulatedFrames: 0,
      velocity: 0,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    if (dragRef.current.mode === 'pan' || (zoomRef.current > 1.25 && Math.abs(dy) > Math.abs(dx) * 1.4)) {
      const rect = e.currentTarget.getBoundingClientRect();
      setPan((prev) =>
        clampPanOffset(prev.x + dx, prev.y + dy, zoomRef.current, rect.width, rect.height)
      );
      return;
    }

    const step = dragDeltaToFrameStep(dx, 12);
    dragRef.current.accumulatedFrames += step;
    const wholeSteps = Math.trunc(dragRef.current.accumulatedFrames);
    if (wholeSteps !== 0) {
      dragRef.current.accumulatedFrames -= wholeSteps;
      setFrameIndex((prev) => wrapFrameIndex(prev + wholeSteps, TURNTABLE_FRAME_COUNT));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Pointer already released
      }
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || zoomRef.current > 1) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      handleZoomChange(zoomRef.current + delta);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setAutoSpin(false);
      setFrameIndex((f) => wrapFrameIndex(f + 1, TURNTABLE_FRAME_COUNT));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setAutoSpin(false);
      setFrameIndex((f) => wrapFrameIndex(f - 1, TURNTABLE_FRAME_COUNT));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoomChange(zoom + 0.25);
    } else if (e.key === '-') {
      e.preventDefault();
      handleZoomChange(zoom - 0.25);
    } else if (e.key === ' ') {
      e.preventDefault();
      setAutoSpin((s) => !s);
    } else if (e.key.toLowerCase() === 'r') {
      resetView();
    }
  };

  const degrees = frameToDegrees(frameIndex, TURNTABLE_FRAME_COUNT);
  const preloadPct = Math.round((loadedCount / TURNTABLE_FRAME_COUNT) * 100);

  return (
    <div
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={`Interactive 360 degree Canvas viewer for ${productTitle}. Use left and right arrow keys to rotate, plus and minus to zoom.`}
      className="relative bg-[#F2EFE9] rounded-xl border border-[#E4E0D8] overflow-hidden focus-visible:ring-2 focus-visible:ring-[#234B6E]"
    >
      {/* Top Studio Metadata Bar */}
      <div className="px-4 sm:px-5 py-3 bg-[#FFFFFF] border-b border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-[#171715]">{productTitle}</span>
          <span aria-hidden="true" className="text-[#575651]">·</span>
          <span className="font-mono text-[#575651] tabular-nums">{productSku}</span>
          <span aria-hidden="true" className="text-[#575651]">·</span>
          <span className="text-[#575651]">{finish.name}</span>
        </div>

        <div className="flex items-center gap-4 font-mono text-[11px] text-[#575651] tabular-nums">
          <span data-testid="canvas360-frame-readout">
            Frame {String(frameIndex + 1).padStart(2, '0')}/{TURNTABLE_FRAME_COUNT} · {degrees}°
          </span>
          <span data-testid="canvas360-zoom-readout">{zoom.toFixed(2)}×</span>
          <span data-testid="canvas360-preload-readout">
            Cache {loadedCount}/{TURNTABLE_FRAME_COUNT} ({preloadPct}%)
          </span>
        </div>
      </div>

      {/* Main Canvas Stage */}
      <div className="relative h-[400px] sm:h-[480px] select-none touch-none">
        <canvas
          ref={canvasRef}
          data-testid="canvas-360-stage"
          data-frame={frameIndex}
          data-zoom={zoom.toFixed(2)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          className="w-full h-full block cursor-grab active:cursor-grabbing"
        />

        {/* Progressive Preload Thin Track */}
        {loadedCount < TURNTABLE_FRAME_COUNT && (
          <div className="absolute top-0 inset-x-0 h-1 bg-[#E4E0D8]">
            <div
              className="h-full bg-[#234B6E] transition-all duration-100"
              style={{ width: `${preloadPct}%` }}
            />
          </div>
        )}

        {/* Accessible Semantic Hotspots (visible at 1x zoom) */}
        {showHotspots && zoom <= 1.25 && (
          <>
            <button
              type="button"
              onClick={() => setActiveHotspot((h) => (h === 'fabric' ? null : 'fabric'))}
              aria-label="Inspect upholstery weave specification"
              className="absolute top-[36%] left-[52%] -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-medium bg-[#171715]/88 text-white rounded-md hover:bg-[#234B6E] transition-colors shadow-sm"
            >
              Upholstery
            </button>
            <button
              type="button"
              onClick={() => setActiveHotspot((h) => (h === 'joinery' ? null : 'joinery'))}
              aria-label="Inspect solid timber joinery specification"
              className="absolute top-[59%] left-[37%] -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-medium bg-[#171715]/88 text-white rounded-md hover:bg-[#234B6E] transition-colors shadow-sm"
            >
              Timber Frame
            </button>
          </>
        )}

        {/* Active Hotspot Callout */}
        {activeHotspot && (
          <div className="absolute top-4 left-4 max-w-xs p-3.5 bg-[#FFFFFF] border border-[#E4E0D8] rounded-lg shadow-md text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[#171715]">
                {activeHotspot === 'fabric' ? finish.fabricLabel : finish.woodLabel}
              </p>
              <button
                type="button"
                onClick={() => setActiveHotspot(null)}
                className="text-[#575651] hover:text-[#171715]"
                aria-label="Close specification note"
              >
                ×
              </button>
            </div>
            <p className="text-[#575651] leading-relaxed">
              {activeHotspot === 'fabric'
                ? 'Scanned at 0.1 mm resolution with micro-weave roughness and diffuse anisotropy calibrated to ISO 12647.'
                : 'Mortise-and-tenon solid timber chassis finished with brass ferrules; physical dimensions 76 × 82 × 78 cm.'}
            </p>
          </div>
        )}

        {/* Drag Hint */}
        <div className="pointer-events-none absolute bottom-3 left-4 text-[11px] text-[#575651] bg-[#FFFFFF]/90 border border-[#E4E0D8] px-2.5 py-1 rounded">
          Drag horizontally to rotate 360° · Shift+Drag to pan when zoomed
        </div>
      </div>

      {/* Interactive Turntable Control Bar */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#FFFFFF] border-t border-[#E4E0D8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoSpin(false);
              setFrameIndex((f) => wrapFrameIndex(f - 1, TURNTABLE_FRAME_COUNT));
            }}
            aria-label="Previous 360 frame"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            aria-label={autoSpin ? 'Pause 360 rotation' : 'Play 360 rotation'}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-semibold rounded-md bg-[#171715] text-white hover:bg-[#234B6E] transition-colors whitespace-nowrap shrink-0"
          >
            {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoSpin ? 'Pause Spin' : 'Auto Spin'}
          </button>

          <button
            type="button"
            onClick={() => {
              setAutoSpin(false);
              setFrameIndex((f) => wrapFrameIndex(f + 1, TURNTABLE_FRAME_COUNT));
            }}
            aria-label="Next 360 frame"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 360 Scrubber Range */}
        <div className="flex-1 min-w-[160px] max-w-xs flex items-center gap-3">
          <label htmlFor="turntable-scrubber" className="text-xs text-[#575651] whitespace-nowrap">
            Angle
          </label>
          <input
            id="turntable-scrubber"
            type="range"
            min={0}
            max={TURNTABLE_FRAME_COUNT - 1}
            value={frameIndex}
            onChange={(e) => {
              setAutoSpin(false);
              setFrameIndex(Number(e.target.value));
            }}
            className="w-full accent-[#234B6E]"
          />
        </div>

        {/* Zoom & Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.5)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7] disabled:opacity-40"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.5)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7] disabled:opacity-40"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowHotspots((h) => !h)}
            aria-pressed={showHotspots}
            className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7] whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            {showHotspots ? 'Hide Pins' : 'Show Pins'}
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset 360 camera view"
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-[#E4E0D8] bg-[#F7F6F3] text-[#171715] hover:bg-[#EFECE7]"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
