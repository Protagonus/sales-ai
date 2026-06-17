'use client';

import { motion } from 'framer-motion';
import { Dimension } from '@/lib/types';

const statusColor: Record<Dimension['status'], string> = {
  critical: 'var(--score-critical)',
  developing: 'var(--score-developing)',
  good: 'var(--score-good)',
  elite: 'var(--score-elite)',
};

export function DimensionCard({ dimension, index }: { dimension: Dimension; index: number }) {
  const color = statusColor[dimension.status];
  const pct = (dimension.score / 10) * 100;

  return (
    <motion.div
      className="bg-card rounded-lg p-5 border border-border"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: 'easeOut' }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[15px] font-medium text-foreground">{dimension.name}</span>
        <span className="text-[15px] font-medium tabular-nums" style={{ color }}>
          {dimension.score.toFixed(1)}
        </span>
      </div>

      <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-4">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: index * 0.08 + 0.2 }}
        />
      </div>

      <p className="text-[14px] text-muted-foreground leading-relaxed mb-3">{dimension.feedback}</p>

      {dimension.highlight_quote && (
        <div className="border-t border-border pt-3 mb-2">
          <p className="text-[12px] italic text-muted-foreground">
            💬 &ldquo;{dimension.highlight_quote}&rdquo;
          </p>
        </div>
      )}

      {dimension.benchmark && (
        <p className="text-[12px] text-muted-foreground">
          📊 {dimension.benchmark}
        </p>
      )}
    </motion.div>
  );
}
