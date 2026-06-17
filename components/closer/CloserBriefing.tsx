'use client';

import React, { useState, CSSProperties } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CallAnalysis, FrameworkComponent } from '@/lib/types';

// ── Tokens ────────────────────────────────────────────────────────────────────

const BG     = 'var(--background)';
const TEXT   = 'var(--foreground)';
const MUTED  = 'var(--muted-foreground)';
const BORDER = 'var(--border)';
const GREEN  = 'var(--primary)';
const AMBER  = 'var(--score-developing)';
const RED    = 'var(--score-critical)';
const GOOD   = 'var(--score-good)';

const GLASS: CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 14,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function scoreColor(s: number) {
  if (s >= 70) return GOOD;
  if (s >= 50) return AMBER;
  return RED;
}

function fwColor(s: number) {
  if (s >= 8) return GOOD;
  if (s >= 6) return AMBER;
  return RED;
}

function fwBorderColor(s: number) {
  if (s >= 8) return 'rgba(74,222,128,0.5)';
  if (s >= 6) return 'rgba(251,191,36,0.5)';
  return 'rgba(248,113,113,0.5)';
}

function fwBg(s: number) {
  if (s >= 8) return 'rgba(34,197,94,0.05)';
  if (s >= 6) return 'rgba(251,191,36,0.05)';
  return 'rgba(248,113,113,0.05)';
}

function fwStatusLabel(s: number) {
  if (s >= 8) return 'Bem mapeado';
  if (s >= 6) return 'Parcialmente mapeado';
  return 'Investigar';
}

function urgColor(u: string) {
  if (u === 'high')   return RED;
  if (u === 'medium') return AMBER;
  return BORDER;
}

function urgLabel(u: string) {
  if (u === 'high')   return 'Alta';
  if (u === 'medium') return 'Média';
  return 'Baixa';
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function generateBriefingText(analysis: CallAnalysis): string {
  const company = analysis.crm_contact?.company ?? analysis.product ?? 'Lead';
  const date    = fmtDate(analysis.analyzed_at);
  const fwComps = analysis.framework_adherence?.components ?? [];
  const gaps    = fwComps.filter(c => c.score < 7);
  const pos     = (analysis.moments ?? []).filter(m => m.type === 'positive');
  const crit    = (analysis.moments ?? []).filter(m => m.type === 'critical');
  const actions = analysis.conversion_opportunities ?? [];

  const lines: string[] = [
    `=== BRIEFING DO CLOSER — ${company} ===`,
    `SDR: ${analysis.rep_name} | Data: ${date} | Tipo: ${analysis.call_type}`,
  ];

  if (analysis.lead_qualification) {
    lines.push(`Score do Lead: ${analysis.lead_qualification.score_qualificacao}/100 | Status: ${analysis.lead_qualification.qualificado ? 'Qualificado' : 'Não qualificado'}`);
  }
  if (analysis.icp_fit) {
    lines.push(`Fit com ICP: ${analysis.icp_fit.score}/100`);
  }

  lines.push('', `RESUMO: ${analysis.summary}`, '');

  if (fwComps.length > 0) {
    fwComps.forEach(c => {
      lines.push(`${c.name.toUpperCase()} (${c.score}/10): ${c.feedback}`);
    });
    lines.push('');
  }

  if (pos.length > 0) {
    lines.push('SINAIS POSITIVOS:');
    pos.forEach(m => lines.push(`- "${m.quote}" — ${m.note}`));
    lines.push('');
  }

  if (crit.length > 0) {
    lines.push('PONTOS DE ATENÇÃO:');
    crit.forEach(m => lines.push(`- "${m.quote}" — ${m.note}`));
    lines.push('');
  }

  if (gaps.length > 0) {
    lines.push('EM ABERTO — INVESTIGAR:');
    gaps.forEach(c => lines.push(`- ${c.name}: ${c.feedback}`));
    lines.push('');
  }

  if (actions.length > 0) {
    lines.push('PRÓXIMAS AÇÕES:');
    actions.forEach((a, i) => lines.push(`${i + 1}. [${urgLabel(a.urgencia)}] ${a.oportunidade} — ${a.como_explorar}`));
  }

  return lines.join('\n');
}

// ── CopyBtn ───────────────────────────────────────────────────────────────────

function CopyBtn({ text, label = '' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={copy}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        height: 28, padding: label ? '0 12px' : '0 8px',
        borderRadius: 99, border: `1px solid ${copied ? 'rgba(74,222,128,0.4)' : BORDER}`,
        background: copied ? 'rgba(74,222,128,0.08)' : 'rgba(255,255,255,0.04)',
        color: copied ? GOOD : MUTED,
        fontSize: 12, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
        transition: 'all 0.15s', whiteSpace: 'nowrap',
      }}
    >
      {copied ? (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path d="M2 6l3 3 5-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M2 9V2.5C2 2.22 2.22 2 2.5 2H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
        </svg>
      )}
      {label && <span>{copied ? 'Copiado' : label}</span>}
    </button>
  );
}

