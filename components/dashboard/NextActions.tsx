'use client';

import { ConversionOpportunity } from '@/lib/types';

const URGENCY = {
  high:   { label: 'Alta',  borderColor: 'var(--score-critical)',   bg: 'var(--score-critical-subtle)',   text: 'var(--score-critical)' },
  medium: { label: 'Média', borderColor: 'var(--score-developing)', bg: 'var(--score-developing-subtle)', text: 'var(--score-developing)' },
  low:    { label: 'Baixa', borderColor: 'var(--border)',           bg: 'var(--muted)',                   text: 'var(--muted-foreground)' },
};

interface Props {
  opportunities: ConversionOpportunity[];
}

export function NextActions({ opportunities }: Props) {
  return (
    <div
      className="rounded-lg border overflow-hidden flex flex-col"
      style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
    >
      {opportunities.map((opp, i) => {
        const u = URGENCY[opp.urgencia];
        return (
          <div
            key={i}
            className="grid items-start transition-colors hover:bg-muted"
            style={{
              gridTemplateColumns: 'auto auto 1fr',
              gap: 14,
              padding: '16px 18px',
              borderTop: i > 0 ? '1px solid var(--border)' : 'none',
              borderLeft: `3px solid ${u.borderColor}`,
            }}
          >
            <span className="text-[12px] font-medium pt-0.5 text-muted-foreground" style={{ fontFeatureSettings: '"tnum"' }}>
              {String(i + 1).padStart(2, '0')}
            </span>
            <span
              className="text-[10px] font-medium px-[9px] py-[3px] rounded-full uppercase tracking-[0.04em] flex-none"
              style={{ backgroundColor: u.bg, color: u.text }}
            >
              {u.label}
            </span>
            <div className="flex flex-col gap-[3px] min-w-0">
              <span className="text-[13.5px] font-medium text-foreground" style={{ letterSpacing: '-0.005em' }}>
                {opp.oportunidade}
              </span>
              <span className="text-[12.5px] leading-snug text-muted-foreground" style={{ letterSpacing: '-0.005em' }}>
                {opp.como_explorar}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
