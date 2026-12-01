'use client';

import { useState } from 'react';
import type { DamAsset } from '@/lib/assetCatalog';
import AssetLibrarySection from './AssetLibrarySection';
import ProductStudioSection from './ProductStudioSection';

export default function InteractiveWorkspaceBridge() {
  const [studioProduct, setStudioProduct] = useState({
    title: 'Solvang Lounge Chair',
    sku: 'PHR-100001',
  });

  const handleInspectInStudio = (asset: DamAsset) => {
    setStudioProduct({
      title: asset.title,
      sku: asset.sku,
    });
  };

  return (
    <>
      <AssetLibrarySection onInspectAssetInStudio={handleInspectInStudio} />
      <ProductStudioSection
        activeProductTitle={studioProduct.title}
        activeProductSku={studioProduct.sku}
      />
    </>
  );
}