// ── SectionHeader ─────────────────────────────────────────────────────────────

function SectionHeader({ label, title, meta }: { label: string; title: string; meta?: string }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED, marginBottom: 6 }}>
        {label}
      </span>
      <span style={{ display: 'block', fontSize: 22, fontWeight: 600, color: TEXT, letterSpacing: '-0.03em', lineHeight: 1.25 }}>
        {title}
      </span>
      {meta && (
        <span style={{ display: 'block', fontSize: 12, color: MUTED, marginTop: 5 }}>{meta}</span>
      )}
    </div>
  );
}

// ── ScoreRing ─────────────────────────────────────────────────────────────────

function ScoreRing({ score, label, sublabel }: { score: number; label: string; sublabel: string }) {
  const color  = scoreColor(score);
  const pct    = Math.min(score, 100);
  const r      = 34;
  const circ   = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: 88, height: 88 }}>
        <svg width="88" height="88" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="44" cy="44" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
          <motion.circle
            cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.2, ease: [0.32, 0.72, 0, 1] }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 20, fontWeight: 400, color, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {score}
          </span>
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <span style={{ display: 'block', fontSize: 12, fontWeight: 600, color: TEXT }}>{label}</span>
        <span style={{ display: 'block', fontSize: 11, color, marginTop: 2 }}>{sublabel}</span>
      </div>
    </div>
  );
}

// ── FrameworkRow ──────────────────────────────────────────────────────────────

