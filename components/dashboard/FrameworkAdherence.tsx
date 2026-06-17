'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, XCircle } from 'lucide-react';
import { FrameworkAdherence as TFrameworkAdherence } from '@/lib/types';

function scoreColor(score: number): string {
  if (score < 60) return 'var(--score-critical)';
  if (score < 80) return 'var(--score-developing)';
  return 'var(--score-good)';
}

export function FrameworkAdherence({ data }: { data: TFrameworkAdherence }) {
  const color = scoreColor(data.score);
  const pct = data.score;
  const acertos = data.acertos ?? [];
  const erros = data.erros ?? [];

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Aderência ao Framework
      </p>

      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <div className="px-5 pt-5 pb-4 border-b border-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[14px] font-medium text-foreground">
              Score de aderência
            </span>
            <span className="text-[22px] font-medium tabular-nums" style={{ color }}>
              {data.score}
            </span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: color }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
          <div className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-score-good mb-3">
              Acertos ({acertos.length})
            </p>
            {acertos.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">Nenhum acerto identificado.</p>
            ) : (
              <div className="space-y-4">
                {acertos.map((item, i) => (
                  <motion.div
                    key={i}
                    className="flex gap-2.5"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.07 }}
                  >
                    <CheckCircle2 className="w-4 h-4 text-score-good shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-medium text-foreground mb-0.5">{item.ponto}</p>
                      <p className="text-[12px] italic text-muted-foreground mb-0.5">
                        &ldquo;{item.evidencia}&rdquo;
                      </p>
                      <p className="text-[12px] text-muted-foreground">{item.impacto}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div className="p-5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-score-critical mb-3">
              A melhorar ({erros.length})
            </p>
            {erros.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">Nenhum desvio identificado.</p>
            ) : (
              <div className="space-y-4">
                {erros.map((item, i) => (
                  <motion.div
                    key={i}
                    className="flex gap-2.5"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.07 }}
                  >
                    <XCircle className="w-4 h-4 text-score-critical shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[13px] font-medium text-foreground mb-0.5">{item.ponto}</p>
                      <p className="text-[12px] italic text-muted-foreground mb-0.5">
                        &ldquo;{item.evidencia}&rdquo;
                      </p>
                      <p className="text-[12px] text-muted-foreground">{item.impacto}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
