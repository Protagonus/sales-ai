'use client';

import { motion } from 'framer-motion';
import { LeadQualification as TLeadQualification } from '@/lib/types';

const avaliacaoConfig = {
  positivo:    { dot: 'bg-score-good',       text: 'text-score-good',       label: 'Positivo' },
  negativo:    { dot: 'bg-score-critical',   text: 'text-score-critical',   label: 'Negativo' },
  inconclusivo:{ dot: 'bg-score-developing', text: 'text-score-developing', label: 'Inconclusivo' },
};

export function LeadQualification({ data }: { data: TLeadQualification }) {
  const qualColorVar = data.qualificado ? 'var(--score-good)' : 'var(--score-critical)';
  const qualLabel = data.qualificado ? 'Qualificado' : 'Não qualificado';

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Qualificação do Lead
      </p>

      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <div className="px-5 pt-5 pb-4 border-b border-border flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: qualColorVar }}
              />
              <span
                className="text-[13px] font-medium uppercase tracking-wide"
                style={{ color: qualColorVar }}
              >
                {qualLabel}
              </span>
            </div>
            <p className="text-[14px] text-foreground leading-snug">{data.veredicto}</p>
          </div>
          <div className="text-right shrink-0">
            <span
              className="text-[28px] font-medium tabular-nums leading-none"
              style={{ color: qualColorVar }}
            >
              {data.score_qualificacao}
            </span>
            <p className="text-[11px] text-muted-foreground mt-0.5">/ 100</p>
          </div>
        </div>

        <div className="px-5 pt-3 pb-4 border-b border-border">
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: qualColorVar }}
              initial={{ width: 0 }}
              animate={{ width: `${data.score_qualificacao}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            />
          </div>
        </div>

        <div className="p-5 space-y-3">
          {data.razoes.map((razao, i) => {
            const cfg = avaliacaoConfig[razao.avaliacao];
            return (
              <motion.div
                key={i}
                className="flex gap-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
              >
                <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${cfg.dot}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[13px] font-medium text-foreground">{razao.criterio}</span>
                    <span className={`text-[11px] font-medium ${cfg.text}`}>{cfg.label}</span>
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">{razao.evidencia}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
