'use client';

import { motion } from 'framer-motion';
import { Moment } from '@/lib/types';
import { CheckCircle2, XCircle } from 'lucide-react';

function MomentItem({ moment, index }: { moment: Moment; index: number }) {
  const isPositive = moment.type === 'positive';
  return (
    <motion.div
      className="flex gap-3"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08, ease: 'easeOut' }}
    >
      <div className="mt-0.5 shrink-0">
        {isPositive ? (
          <CheckCircle2 className="w-4 h-4 text-score-good" />
        ) : (
          <XCircle className="w-4 h-4 text-score-critical" />
        )}
      </div>
      <div>
        <p className="text-[13px] italic text-foreground mb-1 leading-snug">
          &ldquo;{moment.quote}&rdquo;
        </p>
        <p className="text-[12px] text-muted-foreground leading-relaxed">{moment.note}</p>
      </div>
    </motion.div>
  );
}

export function Moments({ moments }: { moments: Moment[] }) {
  const positive = moments.filter((m) => m.type === 'positive');
  const critical = moments.filter((m) => m.type === 'critical');

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Momentos da Call
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl p-5 border border-border">
          <p className="text-[12px] font-medium text-score-good uppercase tracking-wide mb-4">
            Positivos
          </p>
          <div className="space-y-4">
            {positive.length > 0
              ? positive.map((m, i) => <MomentItem key={i} moment={m} index={i} />)
              : <p className="text-[13px] text-muted-foreground">Nenhum momento positivo identificado.</p>
            }
          </div>
        </div>
        <div className="bg-card rounded-xl p-5 border border-border">
          <p className="text-[12px] font-medium text-score-critical uppercase tracking-wide mb-4">
            Críticos
          </p>
          <div className="space-y-4">
            {critical.length > 0
              ? critical.map((m, i) => <MomentItem key={i} moment={m} index={i} />)
              : <p className="text-[13px] text-muted-foreground">Nenhum momento crítico identificado.</p>
            }
          </div>
        </div>
      </div>
    </div>
  );
}
