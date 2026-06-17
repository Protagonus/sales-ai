'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CallAnalysis, BadgeLevel } from '@/lib/types';

const CX = 60, CY = 60, R = 50;
const CIRC = 2 * Math.PI * R;

const GRADE: Record<BadgeLevel, { color: string; bg: string; text: string }> = {
  'Crítico':            { color: 'var(--score-critical)',    bg: 'var(--score-critical-subtle)',    text: 'var(--score-critical)' },
  'Em Desenvolvimento': { color: 'var(--score-developing)',  bg: 'var(--score-developing-subtle)',  text: 'var(--score-developing)' },
  'Bom':                { color: 'var(--score-good)',        bg: 'var(--score-good-subtle)',        text: 'var(--score-good)' },
  'Elite':              { color: 'var(--score-elite)',       bg: 'var(--score-elite-subtle)',       text: 'var(--score-elite)' },
};

export function Hero({ analysis }: { analysis: CallAnalysis }) {
  const [displayed, setDisplayed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gc = GRADE[analysis.badge];
  const dashOffset = CIRC * (1 - analysis.overall_score / 100);
  const gradId = `rg-${analysis.id}`;

  const title = analysis.product || analysis.rep_name;
  const isQualified = analysis.lead_qualification?.qualificado;

  const date = new Date(analysis.analyzed_at).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  });

  const rep = analysis.talk_ratio.rep;
  const talkBadge = rep >= 35 && rep <= 50 ? 'Ideal' : rep > 50 ? 'Alto' : 'Passivo';
  const talkColor = talkBadge === 'Ideal'
    ? { text: 'var(--score-good)', bg: 'var(--score-good-subtle)' }
    : { text: 'var(--score-developing)', bg: 'var(--score-developing-subtle)' };

  useEffect(() => {
    const steps = 50;
    const inc = analysis.overall_score / steps;
    let cur = 0;
    const tick = () => {
      cur = Math.min(cur + inc, analysis.overall_score);
      setDisplayed(Math.round(cur));
      if (cur < analysis.overall_score) timerRef.current = setTimeout(tick, 1000 / steps);
    };
    tick();
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [analysis.overall_score]);

  return (
    <section
      className="rounded-lg border relative overflow-hidden"
      style={{
        padding: '24px 28px',
        display: 'grid',
        gridTemplateColumns: 'auto 1fr 300px',
        gap: 28,
        alignItems: 'center',
        background: 'var(--card)',
        borderColor: 'var(--border)',
      }}
    >
      {/* Score ring */}
      <div className="relative grid place-items-center flex-none" style={{ width: 128, height: 128 }}>
        <svg
          width={128} height={128}
          viewBox="0 0 120 120"
          style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gc.color} />
              <stop offset="100%" stopColor={gc.color} />
            </linearGradient>
          </defs>
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--muted)" strokeWidth={6} />
          <motion.circle
            cx={CX} cy={CY} r={R}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            initial={{ strokeDashoffset: CIRC }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.4, ease: [0.32, 0.72, 0, 1], delay: 0.15 }}
          />
        </svg>
        <div
          className="relative z-10 flex items-baseline"
          style={{ fontFeatureSettings: '"tnum"' }}
        >
          <span style={{ fontSize: 46, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1, color: 'var(--foreground)' }}>
            {displayed}
          </span>
          <sup style={{ fontSize: 14, color: 'var(--muted-foreground)', fontWeight: 500, marginLeft: 3, position: 'relative', top: -18, letterSpacing: 0 }}>
            /100
          </sup>
        </div>
        <div
          className="absolute text-[10px] font-medium tracking-[0.08em] uppercase px-[9px] py-[3px] rounded-full whitespace-nowrap"
          style={{ bottom: -10, left: '50%', transform: 'translateX(-50%)', backgroundColor: gc.bg, color: gc.text }}
        >
          {analysis.badge}
        </div>
      </div>

      {/* Hero mid */}
      <div className="flex flex-col gap-2.5 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 style={{ margin: 0, fontSize: 30, fontWeight: 500, letterSpacing: '-0.025em', lineHeight: 1.1, color: 'var(--foreground)' }}>
            {title}
            <span style={{ fontSize: 22, color: 'var(--muted-foreground)', fontWeight: 400 }}> · {analysis.call_type}</span>
          </h1>
          {isQualified !== undefined && (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 rounded-full text-[12px] font-medium flex-none"
              style={{
                height: 24,
                backgroundColor: isQualified ? 'var(--score-good-subtle)' : 'var(--score-critical-subtle)',
                color: isQualified ? 'var(--score-good)' : 'var(--score-critical)',
              }}
            >
              {isQualified && <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--score-good)' }} />}
              {isQualified ? 'Qualificada' : 'Não qualificada'}
            </span>
          )}
        </div>
        <p className="text-[14px] leading-relaxed text-muted-foreground" style={{ maxWidth: '62ch' }}>
          {analysis.summary}
        </p>
        <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
          <span>{analysis.rep_name} · {analysis.call_type}</span>
          <span className="w-[3px] h-[3px] rounded-full bg-muted-foreground" />
          <span>{date}</span>
        </div>
      </div>

      {/* Talk card */}
      <div
        className="rounded-lg border"
        style={{
          padding: '18px 20px',
          background: 'var(--muted)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="flex items-center justify-between mb-3.5">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
            Talk Ratio
          </span>
          <span
            className="text-[10px] font-medium px-[9px] py-[3px] rounded-full uppercase tracking-[0.04em]"
            style={{ backgroundColor: talkColor.bg, color: talkColor.text }}
          >
            {talkBadge}
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden flex bg-background">
          <motion.div
            className="h-full"
            style={{ background: 'var(--muted-foreground)' }}
            initial={{ width: 0 }}
            animate={{ width: `${analysis.talk_ratio.rep}%` }}
            transition={{ duration: 0.8, ease: [0.32, 0.72, 0, 1], delay: 0.3 }}
          />
          <motion.div
            className="h-full flex-1"
            style={{ background: 'var(--primary)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.9 }}
          />
        </div>
        <div className="flex justify-between mt-2.5 text-[12px] text-muted-foreground" style={{ fontFeatureSettings: '"tnum"' }}>
          <span>Rep <b className="text-foreground" style={{ fontWeight: 500, fontSize: 13 }}>{analysis.talk_ratio.rep}%</b></span>
          <span>Prospect <b className="text-foreground" style={{ fontWeight: 500, fontSize: 13 }}>{analysis.talk_ratio.prospect}%</b></span>
        </div>
      </div>
    </section>
  );
}
