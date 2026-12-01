import { NextRequest, NextResponse } from 'next/server';
import {
  type AssetCategory,
  type AssetFormat,
  type AssetResolution,
  type AssetSortKey,
  getAssetById,
  queryAssetIds,
} from '@/lib/assetCatalog';

const VALID_CATEGORIES = new Set(['All', 'Seating', 'Tables', 'Lighting', 'Storage', 'Environments']);
const VALID_FORMATS = new Set(['All', 'AVIF', 'WebP', 'PNG', 'EXR', 'glTF']);
const VALID_RESOLUTIONS = new Set(['All', 'Web 1600w', '4K Studio', '8K Master']);
const VALID_SORTS = new Set(['newest', 'sku_asc', 'size_desc', 'savings_desc']);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const simulateError = searchParams.get('simulateError');

  if (simulateError === '503') {
    return NextResponse.json(
      {
        error: 'service_unavailable',
        message: 'Render storage node temporarily unreachable. Retry with exponential backoff.',
        retryAfterSec: 3,
      },
      {
        status: 503,
        headers: {
          'Retry-After': '3',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  }

  const rawSearch = (searchParams.get('q') ?? '').slice(0, 80);
  const rawCategory = searchParams.get('category') ?? 'All';
  const rawFormat = searchParams.get('format') ?? 'All';
  const rawResolution = searchParams.get('resolution') ?? 'All';
  const rawSort = searchParams.get('sort') ?? 'newest';
  const only360 = searchParams.get('only360') === 'true';

  const cursor = Math.max(0, Number.parseInt(searchParams.get('cursor') ?? '0', 10) || 0);
  const limit = Math.max(1, Math.min(24, Number.parseInt(searchParams.get('limit') ?? '6', 10) || 6));

  const category = (VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'All') as AssetCategory | 'All';
  const format = (VALID_FORMATS.has(rawFormat) ? rawFormat : 'All') as AssetFormat | 'All';
  const resolution = (VALID_RESOLUTIONS.has(rawResolution) ? rawResolution : 'All') as
    | AssetResolution
    | 'All';
  const sortBy = (VALID_SORTS.has(rawSort) ? rawSort : 'newest') as AssetSortKey;

  const t0 = performance.now();
  const ids = queryAssetIds({
    search: rawSearch,
    category,
    format,
    resolution,
    only360,
    sortBy,
  });
  const slice = ids.slice(cursor, cursor + limit).map((id) => getAssetById(id));
  const nextCursor = cursor + limit < ids.length ? String(cursor + limit) : null;
  const queryMs = Math.round((performance.now() - t0) * 100) / 100;

  return NextResponse.json(
    {
      totalMatched: ids.length,
      cursor: String(cursor),
      nextCursor,
      queryTimeMs: queryMs,
      items: slice,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    }
  );
}
