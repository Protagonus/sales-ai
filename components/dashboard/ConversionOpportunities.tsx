'use client';

import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';
import { ConversionOpportunity } from '@/lib/types';

const urgencyConfig = {
  high:   { label: 'Alta',  bar: 'bg-score-critical',    text: 'text-score-critical',    border: 'border-l-score-critical' },
  medium: { label: 'Média', bar: 'bg-score-developing',  text: 'text-score-developing',  border: 'border-l-score-developing' },
  low:    { label: 'Baixa', bar: 'bg-muted',             text: 'text-muted-foreground',  border: 'border-l-border' },
};

export function ConversionOpportunities({ opportunities }: { opportunities: ConversionOpportunity[] }) {
  if (opportunities.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Oportunidades de Conversão
      </p>

      <div className="space-y-3">
        {opportunities.map((item, i) => {
          const cfg = urgencyConfig[item.urgencia];
          return (
            <motion.div
              key={i}
              className={`bg-card rounded-xl border border-border border-l-4 ${cfg.border} overflow-hidden`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.08, ease: 'easeOut' }}
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <Zap className="w-4 h-4 mt-0.5 shrink-0 text-score-developing" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[11px] font-medium uppercase tracking-wide ${cfg.text}`}>
                        Urgência {cfg.label}
                      </span>
                    </div>
                    <p className="text-[14px] font-medium text-foreground mb-2 leading-snug">
                      {item.oportunidade}
                    </p>
                    <div className="flex items-start gap-1.5">
                      <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide shrink-0 mt-0.5">
                        Como:
                      </span>
                      <p className="text-[13px] text-muted-foreground leading-relaxed">
                        {item.como_explorar}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
