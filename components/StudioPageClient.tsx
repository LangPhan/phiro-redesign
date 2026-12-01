'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductStudioSection from './ProductStudioSection';

interface StudioProductPreset {
  sku: string;
  title: string;
  collection: string;
}

const FEATURED_TWINS: readonly StudioProductPreset[] = [
  {
    sku: 'PHR-100001',
    title: 'Solvang Lounge Chair',
    collection: 'Seating · 0.1 mm Laser Scan',
  },
  {
    sku: 'PHR-100248',
    title: 'Vejle Curved Armchair',
    collection: 'Seating · Bouclé & Oiled Oak',
  },
  {
    sku: 'PHR-104812',
    title: 'Aarhus Dining Armchair',
    collection: 'Hospitality · Contract Grade',
  },
];

export default function StudioPageClient() {
  const searchParams = useSearchParams();
  const initialSku = searchParams.get('sku');
  const initialTitle = searchParams.get('title');

  const [activeProduct, setActiveProduct] = useState<{ sku: string; title: string }>(() => ({
    sku: initialSku || FEATURED_TWINS[0].sku,
    title: initialTitle || FEATURED_TWINS[0].title,
  }));

  return (
    <div>
      {/* Quick Digital Twin Selector Strip */}
      <div className="bg-[#FFFFFF] border-t border-[#E4E0D8]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#575651]">
            <span className="font-semibold text-[#171715]">Active Digital Twin:</span>{' '}
            <span className="font-mono tabular-nums text-[#234B6E]">{activeProduct.sku}</span> ·{' '}
            {activeProduct.title}
          </div>

          <div
            role="group"
            aria-label="Quick select furniture digital twin"
            className="flex flex-wrap items-center gap-2"
          >
            {FEATURED_TWINS.map((twin) => {
              const selected = twin.sku === activeProduct.sku;
              return (
                <button
                  key={twin.sku}
                  type="button"
                  onClick={() => setActiveProduct({ sku: twin.sku, title: twin.title })}
                  aria-pressed={selected}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#171715] border-[#171715] text-white'
                      : 'bg-[#F7F6F3] border-[#E4E0D8] text-[#575651] hover:text-[#171715]'
                  }`}
                >
                  {twin.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ProductStudioSection
        activeProductTitle={activeProduct.title}
        activeProductSku={activeProduct.sku}
      />
    </div>
  );
}
