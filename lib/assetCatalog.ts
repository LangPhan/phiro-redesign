export type AssetCategory = 'Seating' | 'Tables' | 'Lighting' | 'Storage' | 'Environments';
export type AssetFormat = 'AVIF' | 'WebP' | 'PNG' | 'EXR' | 'glTF';
export type AssetResolution = 'Web 1600w' | '4K Studio' | '8K Master';
export type AssetSortKey = 'newest' | 'sku_asc' | 'size_desc' | 'savings_desc';
export type MediaKey =
  | 'hero_lounge'
  | 'dining_table'
  | 'modular_sofa'
  | 'pendant_lamp'
  | 'boucle_armchair'
  | 'oak_sideboard';

export interface DamAsset {
  id: number;
  sku: string;
  title: string;
  collection: string;
  category: AssetCategory;
  material: string;
  finish: string;
  format: AssetFormat;
  resolution: AssetResolution;
  dimensionsPx: string;
  physicalCm: string;
  fileSizeKb: number;
  avifSavingsPct: number;
  has360: boolean;
  has3D: boolean;
  colorProfile: string;
  updatedAt: string;
  mediaKey: MediaKey;
  variantTag: string;
}

export interface AssetFilterQuery {
  search: string;
  category: AssetCategory | 'All';
  format: AssetFormat | 'All';
  resolution: AssetResolution | 'All';
  only360: boolean;
  sortBy: AssetSortKey;
}

export const TOTAL_CATALOG_COUNT = 120_000;

const COLLECTIONS = [
  'Solvang',
  'Aarhus',
  'Skagen',
  'Oslo',
  'Vejle',
  'Kolding',
  'Odense',
  'Roskilde',
  'Helsingor',
  'Aalborg',
] as const;

const CATEGORY_CONFIG: Record<
  AssetCategory,
  {
    nouns: readonly string[];
    mediaKeys: readonly MediaKey[];
    physicalSizes: readonly string[];
  }
> = {
  Seating: {
    nouns: ['Lounge Chair', 'Sculpted Armchair', 'Modular 3-Seater Sofa', 'Dining Chair', 'Daybed'],
    mediaKeys: ['boucle_armchair', 'hero_lounge', 'modular_sofa'],
    physicalSizes: ['76 × 82 × 78 cm', '240 × 98 × 72 cm', '54 × 56 × 79 cm'],
  },
  Tables: {
    nouns: ['Solid Oak Dining Table', 'Travertine Plinth Table', 'Tapered Console', 'Bistro Table'],
    mediaKeys: ['dining_table', 'hero_lounge'],
    physicalSizes: ['220 × 95 × 74 cm', '110 × 60 × 38 cm', '140 × 42 × 75 cm'],
  },
  Lighting: {
    nouns: ['Opal Dome Pendant', 'Brushed Brass Chandelier', 'Architectural Floor Lamp', 'Wall Sconce'],
    mediaKeys: ['pendant_lamp'],
    physicalSizes: ['Ø 34 × 42 cm', 'Ø 28 × 148 cm', '18 × 24 × 32 cm'],
  },
  Storage: {
    nouns: ['Fluted Oak Sideboard', 'Low Media Credenza', 'Vitrine Cabinet', 'Modular Shelving'],
    mediaKeys: ['oak_sideboard'],
    physicalSizes: ['190 × 45 × 76 cm', '160 × 42 × 54 cm', '110 × 38 × 182 cm'],
  },
  Environments: {
    nouns: ['Copenhagen Loft Scene', 'Gallery Daylight Room', 'Nordic Dining Set', 'Minimalist Studio Sweep'],
    mediaKeys: ['modular_sofa', 'hero_lounge'],
    physicalSizes: ['42 m² Virtual Set', '28 m² Studio Stage', '64 m² Penthouse Set'],
  },
};

const CATEGORIES: readonly AssetCategory[] = [
  'Seating',
  'Tables',
  'Lighting',
  'Storage',
  'Environments',
];

const MATERIALS = [
  'White Oak',
  'Smoked Walnut',
  'Kvadrat Bouclé',
  'Belgian Linen',
  'Brushed Brass',
  'Honed Travertine',
  'Soaped Ash',
  'Aniline Leather',
] as const;

const FINISHES = [
  'Natural Oil',
  'Chalk White',
  'Warm Sand',
  'Matte Charcoal',
  'Smoked Umber',
  'Opal Matte',
] as const;

const FORMATS: readonly AssetFormat[] = ['AVIF', 'WebP', 'PNG', 'EXR', 'glTF'];
const RESOLUTIONS: readonly AssetResolution[] = ['Web 1600w', '4K Studio', '8K Master'];
const VARIANTS = ['3/4 Hero', 'Front Orthographic', 'Macro Weave', 'Detail Joinery', 'Top Plan', 'Lifestyle'] as const;
const COLOR_PROFILES = ['ISO 12647 sRGB', 'Display P3', 'ACEScg Linear'] as const;

