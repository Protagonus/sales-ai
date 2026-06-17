'use client';

import { Dimension } from '@/lib/types';
import { DimensionCard } from './DimensionCard';

export function DimensionGrid({ dimensions }: { dimensions: Dimension[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Avaliação Detalhada
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dimensions.map((dim, i) => (
          <DimensionCard key={dim.id} dimension={dim} index={i} />
        ))}
      </div>
    </div>
  );
}
