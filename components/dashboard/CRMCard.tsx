'use client';

import { useState } from 'react';
import { CRMInsight, CRMContact } from '@/lib/types';

const COPY_SVG = (
  <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
    <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
    <path d="M2 9V2.5C2 2.22 2.22 2 2.5 2H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
  </svg>
);
const CHECK_SVG = (
  <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
    <path d="M2 6l3 3 5-7" stroke="var(--score-good)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const CHEV_SVG = (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ transition: 'transform 0.2s' }}>
    <path d="M3.5 2L6.5 5L3.5 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={copy}
      className="w-6 h-6 rounded-md grid place-items-center border-0 cursor-pointer transition-all opacity-0 group-hover:opacity-100 text-muted-foreground hover:bg-muted hover:text-foreground"
      title="Copiar"
    >
      {copied ? CHECK_SVG : COPY_SVG}
    </button>
  );
}

function CRMRow({ label, value, priority = false }: { label: string; value: string; priority?: boolean }) {
  return (
    <div
      className="group grid items-start transition-colors hover:bg-muted"
      style={{
        gridTemplateColumns: '1fr 28px',
        gap: 8,
        padding: '10px 18px',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div>
        <span
          className="block text-[10px] uppercase tracking-[0.08em] font-medium mb-[3px]"
          style={{ color: priority ? 'var(--primary)' : 'var(--muted-foreground)' }}
        >
          {label}
        </span>
        <span className="text-[13px] leading-snug break-words text-foreground" style={{ letterSpacing: '-0.005em' }}>
          {value}
        </span>
      </div>
      <CopyBtn text={value} />
    </div>
  );
}

interface Props {
  insights: CRMInsight[];
  contact?: CRMContact;
}

export function CRMCard({ insights, contact }: Props) {
  const contactFields: { label: string; value: string }[] = [
    contact?.name        ? { label: 'Nome',    value: contact.name }        : null,
    contact?.company     ? { label: 'Empresa', value: contact.company }     : null,
    contact?.role        ? { label: 'Cargo',   value: contact.role }        : null,
    contact?.team_size   ? { label: 'Time',    value: contact.team_size }   : null,
    contact?.email       ? { label: 'Email',   value: contact.email }       : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const totalFields = insights.length + contactFields.length;

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{ background: 'var(--card)', borderColor: 'var(--border)' }}
    >
      <div
        className="px-[18px] py-3 text-[10px] uppercase tracking-[0.08em] font-medium text-muted-foreground"
        style={{ background: 'var(--muted)', borderBottom: '1px solid var(--border)' }}
      >
        Insights da call
      </div>

      {insights.map((ins, i) => (
        <CRMRow key={i} label={ins.key} value={ins.value} priority />
      ))}

      {contactFields.length > 0 && (
        <details className="group/details" style={{ borderTop: '1px solid var(--border)' }}>
          <summary
            className="list-none cursor-pointer flex items-center justify-between px-[18px] py-3 text-[10px] uppercase tracking-[0.08em] font-medium select-none text-muted-foreground hover:text-foreground"
            style={{ background: 'var(--muted)' }}
          >
            <span>
              Dados de cadastro
              <span className="normal-case tracking-normal text-[11px] ml-1.5 font-medium text-muted-foreground">
                {contactFields.length} campos
              </span>
            </span>
            <span className="group-open/details:[&>svg]:rotate-90 transition-transform">{CHEV_SVG}</span>
          </summary>
          {contactFields.map((f, i) => (
            <CRMRow key={i} label={f.label} value={f.value} />
          ))}
        </details>
      )}

      <div
        className="flex items-center justify-between px-[18px] py-3.5"
        style={{ background: 'var(--muted)', borderTop: '1px solid var(--border)' }}
      >
        <span className="text-[12px] font-medium text-muted-foreground">
          {totalFields} campos prontos para sincronizar
        </span>
        <button
          className="inline-flex items-center gap-1.5 h-[34px] px-4 rounded-full text-[13px] font-medium text-primary-foreground border-0 cursor-pointer transition-all hover:-translate-y-px bg-primary"
          style={{ fontFamily: 'inherit', letterSpacing: '-0.005em' }}
        >
          <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
            <path d="M2 6l3 3 5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Sincronizar com CRM
        </button>
      </div>
    </div>
  );
}