function mixHash(id: number, salt: number): number {
  let h = (id + 1) ^ salt;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Deterministic O(1) asset synthesis for any index in [0, TOTAL_CATALOG_COUNT - 1].
 * Keeps memory footprint flat even at 120,000+ items.
 */
export function getAssetById(id: number): DamAsset {
  const safeId = Math.max(0, Math.min(TOTAL_CATALOG_COUNT - 1, Math.floor(id)));
  const category = CATEGORIES[safeId % CATEGORIES.length];
  const cfg = CATEGORY_CONFIG[category];
  const collection = COLLECTIONS[mixHash(safeId, 0x9e3779b1) % COLLECTIONS.length];
  const noun = cfg.nouns[mixHash(safeId, 0x7f4a7c15) % cfg.nouns.length];
  const material = MATERIALS[mixHash(safeId, 0x2c1b3c6d) % MATERIALS.length];
  const finish = FINISHES[mixHash(safeId, 0x517cc1b7) % FINISHES.length];
  const format = FORMATS[mixHash(safeId, 0x94d049bb) % FORMATS.length];
  const resolution = RESOLUTIONS[mixHash(safeId, 0xbf58476d) % RESOLUTIONS.length];
  const variantTag = VARIANTS[mixHash(safeId, 0x165667b1) % VARIANTS.length];
  const mediaKey = cfg.mediaKeys[mixHash(safeId, 0x4cf5ad43) % cfg.mediaKeys.length];
  const physicalCm = cfg.physicalSizes[mixHash(safeId, 0x27d4eb2d) % cfg.physicalSizes.length];

  const baseKb =
    resolution === 'Web 1600w' ? 180 : resolution === '4K Studio' ? 1_450 : 6_800;
  const formatMult =
    format === 'AVIF' ? 0.52 : format === 'WebP' ? 0.68 : format === 'glTF' ? 2.4 : format === 'EXR' ? 5.2 : 1.35;
  const fileSizeKb = Math.round(baseKb * formatMult + (mixHash(safeId, 0x85ebca6b) % 340));

  const dimensionsPx =
    resolution === 'Web 1600w'
      ? '1600 × 1200'
      : resolution === '4K Studio'
        ? '3840 × 2880'
        : '7680 × 5760';

  const avifSavingsPct =
    format === 'AVIF' ? 68 + (safeId % 14) : format === 'WebP' ? 49 + (safeId % 12) : 34 + (safeId % 15);

  const dayOffset = safeId % 360;
  const month = String(((11 - Math.floor(dayOffset / 30) + 12) % 12) + 1).padStart(2, '0');
  const day = String(((28 - (dayOffset % 28)) % 28) + 1).padStart(2, '0');
  const year = dayOffset > 300 ? '2025' : '2026';

  return {
    id: safeId,
    sku: `PHR-${String(100_001 + safeId)}`,
    title: `${collection} ${noun}`,
    collection,
    category,
    material,
    finish,
    format,
    resolution,
    dimensionsPx,
    physicalCm,
    fileSizeKb,
    avifSavingsPct,
    has360: safeId % 3 !== 2,
    has3D: safeId % 4 === 0 || safeId < 12,
    colorProfile: format === 'EXR' ? COLOR_PROFILES[2] : COLOR_PROFILES[safeId % 2],
    updatedAt: `${year}-${month}-${day}`,
    mediaKey,
    variantTag,
  };
}

/**
 * Fast faceted search and sort over 120,000 deterministic records.
 * Returns matching asset IDs so memory overhead stays tiny (~480 KB max).
 */
export function queryAssetIds(query: AssetFilterQuery): number[] {
  const trimmedSearch = query.search.trim().toLowerCase();
  const hasSearch = trimmedSearch.length > 0;
  const catFilter = query.category;
  const fmtFilter = query.format;
  const resFilter = query.resolution;
  const only360 = query.only360;

  // Fast path: unfiltered default returns sequential IDs immediately
  if (
    !hasSearch &&
    catFilter === 'All' &&
    fmtFilter === 'All' &&
    resFilter === 'All' &&
    !only360 &&
    (query.sortBy === 'newest' || query.sortBy === 'sku_asc')
  ) {
    const ids = new Array<number>(TOTAL_CATALOG_COUNT);
    for (let i = 0; i < TOTAL_CATALOG_COUNT; i++) ids[i] = i;
    return ids;
  }

  const matched: number[] = [];

  for (let i = 0; i < TOTAL_CATALOG_COUNT; i++) {
    const category = CATEGORIES[i % CATEGORIES.length];
    if (catFilter !== 'All' && category !== catFilter) continue;

    const format = FORMATS[mixHash(i, 0x94d049bb) % FORMATS.length];
    if (fmtFilter !== 'All' && format !== fmtFilter) continue;

    const resolution = RESOLUTIONS[mixHash(i, 0xbf58476d) % RESOLUTIONS.length];
    if (resFilter !== 'All' && resolution !== resFilter) continue;

    const has360 = i % 3 !== 2;
    if (only360 && !has360) continue;

    if (hasSearch) {
      const collection = COLLECTIONS[mixHash(i, 0x9e3779b1) % COLLECTIONS.length];
      const cfg = CATEGORY_CONFIG[category];
      const noun = cfg.nouns[mixHash(i, 0x7f4a7c15) % cfg.nouns.length];
      const material = MATERIALS[mixHash(i, 0x2c1b3c6d) % MATERIALS.length];
      const finish = FINISHES[mixHash(i, 0x517cc1b7) % FINISHES.length];
      const sku = `phr-${100_001 + i}`;

      const haystack = `${sku} ${collection} ${noun} ${material} ${finish} ${category} ${format}`.toLowerCase();
      if (!haystack.includes(trimmedSearch)) continue;
    }

    matched.push(i);
  }

  if (query.sortBy === 'size_desc') {
    matched.sort((a, b) => getAssetById(b).fileSizeKb - getAssetById(a).fileSizeKb);
  } else if (query.sortBy === 'savings_desc') {
    matched.sort((a, b) => getAssetById(b).avifSavingsPct - getAssetById(a).avifSavingsPct);
  } else if (query.sortBy === 'sku_asc') {
    matched.sort((a, b) => a - b);
  }

  return matched;
}

export function formatBytes(kb: number): string {
  if (kb >= 1_048_576) return `${(kb / 1_048_576).toFixed(2)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}
