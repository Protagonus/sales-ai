'use client';

import { motion } from 'framer-motion';
import { Recommendation } from '@/lib/types';

const priorityConfig = {
  high:   { label: 'Alta',  border: 'border-l-score-critical', dot: 'bg-score-critical' },
  medium: { label: 'Média', border: 'border-l-score-developing', dot: 'bg-score-developing' },
  low:    { label: 'Baixa', border: 'border-l-border', dot: 'bg-muted-foreground' },
};

export function Recommendations({ recommendations }: { recommendations: Recommendation[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Próximos Passos
      </p>
      <div className="space-y-3">
        {recommendations.map((rec, i) => {
          const { border, dot, label } = priorityConfig[rec.priority];
          return (
            <motion.div
              key={i}
              className={`bg-card rounded-xl border border-border border-l-4 ${border} p-4`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
            >
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dot}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">·</span>
                    <span className="text-[11px] text-muted-foreground">{rec.category}</span>
                  </div>
                  <p className="text-[14px] text-foreground leading-relaxed">{rec.text}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
