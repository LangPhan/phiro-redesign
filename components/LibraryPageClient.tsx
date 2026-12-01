'use client';

import { useRouter } from 'next/navigation';
import AssetLibrarySection from './AssetLibrarySection';
import type { DamAsset } from '@/lib/assetCatalog';

export default function LibraryPageClient() {
  const router = useRouter();

  const handleInspectInStudio = (asset: DamAsset) => {
    const params = new URLSearchParams({
      sku: asset.sku,
      title: asset.title,
    });
    router.push(`/studio?${params.toString()}`);
  };

  return <AssetLibrarySection onInspectAssetInStudio={handleInspectInStudio} />;
}
