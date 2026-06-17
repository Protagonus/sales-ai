'use client';

import { motion } from 'framer-motion';
import { TalkRatio as TTalkRatio } from '@/lib/types';

export function TalkRatio({ ratio }: { ratio: TTalkRatio }) {
  return (
    <div className="w-full max-w-sm mx-auto">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground mb-3 text-center">
        Tempo de fala
      </p>
      <div className="flex rounded-full overflow-hidden h-3 bg-muted">
        <motion.div
          className="bg-muted-foreground h-full"
          initial={{ width: 0 }}
          animate={{ width: `${ratio.rep}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.4 }}
        />
        <motion.div
          className="bg-primary h-full flex-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 1 }}
        />
      </div>
      <div className="flex justify-between mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-muted-foreground" />
          <span className="text-[12px] font-medium text-muted-foreground">Vendedor: {ratio.rep}%</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <span className="text-[12px] font-medium text-primary">Lead: {ratio.prospect}%</span>
        </div>
      </div>
    </div>
  );
}
