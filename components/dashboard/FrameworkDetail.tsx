'use client';

import { motion } from 'framer-motion';
import { CallAnalysis } from '@/lib/types';

function skillColor(score: number): string {
  if (score >= 8) return 'var(--score-good)';
  if (score >= 6) return 'var(--score-developing)';
  return 'var(--score-critical)';
}

interface Props {
  analysis: CallAnalysis;
}

export function FrameworkDetail({ analysis }: Props) {
  const components = analysis.framework_adherence?.components ?? [];
  const grade = analysis.rep_grade;
  const initials = analysis.rep_name.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase();

  const gradeColors: Record<string, { text: string; bg: string }> = {
    A: { text: 'var(--score-elite)',     bg: 'var(--score-elite-subtle)' },
    B: { text: 'var(--score-good)',      bg: 'var(--score-good-subtle)' },
    C: { text: 'var(--score-developing)', bg: 'var(--score-developing-subtle)' },
    D: { text: 'var(--score-critical)',  bg: 'var(--score-critical-subtle)' },
  };
  const gc = grade ? (gradeColors[grade.letter] ?? gradeColors.B) : gradeColors.B;

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{
        display: 'grid',
        gridTemplateColumns: '280px 1fr',
        background: 'var(--card)',
        borderColor: 'var(--border)',
      }}
    >
      <div
        className="flex flex-col gap-[18px]"
        style={{ padding: 24, borderRight: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-full grid place-items-center text-white text-[18px] font-medium flex-none"
            style={{ background: 'var(--primary)' }}
          >
            {initials}
          </div>
          <div>
            <div className="text-[15px] font-medium" style={{ letterSpacing: '-0.01em', color: 'var(--foreground)' }}>
              {analysis.rep_name}
            </div>
            <div className="text-[12px]" style={{ color: 'var(--muted-foreground)', marginTop: 1 }}>
              {analysis.call_type}
            </div>
          </div>
        </div>

        {grade && (
          <div className="flex items-center gap-2.5">
            <span className="text-[48px] font-medium leading-none" style={{ letterSpacing: '-0.04em', color: gc.text }}>
              {grade.letter}
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 rounded-full text-[12px] font-medium"
              style={{ height: 22, backgroundColor: gc.bg, color: gc.text }}
            >
              {grade.letter === 'A' && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--score-good)' }} />}
              {grade.label}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.08em] font-medium" style={{ color: 'var(--muted-foreground)' }}>
              Score geral
            </span>
            <span className="text-[20px] font-medium" style={{ letterSpacing: '-0.02em', color: 'var(--foreground)', fontFeatureSettings: '"tnum"' }}>
              {analysis.overall_score}
              <em style={{ fontStyle: 'normal', fontSize: 11, color: 'var(--muted-foreground)', fontWeight: 500, marginLeft: 3 }}>/100</em>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.08em] font-medium" style={{ color: 'var(--muted-foreground)' }}>
              Framework
            </span>
            <span className="text-[13px] font-medium" style={{ color: 'var(--foreground)', marginTop: 4 }}>
              {analysis.framework_adherence?.framework_type ?? '—'}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 28px' }}
      >
        {components.map((comp, i) => {
          const color = skillColor(comp.score);
          const pct = (comp.score / 10) * 100;
          const scoreDisplay = Number.isInteger(comp.score) ? comp.score : comp.score.toFixed(1);

          return (
            <div key={comp.letter} className="flex flex-col gap-[5px] min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[12.5px] font-medium truncate" style={{ color: 'var(--foreground)', letterSpacing: '-0.005em' }}>
                  {comp.letter} — {comp.name}
                </span>
                <span className="text-[12px] font-medium flex-none" style={{ color: 'var(--muted-foreground)', fontFeatureSettings: '"tnum"' }}>
                  {scoreDisplay}
                </span>
              </div>
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--muted)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.05 * i }}
                />
              </div>
              <div
                className="text-[11.5px] leading-snug overflow-hidden"
                style={{
                  color: 'var(--muted-foreground)',
                  letterSpacing: '-0.005em',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                } as React.CSSProperties}
              >
                {comp.feedback}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