function FrameworkRow({ c, delay }: { c: FrameworkComponent; delay: number }) {
  const color     = fwColor(c.score);
  const borderClr = fwBorderColor(c.score);
  const bgClr     = fwBg(c.score);
  const pct       = (c.score / 10) * 100;
  const statusLbl = fwStatusLabel(c.score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1], delay }}
      style={{
        ...GLASS,
        background: bgClr,
        border: `1px solid ${borderClr}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 12,
        padding: '18px 20px',
        display: 'flex', flexDirection: 'column', gap: 12,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color, opacity: 0.85 }}>
              {c.letter}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: TEXT, letterSpacing: '-0.01em' }}>
              {c.name}
            </span>
          </div>
          {/* Progress bar */}
          <div style={{ height: 3, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', maxWidth: 200 }}>
            <motion.div
              style={{ height: '100%', borderRadius: 99, background: color }}
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 1.2, ease: [0.32, 0.72, 0, 1], delay: delay + 0.2 }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 26, fontWeight: 400, color, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {c.score}<span style={{ fontSize: 12, color: MUTED }}>/10</span>
          </span>
          <span style={{
            fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em',
            color, background: `${color}18`, padding: '2px 8px', borderRadius: 99,
          }}>
            {statusLbl}
          </span>
        </div>
      </div>

      {/* Feedback */}
      {c.feedback && (
        <p style={{ margin: 0, fontSize: 14, color: TEXT, lineHeight: 1.65, letterSpacing: '-0.008em' }}>
          {c.feedback}
        </p>
      )}

      {/* Bullets de informações */}
      {c.informacoes && c.informacoes.length > 0 && (
        <ul style={{ margin: 0, padding: '0 0 0 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {c.informacoes.map((info, i) => (
            <li key={i} style={{ fontSize: 13, color: TEXT, lineHeight: 1.55 }}>{info}</li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  analysis: CallAnalysis;
  analysisId: string;
}

export function CloserBriefing({ analysis, analysisId }: Props) {
  const [shareOpen, setShareOpen]       = useState(false);
  const [copiedLink, setCopiedLink]     = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  const company     = analysis.crm_contact?.company ?? analysis.product ?? 'Lead';
  const fwComps     = analysis.framework_adherence?.components ?? [];
  const fwType      = analysis.framework_adherence?.framework_type ?? '';
  const gaps        = fwComps.filter(c => c.score < 7);
  const positive    = (analysis.moments ?? []).filter(m => m.type === 'positive');
  const critical    = (analysis.moments ?? []).filter(m => m.type === 'critical');
  const actions     = analysis.conversion_opportunities ?? [];
  const crmInsights = analysis.crm_insights ?? [];
  const contact     = analysis.crm_contact;
  const lq          = analysis.lead_qualification;
  const icp         = analysis.icp_fit;

  const contactFields: { label: string; value: string }[] = [
    contact?.name      ? { label: 'Nome',    value: contact.name }      : null,
    contact?.company   ? { label: 'Empresa', value: contact.company }   : null,
    contact?.role      ? { label: 'Cargo',   value: contact.role }      : null,
    contact?.team_size ? { label: 'Time',    value: contact.team_size } : null,
    contact?.email     ? { label: 'Email',   value: contact.email }     : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const hasCRM = crmInsights.length > 0 || contactFields.length > 0;

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); } catch { return; }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  };

  const copyBriefing = async () => {
    try { await navigator.clipboard.writeText(generateBriefingText(analysis)); } catch { return; }
    setCopiedBriefing(true);
    setShareOpen(false);
    setTimeout(() => setCopiedBriefing(false), 1500);
  };

  // Layout constants
  const contentPad = 'clamp(20px, calc(50vw - 440px), 480px)';

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif" }}>

      {/* Ambient glow */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -300, left: -200, width: 800, height: 800, background: 'radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 55%)', filter: 'blur(80px)' }} />
        <div style={{ position: 'absolute', bottom: -200, right: -150, width: 600, height: 600, background: 'radial-gradient(circle, rgba(34,197,94,0.03) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      </div>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 28px', height: 62,
        background: 'rgba(8,8,11,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 15, fontWeight: 700, color: '#fff', boxShadow: '0 0 16px rgba(34,197,94,0.45)', flexShrink: 0 }}>
            S
          </div>
          <span style={{ fontSize: 15, fontWeight: 600, color: TEXT }}>Sales AI</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.45)', marginLeft: 2 }}>/ Briefing do Closer</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: MUTED }}>{fmtDate(analysis.analyzed_at)}</span>

          {/* Share button */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShareOpen(o => !o)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                height: 34, padding: '0 14px', borderRadius: 99,
                border: `1px solid rgba(255,255,255,0.15)`,
                background: shareOpen ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.05)',
                color: TEXT, fontSize: 13, fontWeight: 500, cursor: 'pointer',
                fontFamily: 'inherit', transition: 'all 0.15s',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="11" cy="3" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
                <circle cx="3"  cy="7" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
                <circle cx="11" cy="11" r="1.8" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M4.7 8l4.6 2M9.3 4l-4.6 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {copiedBriefing ? 'Copiado!' : 'Compartilhar'}
            </button>

            <AnimatePresence>
              {shareOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.15 }}
                  style={{
                    position: 'absolute', top: 42, right: 0, zIndex: 100,
                    background: '#1a1f2e', border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12, padding: 6, minWidth: 200,
                    boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
                  }}
                >
                  <button
                    onClick={copyLink}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                      padding: '10px 12px', borderRadius: 8, border: 'none',
                      background: copiedLink ? 'rgba(74,222,128,0.08)' : 'transparent',
                      color: copiedLink ? GOOD : TEXT, fontSize: 13, fontWeight: 500,
                      cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', transition: 'all 0.1s',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <path d="M5.5 8.5l3-3M8 5.5l1-1a2.12 2.12 0 013 3l-1 1M6 8l-1 1a2.12 2.12 0 01-3-3l1-1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                    </svg>
                    {copiedLink ? 'Link copiado!' : 'Copiar link'}
                  </button>
                  <button
                    onClick={copyBriefing}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                      padding: '10px 12px', borderRadius: 8, border: 'none',
                      background: 'transparent',
                      color: TEXT, fontSize: 13, fontWeight: 500,
                      cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                    }}
                  >
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <rect x="2" y="2" width="8" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
                      <path d="M5 2V1.5a.5.5 0 011 0V2M4 6h5M4 8.5h3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                    </svg>
                    Copiar briefing
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Click outside to close */}
            {shareOpen && (
              <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setShareOpen(false)} />
            )}
          </div>
        </div>
      </nav>

      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* ── Hero ── */}
        <section style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: `48px ${contentPad}` }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}>

            {/* Identity */}
            <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: GREEN, marginBottom: 10 }}>
              Briefing do Closer
            </span>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 700, color: TEXT, letterSpacing: '-0.04em', lineHeight: 1.1 }}>
              {company}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: MUTED, marginBottom: 36, flexWrap: 'wrap' }}>
              <span>{analysis.rep_name}</span>
              <span style={{ width: 3, height: 3, borderRadius: 99, background: MUTED, display: 'inline-block', flexShrink: 0 }} />
              <span>{analysis.call_type}</span>
              <span style={{ width: 3, height: 3, borderRadius: 99, background: MUTED, display: 'inline-block', flexShrink: 0 }} />
              <span>{fmtDate(analysis.analyzed_at)}</span>
            </div>

            {/* Score row */}
            <div style={{ display: 'flex', gap: 32, marginBottom: 36, flexWrap: 'wrap' }}>
              {lq && (
                <ScoreRing
                  score={lq.score_qualificacao}
                  label="Score do Lead"
                  sublabel={lq.qualificado ? 'Qualificado' : 'Não qualificado'}
                />
              )}
              {icp && icp.score != null && (
                <ScoreRing
                  score={icp.score}
                  label="Fit com ICP"
                  sublabel={icp.veredicto?.split(' ').slice(0, 4).join(' ') ?? ''}
                />
              )}
            </div>

            {/* Summary */}
            <p style={{ margin: 0, maxWidth: 680, fontSize: 15, lineHeight: 1.7, color: TEXT, letterSpacing: '-0.01em' }}>
              {analysis.summary}
            </p>

          </motion.div>
        </section>

        {/* ── Content blocks ── */}
        <div style={{ padding: `0 ${contentPad}`, display: 'flex', flexDirection: 'column', gap: 56, paddingTop: 56, paddingBottom: 120 }}>

          {/* Bloco 1 — O que sabemos do lead */}
          {hasCRM && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.08 }}>
              <SectionHeader
                label="Dados do lead"
                title="O que sabemos do lead"
                meta="Informações coletadas pelo SDR na call de qualificação"
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {contactFields.map((f, i) => (
                  <div key={i} style={{ ...GLASS, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED, marginBottom: 4 }}>
                        {f.label}
                      </span>
                      <span style={{ display: 'block', fontSize: 14, color: TEXT, fontWeight: 500, wordBreak: 'break-word' }}>
                        {f.value}
                      </span>
                    </div>
                    <CopyBtn text={f.value} />
                  </div>
                ))}
                {crmInsights.map((ins, i) => (
                  <div key={i} style={{ ...GLASS, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED, marginBottom: 4 }}>
                        {ins.key}
                      </span>
                      <span style={{ display: 'block', fontSize: 14, color: TEXT, fontWeight: 500, wordBreak: 'break-word' }}>
                        {ins.value}
                      </span>
                    </div>
                    <CopyBtn text={ins.value} />
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Bloco 2 — O que o SDR descobriu */}
          {fwComps.length > 0 && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.12 }}>
              <SectionHeader
                label="Framework"
                title="O que o SDR descobriu"
                meta={`${fwType} · ${fwComps.length} critérios avaliados`}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {fwComps.map((c, i) => (
                  <FrameworkRow key={i} c={c} delay={0.04 + i * 0.05} />
                ))}
              </div>
            </motion.section>
          )}

          {/* Bloco 3 — Sinais da conversa */}
          {(positive.length > 0 || critical.length > 0) && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.16 }}>
              <SectionHeader
                label="Sinais"
                title="Sinais da conversa"
                meta={`${positive.length + critical.length} momentos detectados na transcrição`}
              />
              <div style={{ display: 'grid', gridTemplateColumns: positive.length > 0 && critical.length > 0 ? '1fr 1fr' : '1fr', gap: 16 }}>

                {/* Sinais positivos */}
                {positive.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ width: 20, height: 20, borderRadius: 99, background: 'rgba(74,222,128,0.15)', display: 'grid', placeItems: 'center', fontSize: 11, color: GOOD }}>✓</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: GOOD }}>Sinais positivos</span>
                    </div>
                    {positive.map((m, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: 0.1 + i * 0.06 }}
                        style={{
                          ...GLASS,
                          background: 'rgba(34,197,94,0.05)',
                          border: '1px solid rgba(74,222,128,0.2)',
                          borderLeft: `3px solid ${GOOD}`,
                          borderRadius: 12, padding: '16px 18px',
                          display: 'flex', flexDirection: 'column', gap: 8,
                        }}
                      >
                        <p style={{ margin: 0, fontSize: 14, color: TEXT, fontStyle: 'italic', lineHeight: 1.6 }}>
                          &ldquo;{m.quote}&rdquo;
                        </p>
                        <p style={{ margin: 0, fontSize: 13, color: TEXT, lineHeight: 1.55, opacity: 0.85 }}>
                          {m.note}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Pontos de atenção */}
                {critical.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ width: 20, height: 20, borderRadius: 99, background: 'rgba(251,191,36,0.15)', display: 'grid', placeItems: 'center', fontSize: 11, color: AMBER }}>⚠</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: AMBER }}>Pontos de atenção</span>
                    </div>
                    {critical.map((m, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: 0.1 + i * 0.06 }}
                        style={{
                          ...GLASS,
                          background: 'rgba(251,191,36,0.04)',
                          border: '1px solid rgba(251,191,36,0.2)',
                          borderLeft: `3px solid ${AMBER}`,
                          borderRadius: 12, padding: '16px 18px',
                          display: 'flex', flexDirection: 'column', gap: 8,
                        }}
                      >
                        <p style={{ margin: 0, fontSize: 14, color: TEXT, fontStyle: 'italic', lineHeight: 1.6 }}>
                          &ldquo;{m.quote}&rdquo;
                        </p>
                        <p style={{ margin: 0, fontSize: 13, color: TEXT, lineHeight: 1.55, opacity: 0.85 }}>
                          {m.note}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
              <p style={{ margin: '16px 0 0', fontSize: 12, color: MUTED, lineHeight: 1.5 }}>
                Momentos detectados automaticamente na transcrição. Considere o contexto da conversa.
              </p>
            </motion.section>
          )}

          {/* Bloco 4 — O que ainda está em aberto */}
          {fwComps.length > 0 && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.2 }}>
              <SectionHeader
                label="Gaps"
                title="O que ainda está em aberto"
                meta="Critérios que o SDR não mapeou completamente — investigue nesta reunião"
              />

              {gaps.length === 0 ? (
                <div style={{ ...GLASS, background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(74,222,128,0.25)', borderRadius: 12, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ width: 32, height: 32, borderRadius: 99, background: 'rgba(74,222,128,0.15)', display: 'grid', placeItems: 'center', color: GOOD, fontSize: 16, flexShrink: 0 }}>✓</span>
                  <div>
                    <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: GOOD }}>Tudo bem mapeado</p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: TEXT }}>O SDR cobriu todos os critérios. Foque em aprofundar e avançar o processo de decisão.</p>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {gaps.map((c, i) => {
                    const isCrit = c.score < 6;
                    const clr    = isCrit ? RED : AMBER;
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05 + i * 0.06 }}
                        style={{
                          ...GLASS,
                          background: isCrit ? 'rgba(248,113,113,0.04)' : 'rgba(251,191,36,0.04)',
                          border: `1px solid ${isCrit ? 'rgba(248,113,113,0.25)' : 'rgba(251,191,36,0.25)'}`,
                          borderLeft: `3px solid ${clr}`,
                          borderRadius: 12, padding: '16px 18px',
                          display: 'flex', flexDirection: 'column', gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                          <span style={{ fontSize: 14, fontWeight: 600, color: TEXT }}>{c.name}</span>
                          <span style={{
                            fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em',
                            color: clr, background: `${clr}18`, padding: '3px 10px', borderRadius: 99, flexShrink: 0,
                          }}>
                            {isCrit ? 'Crítico' : 'Investigar'}
                          </span>
                        </div>
                        {c.feedback && (
                          <p style={{ margin: 0, fontSize: 13, color: TEXT, lineHeight: 1.6 }}>
                            {c.feedback}
                          </p>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}

          {/* Bloco 5 — Próximas ações */}
          {actions.length > 0 && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.24 }}>
              <SectionHeader
                label="Ações"
                title="Próximas ações"
                meta={`${actions.length} recomendações prioritárias para esta reunião`}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {actions.map((opp, i) => {
                  const clr = urgColor(opp.urgencia);
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: 0.05 + i * 0.06 }}
                      style={{
                        ...GLASS,
                        borderLeft: `3px solid ${clr}`,
                        borderRadius: 12, padding: '18px 20px',
                        display: 'grid',
                        gridTemplateColumns: 'auto auto 1fr',
                        gap: 14, alignItems: 'flex-start',
                      }}
                    >
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: MUTED, paddingTop: 2 }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span style={{
                        fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em',
                        color: clr, background: `${clr}18`, padding: '3px 10px', borderRadius: 99,
                        height: 'fit-content',
                      }}>
                        {urgLabel(opp.urgencia)}
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: TEXT, letterSpacing: '-0.01em', lineHeight: 1.3 }}>
                          {opp.oportunidade}
                        </span>
                        <span style={{ fontSize: 14, color: TEXT, lineHeight: 1.65, opacity: 0.85 }}>
                          {opp.como_explorar}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.section>
          )}

          {/* Bloco 6 — Dados para o CRM */}
          {hasCRM && (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1], delay: 0.28 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: MUTED, marginBottom: 6 }}>
                    CRM
                  </span>
                  <span style={{ display: 'block', fontSize: 22, fontWeight: 600, color: TEXT, letterSpacing: '-0.03em', lineHeight: 1.25 }}>
                    Dados para o CRM
                  </span>
                  <span style={{ display: 'block', fontSize: 12, color: MUTED, marginTop: 5 }}>
                    {contactFields.length + crmInsights.length} campos prontos para copiar
                  </span>
                </div>
                <CopyBtn text={generateBriefingText(analysis)} label="Copiar tudo" />
              </div>

              <div style={{ ...GLASS, overflow: 'hidden' }}>
                {[...contactFields.map(f => ({ label: f.label, value: f.value })), ...crmInsights.map(ins => ({ label: ins.key, value: ins.value }))].map((item, i, arr) => (
                  <div
                    key={i}
                    style={{
                      display: 'grid', gridTemplateColumns: '1fr auto',
                      gap: 12, padding: '13px 18px',
                      borderTop: i === 0 ? 'none' : `1px solid ${BORDER}`,
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED, marginBottom: 3 }}>
                        {item.label}
                      </span>
                      <span style={{ display: 'block', fontSize: 13, color: TEXT, lineHeight: 1.45, wordBreak: 'break-word' }}>
                        {item.value}
                      </span>
                    </div>
                    <CopyBtn text={item.value} />
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {/* Rodapé */}
          <footer style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 28, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <a
              href={`/analysis/${analysisId}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: GREEN, fontWeight: 500, textDecoration: 'none' }}
            >
              Ver análise completa do SDR
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2.5 6h7M6.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
            <p style={{ margin: 0, fontSize: 12, color: MUTED, lineHeight: 1.6 }}>
              Gerado automaticamente por Sales AI · {fmtDate(analysis.analyzed_at)} · a partir da call de {analysis.rep_name}
              <br />
              Este briefing é gerado por IA a partir da transcrição da call. Verifique informações críticas antes da reunião.
            </p>
          </footer>

        </div>
      </div>
    </div>
  );
}
