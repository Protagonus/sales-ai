'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CallAnalysis, FrameworkComponent, PerformanceDetail } from '@/lib/types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(s: number) {
  if (s < 60) return 'var(--score-critical)';
  if (s < 80) return 'var(--score-developing)';
  return 'var(--score-good)';
}
function scoreBg(s: number) {
  if (s < 60) return 'var(--score-critical-subtle)';
  if (s < 80) return 'var(--score-developing-subtle)';
  return 'var(--score-good-subtle)';
}
function skillColor(s: number) {
  if (s >= 8) return 'var(--score-good)';
  if (s >= 6) return 'var(--score-developing)';
  return 'var(--score-critical)';
}
function fwColor(s: number): 'green' | 'amber' | 'red' {
  return s >= 8 ? 'green' : s >= 6 ? 'amber' : 'red';
}
function fwColorVar(s: number) {
  return s >= 8 ? 'var(--score-good)' : s >= 6 ? 'var(--score-developing)' : 'var(--score-critical)';
}
function fwChipCls(s: number) { return s >= 8 ? 'good' : s >= 6 ? 'warn' : 'crit'; }
function fwChipIcon(s: number) { return s >= 8 ? '✓' : s >= 6 ? '⚠' : '✗'; }
function chipClass(st: string) { return st === 'positivo' ? 'good' : st === 'inconclusivo' ? 'warn' : 'bad'; }
function chipMark(st: string) { return st === 'positivo' ? '✓' : st === 'inconclusivo' ? '?' : '✗'; }
function urgClass(u: string) { return u === 'high' ? 'alta' : u === 'medium' ? 'media' : 'baixa'; }
function urgLabel(u: string) { return u === 'high' ? 'Alta' : u === 'medium' ? 'Média' : 'Baixa'; }
function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return iso; }
}

// ─── Framework card (single) ───────────────────────────────────────────────────

function PerfDetail({ d, compact }: { d: PerformanceDetail; compact?: boolean }) {
  const pos = d.positivos?.slice(0, 1) ?? [];
  const neg = d.negativos?.slice(0, 1) ?? [];
  const mel = d.como_melhorar?.slice(0, 1) ?? [];
  const gap = compact ? 10 : 14;

  const pillBase: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', width: 'fit-content',
    fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em',
    padding: '4px 10px', borderRadius: 99, whiteSpace: 'nowrap',
  };
  const textBase: React.CSSProperties = {
    margin: 0, fontSize: compact ? 14 : 15, lineHeight: 1.6,
    letterSpacing: '-0.008em', color: '#f1f5f9',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }}>
      {pos.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <span style={{ ...pillBase, background: 'rgba(34,197,94,0.15)', color: '#4ade80' }}>● O que foi bem</span>
          {pos.map((t, i) => <p key={i} style={textBase}>{t}</p>)}
        </div>
      )}
      {neg.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <span style={{ ...pillBase, background: 'rgba(248,113,113,0.15)', color: '#f87171' }}>● Pontos de atenção</span>
          {neg.map((t, i) => <p key={i} style={textBase}>{t}</p>)}
        </div>
      )}
      {mel.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <span style={{ ...pillBase, background: 'rgba(148,163,184,0.13)', color: '#94a3b8' }}>→ Melhoria</span>
          {mel.map((t, i) => <p key={i} style={{ ...textBase, color: '#ffffff', fontWeight: 500 }}>{t}</p>)}
        </div>
      )}
    </div>
  );
}

function FwCard({ c }: { c: FrameworkComponent }) {
  const colorVar = fwColorVar(c.score);
  const glowColor = c.score >= 7
    ? 'rgba(34,197,94,0.22)'
    : c.score >= 4
    ? 'rgba(245,158,11,0.22)'
    : 'rgba(239,68,68,0.22)';
  const pct = (c.score / 10) * 100;

  return (
    <motion.div
      className="fw-card-hoverable"
      whileHover={{ y: -5 }}
      transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
      style={{
        background: 'var(--card)',
        border: '1px solid var(--border)',
        borderLeft: `3px solid ${colorVar}`,
        borderRadius: 12,
        padding: '20px 20px 20px 18px',
        display: 'flex', flexDirection: 'column', gap: 14,
        height: '100%',
        cursor: 'default',
        '--card-glow': glowColor,
        '--card-accent': colorVar,
      } as React.CSSProperties}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{
            display: 'block',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
            color: colorVar, opacity: 0.85, marginBottom: 5,
          }}>{c.letter}</span>
          <span style={{
            display: 'block', fontSize: 14, fontWeight: 500,
            color: 'var(--foreground)', letterSpacing: '-0.01em', lineHeight: 1.3,
          }}>{c.name}</span>
        </div>
        <div style={{ flexShrink: 0, textAlign: 'right' }}>
          <span style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 30, fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1, color: colorVar,
          }}>{c.score}</span>
          <span style={{ fontSize: 12, color: 'var(--muted-foreground)', marginLeft: 1 }}>/10</span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 3, borderRadius: 99, background: 'var(--muted)', overflow: 'hidden' }}>
        <motion.div
          style={{ height: '100%', borderRadius: 99, background: colorVar }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.4, ease: [0.32, 0.72, 0, 1], delay: 0.35 }}
        />
      </div>

      {/* Feedback */}
      {c.feedback && (
        <p style={{
          margin: 0, fontSize: 14, color: '#e2e8f0',
          lineHeight: 1.65, letterSpacing: '-0.008em',
        }}>{c.feedback}</p>
      )}

      {/* Performance detail */}
      {c.detalhe && <PerfDetail d={c.detalhe} />}
    </motion.div>
  );
}

// ─── Framework cards row (single horizontal line, scrollable) ─────────────────

// First card sits at ~25 % of the viewport; every snap after that aligns to
// the same position via scroll-padding-left.
const CARD_LEAD = 'max(60px, calc(25vw - 144px))';
const FADE_SIDE  = 160; // symmetric fade width once user scrolls past start

function FwCards({ components }: { components: FrameworkComponent[] }) {
  const scrollRef   = useRef<HTMLDivElement>(null);
  const [atStart,   setAtStart]   = useState(true);
  const [atEnd,     setAtEnd]     = useState(false);
  const [leftFadeW, setLeftFadeW] = useState(240); // replaced with real px on mount

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    // Resolve the CSS max() expression to an actual pixel number.
    const leadPx = parseFloat(getComputedStyle(el).paddingLeft);
    setLeftFadeW(leadPx);

    const check = () => {
      const start = el.scrollLeft < 4;
      const end   = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      setAtStart(start);
      setAtEnd(end);
      setLeftFadeW(start ? leadPx : FADE_SIDE);
    };

    check();
    el.addEventListener('scroll', check, { passive: true });
    return () => el.removeEventListener('scroll', check);
  }, []);

  const nudge = (dir: 'l' | 'r') =>
    scrollRef.current?.scrollBy({ left: dir === 'r' ? 320 : -320, behavior: 'smooth' });

  // paddingTop=8, paddingBottom=28 → visual card area is shifted 10px above true 50%
  const arrowBtn = (side: 'left' | 'right', hidden: boolean): React.CSSProperties => ({
    position: 'absolute',
    [side]: 36,
    top: 'calc(50% - 10px)',
    transform: 'translateY(-50%)',
    width: 42, height: 42,
    borderRadius: 99,
    background: 'rgba(255,255,255,0.15)',
    border: '1px solid rgba(255,255,255,0.35)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer',
    zIndex: 4,
    color: '#ffffff',
    opacity: hidden ? 0 : 1,
    pointerEvents: (hidden ? 'none' : 'auto') as React.CSSProperties['pointerEvents'],
    transition: 'opacity 0.22s, background 0.15s',
    padding: 0, margin: 0, outline: 'none', fontFamily: 'inherit',
  });

  return (
    <div style={{ position: 'relative' }}>
      {/* Left fade — wide at start, shrinks to FADE_SIDE after first scroll */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0,
        width: leftFadeW,
        transition: 'width 0.44s cubic-bezier(0.32,0.72,0,1)',
        background: 'linear-gradient(to right, var(--background), transparent)',
        zIndex: 2, pointerEvents: 'none',
      }} />
      {/* Right fade */}
      <div style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: FADE_SIDE,
        background: 'linear-gradient(to left, var(--background), transparent)',
        zIndex: 2, pointerEvents: 'none',
      }} />

      {/* Left chevron — appears after first scroll */}
      <button style={arrowBtn('left', atStart)} onClick={() => nudge('l')} tabIndex={-1} aria-hidden>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M11 4L6 9L11 14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      {/* Right chevron — visible on load, fades out at end */}
      <button style={arrowBtn('right', atEnd)} onClick={() => nudge('r')} tabIndex={-1} aria-hidden>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M7 4L12 9L7 14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Scroll container */}
      <div
        ref={scrollRef}
        className="fw-cards-scroll"
        style={{
          display: 'flex', gap: 16,
          overflowX: 'auto', scrollSnapType: 'x mandatory',
          paddingTop: 8, paddingBottom: 28,
          paddingLeft: CARD_LEAD,
          paddingRight: FADE_SIDE,
          scrollPaddingLeft: CARD_LEAD,
          WebkitOverflowScrolling: 'touch' as const,
        }}
      >
        {components.map((c, i) => (
          <motion.div
            key={i}
            style={{ flex: '0 0 288px', scrollSnapAlign: 'start' }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.52, ease: [0.32, 0.72, 0, 1], delay: 0.08 + i * 0.07 }}
          >
            <FwCard c={c} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Framework rows with insights (7+ components) ────────────────────────────

function FwList({ components }: { components: FrameworkComponent[] }) {
  return (
    <div className="fw-list">
      {components.map((c, i) => {
        const cc  = fwColor(c.score);
        const pct = (c.score / 10) * 100;
        return (
          <div key={i} className="fw-row">
            <span className={`fw-row-letter ${cc}`}>{c.letter}</span>
            <div className="fw-row-body">
              <div className="fw-row-top">
                <span className="fw-row-name">{c.name}</span>
                <div className="fw-row-track">
                  <div className="fw-row-fill" style={{ width: `${pct}%`, background: fwColorVar(c.score) }} />
                </div>
                <span className="fw-row-score" style={{ color: fwColorVar(c.score) }}>
                  {c.score}<em>/10</em>
                </span>
              </div>
              {c.feedback && <p className="fw-row-insight">{c.feedback}</p>}
              {c.detalhe && <PerfDetail d={c.detalhe} compact />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Copy button ───────────────────────────────────────────────────────────────

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="crm-copy"
      title="Copiar"
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); } catch { return; }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? (
        <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
          <path d="M2 6l3 3 5-7" stroke="var(--score-good)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
          <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
          <path d="M2 9V2.5C2 2.22 2.22 2 2.5 2H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
        </svg>
      )}
    </button>
  );
}

// ─── Transcript view ───────────────────────────────────────────────────────────

interface Turn { speaker: string | null; text: string; speakerIdx: number }

function parseTranscriptTurns(text: string): { turns: Turn[]; hasSpeakers: boolean } {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  // Pattern: optional [timestamp] then "Speaker Name: text"
  const re = /^(?:\[[\d:.]+\]\s*)?([^\n:]{1,40}):\s+(.+)/;

  const speakerOrder: string[] = [];
  const speakerIdx = (name: string): number => {
    const existing = speakerOrder.indexOf(name);
    if (existing >= 0) return existing;
    speakerOrder.push(name);
    return speakerOrder.length - 1;
  };

  // Count how many lines match speaker pattern to decide if transcript is formatted
  const matched = lines.filter(l => re.test(l));
  const hasSpeakers = matched.length >= 3 || (matched.length > 0 && matched.length / lines.length > 0.3);

  if (!hasSpeakers) {
    return { turns: [{ speaker: null, text: lines.join('\n'), speakerIdx: -1 }], hasSpeakers: false };
  }

  const turns: Turn[] = [];
  let curSpeaker: string | null = null;
  let curIdx = -1;
  let curLines: string[] = [];

  for (const line of lines) {
    const m = line.match(re);
    if (m) {
      if (curLines.length) turns.push({ speaker: curSpeaker, text: curLines.join(' '), speakerIdx: curIdx });
      curSpeaker = m[1];
      curIdx = speakerIdx(m[1]);
      curLines = [m[2]];
    } else {
      curLines.push(line);
    }
  }
  if (curLines.length) turns.push({ speaker: curSpeaker, text: curLines.join(' '), speakerIdx: curIdx });

  return { turns, hasSpeakers: true };
}

const SPK_COLORS = ['var(--primary)', 'var(--score-good)', 'var(--score-developing)'];

function TranscriptView({ text, repName }: { text: string; repName: string }) {
  const [copied, setCopied] = useState(false);
  const { turns, hasSpeakers } = React.useMemo(() => parseTranscriptTurns(text), [text]);

  const wordCount = text.trim().split(/\s+/).length;
  const readMin = Math.ceil(wordCount / 180);

  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '52px 40px 160px' }}>

      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        gap: 24, marginBottom: 44, paddingBottom: 20,
        borderBottom: '1px solid var(--border)',
      }}>
        <div>
          <p style={{ margin: '0 0 5px', fontSize: 15, fontWeight: 500, letterSpacing: '-0.02em', color: 'var(--foreground)' }}>
            Transcrição — {repName}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--muted-foreground)' }}>
            <span>{wordCount.toLocaleString('pt-BR')} palavras</span>
            <span style={{ width: 3, height: 3, borderRadius: 99, background: 'var(--muted-foreground)', display: 'inline-block', flexShrink: 0 }} />
            <span>~{readMin} min de leitura</span>
            {hasSpeakers && (
              <>
                <span style={{ width: 3, height: 3, borderRadius: 99, background: 'var(--muted-foreground)', display: 'inline-block', flexShrink: 0 }} />
                <span>por turnos de fala</span>
              </>
            )}
          </div>
        </div>
        <button
          onClick={copy}
          style={{
            flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6,
            height: 32, padding: '0 14px',
            border: `1px solid ${copied ? 'color-mix(in srgb, var(--score-good) 35%, transparent)' : 'var(--border)'}`,
            borderRadius: 999, background: 'transparent',
            fontSize: 12, fontWeight: 500,
            color: copied ? 'var(--score-good)' : 'var(--muted-foreground)',
            cursor: 'pointer', fontFamily: 'inherit', letterSpacing: '-0.01em',
            transition: 'all 0.15s', whiteSpace: 'nowrap',
          }}
        >
          {copied ? (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6l3 3 5-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M2 9V2.5C2 2.22 2.22 2 2.5 2H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          )}
          {copied ? 'Copiado' : 'Copiar tudo'}
        </button>
      </div>

      {/* Turns */}
      {hasSpeakers ? (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {turns.map((t, i) => (
            <motion.div
              key={i}
              style={{
                display: 'grid', gridTemplateColumns: '96px 1fr', gap: '0 24px',
                padding: i === 0 ? '0 0 16px' : '16px 0',
                borderTop: i === 0 ? 'none' : '1px solid var(--border)',
              }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1], delay: Math.min(i * 0.018, 0.35) }}
            >
              <div style={{ paddingTop: 3, textAlign: 'right' }}>
                <span style={{
                  display: 'block',
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 9, fontWeight: 500,
                  letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: t.speakerIdx >= 0 ? (SPK_COLORS[Math.min(t.speakerIdx, 2)] ?? 'var(--muted-foreground)') : 'var(--muted-foreground)',
                  lineHeight: 1.4, wordBreak: 'break-word',
                }}>
                  {t.speaker ?? '—'}
                </span>
              </div>
              <p style={{
                margin: 0, fontSize: 14, lineHeight: 1.75,
                color: 'var(--foreground)', letterSpacing: '-0.006em',
                whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              }}>
                {t.text}
              </p>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          style={{
            margin: 0, fontSize: 14, lineHeight: 1.75,
            color: 'var(--foreground)', letterSpacing: '-0.006em',
            whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          }}
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

type DashTab = 'analysis' | 'transcript';

interface Props {
  analysis: CallAnalysis;
  onBack?: () => void;
}

export function AnalysisDashboard({ analysis, onBack }: Props) {
  const [tab, setTab] = useState<DashTab>('analysis');
  const hasTranscript = !!analysis.transcript?.trim();

  const score = analysis.overall_score;
  const color = scoreColor(score);
  const bg    = scoreBg(score);

  const fwComps  = analysis.framework_adherence?.components ?? [];
  const fwType   = analysis.framework_adherence?.framework_type ?? '';
  const hasFw    = fwComps.length > 0;
  const fwAvg    = hasFw
    ? Math.round((fwComps.reduce((s, c) => s + c.score, 0) / fwComps.length) * 10) / 10
    : null;
  const useCards = fwComps.length <= 6;

  const skills  = analysis.communication_skills ?? [];
  const icp     = analysis.icp_fit;
  const hasICP  = !!(icp?.criterios?.length);
  const icpGood = (icp?.score ?? 0) >= 70;
  const actions = analysis.conversion_opportunities ?? [];
  const crmData = analysis.crm_insights ?? [];
  const crmCon  = analysis.crm_contact;
  const hasCRM  = !!(crmData.length || crmCon);

  const repGrade   = analysis.rep_grade;
  const gradeColor = repGrade?.letter === 'A' ? 'var(--score-elite)'
    : repGrade?.letter === 'B' ? 'var(--score-good)'
    : 'var(--score-developing)';

  const talkRep = analysis.talk_ratio?.rep ?? 40;
  const talkPro = analysis.talk_ratio?.prospect ?? 60;
  const talkOk  = talkRep <= 45;

  const company = crmCon?.company ?? analysis.product ?? 'Análise';

  const fwChips = hasFw ? fwComps.map(c => ({
    name: c.name,
    icon: fwChipIcon(c.score),
    cls:  fwChipCls(c.score),
  })) : [];

  const contactFields = ([
    crmCon?.name      ? { label: 'Nome',    value: crmCon.name }      : null,
    crmCon?.company   ? { label: 'Empresa', value: crmCon.company }   : null,
    crmCon?.role      ? { label: 'Cargo',   value: crmCon.role }      : null,
    crmCon?.team_size ? { label: 'Time',    value: crmCon.team_size } : null,
    crmCon?.email     ? { label: 'Email',   value: crmCon.email }     : null,
  ] as ({ label: string; value: string } | null)[]).filter(Boolean) as { label: string; value: string }[];
  const totalCrm = crmData.length + contactFields.length;

  return (
    <>
      {/* ── Appbar ── */}
      <header className="appbar">
        <div className="left">
          <div className="brand">
            <div className="brand-mark">S</div>
            <span>Sales AI</span>
          </div>
          <div className="crumb">
            <svg width="10" height="10" viewBox="0 0 10 10">
              <path d="M3 1l4 4-4 4" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span>Calls</span>
            <svg width="10" height="10" viewBox="0 0 10 10">
              <path d="M3 1l4 4-4 4" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="now">{analysis.rep_name} → {company}</span>
          </div>
        </div>
        <div className="right">
          <div className="meta">
            <span>{fmtDate(analysis.analyzed_at)}</span>
            <span className="dot" />
            <span>{analysis.call_type}</span>
          </div>
          {onBack && <button className="pill-btn" onClick={onBack}>← Nova análise</button>}
        </div>
      </header>

      {/* ── Overview — full-bleed editorial zone, outside content-shell ── */}
      <section className="s-overview anim">

        <div className="ov-body">

          {/* Column 1: identity */}
          <div className="ov-col-left">
            <span className="ov-eyebrow">{analysis.call_type}</span>
            <h1 className="ov-title">{company}</h1>
            <div className="ov-meta-list">
              <span>{analysis.rep_name}</span>
              <span>{fmtDate(analysis.analyzed_at)}</span>
              {hasFw && fwAvg !== null && (
                <span>
                  {fwType} avg{' '}
                  <strong style={{ color, fontWeight: 500 }}>{fwAvg}/10</strong>
                </span>
              )}
              {analysis.lead_qualification && (
                <span style={{
                  color: analysis.lead_qualification.qualificado
                    ? 'var(--score-good)'
                    : 'var(--muted-foreground)',
                }}>
                  {analysis.lead_qualification.qualificado ? 'Lead qualificado' : 'Não qualificado'}
                </span>
              )}
            </div>
          </div>

          {/* Column 2: summary */}
          <div className="ov-col-mid">
            <p className="ov-summary">{analysis.summary}</p>
          </div>

          {/* Column 3: score */}
          <div className="ov-col-right">
            <div className="ov-score-wrap">
              <span className="ov-score-num" style={{ color }}>{score}</span>
              <span className="ov-score-denom">/100</span>
            </div>
            <div className="ov-score-meta">
              <span className="ov-badge" style={{ background: bg, color }}>{analysis.badge}</span>
              {repGrade && (
                <span className="ov-grade-tag" style={{ color: gradeColor }}>{repGrade.letter}</span>
              )}
            </div>
          </div>

        </div>

        {/* Footer strip: chips + talk ratio */}
        <div className="ov-foot">
          <div className="ov-foot-inner">
            {fwChips.length > 0 ? (
              <div className="ov-chips">
                {fwChips.map((chip, i) => (
                  <span key={i} className={`ov-chip ${chip.cls}`}>
                    {chip.icon} {chip.name}
                  </span>
                ))}
              </div>
            ) : <div />}
            <div className="ov-talk-block">
              <span className="ov-talk-label">Tempo de fala</span>
              <div className="ov-talk-track">
                <div className="ov-talk-rep" style={{ width: `${talkRep}%` }} />
                <div className="ov-talk-pro" style={{ width: `${talkPro}%` }} />
              </div>
              <span style={{ color: 'var(--muted-foreground)' }}>Vendedor {talkRep}%</span>
              <span style={{ color: 'var(--muted-foreground)', opacity: 0.4 }}>·</span>
              <span style={{ color: 'var(--score-good)' }}>Lead {talkPro}%</span>
              <span style={{ color: talkOk ? 'var(--score-good)' : 'var(--score-developing)', fontWeight: 500 }}>
                {talkOk ? '· Ideal' : '· Alto'}
              </span>
            </div>
          </div>
        </div>

      </section>

      {/* ── Tab bar — sticky below overview ── */}
      {hasTranscript && (
        <div style={{
          position: 'sticky', top: 52, zIndex: 25,
          height: 44, display: 'flex', alignItems: 'center',
          padding: '0 clamp(40px, calc(50vw - 420px), 460px)',
          background: 'var(--background)',
          borderBottom: '1px solid var(--border)',
          gap: 4,
        }}>
          {(['analysis', 'transcript'] as DashTab[]).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  height: 44, padding: '0 14px', marginBottom: -1,
                  display: 'inline-flex', alignItems: 'center', gap: 7,
                  fontSize: 13, fontWeight: 500,
                  color: active ? 'var(--foreground)' : 'var(--muted-foreground)',
                  border: 'none',
                  borderBottom: active ? '2px solid var(--primary)' : '2px solid transparent',
                  background: 'transparent',
                  cursor: 'pointer', fontFamily: 'inherit',
                  letterSpacing: '-0.01em', whiteSpace: 'nowrap',
                  transition: 'color 0.15s',
                }}
              >
                {t === 'analysis' ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ opacity: active ? 1 : 0.5 }}>
                    <rect x="1" y="1" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
                    <rect x="8" y="1" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
                    <rect x="1" y="8" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
                    <rect x="8" y="8" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.4"/>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ opacity: active ? 1 : 0.5 }}>
                    <rect x="1.5" y="1.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.4"/>
                    <path d="M4 5h6M4 7.5h6M4 10h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                )}
                {t === 'analysis' ? 'Análise' : 'Transcrição'}
              </button>
            );
          })}
        </div>
      )}

      {/* ── Framework — full-bleed fora do content-shell ── */}
      {tab === 'analysis' && hasFw && (
        <section className="fw-full-section anim d1">
          <div style={{ maxWidth: 920, margin: '0 auto', padding: '0 56px 28px' }}>
            <span className="s-label">Framework</span>
            <span className="s-title" style={{ display: 'block' }}>{fwType}</span>
            {fwAvg !== null && (
              <span className="s-meta-text">{fwComps.length} componentes · média {fwAvg}/10</span>
            )}
          </div>
          {useCards
            ? <FwCards components={fwComps} />
            : <div style={{ maxWidth: 920, margin: '0 auto', padding: '0 56px' }}><FwList components={fwComps} /></div>
          }
        </section>
      )}

      {/* ── Transcript view ── */}
      {tab === 'transcript' && hasTranscript && (
        <TranscriptView text={analysis.transcript!} repName={analysis.rep_name} />
      )}

      {/* ── Content ── */}
      {tab === 'analysis' && <div className="content-shell">

        {/* 3. Best quote */}
        {analysis.best_quote?.quote && (
          <section className="content-section anim d2">
            <div className="s-header">
              <span className="s-label">Frase do cliente</span>
              <span className="s-title">Frase mais relevante da call</span>
              {analysis.best_quote.timestamp && (
                <span className="s-meta-text">min {analysis.best_quote.timestamp}</span>
              )}
            </div>
            <div className="best-quote-card">
              <div className="best-quote-inner">
                <p className="best-quote-text">{analysis.best_quote.quote}</p>
              </div>
              {analysis.best_quote.why && (
                <div className="best-quote-footer">
                  <p className="best-quote-why">
                    <strong>Por que esta?</strong>{analysis.best_quote.why}
                  </p>
                  <span className="best-quote-label">Cliente</span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 5. Skills */}
        {skills.length > 0 && (
          <section className="content-section anim d2">
            <div className="s-header">
              <span className="s-label">Comunicação</span>
              <span className="s-title">Habilidades do vendedor</span>
              <span className="s-meta-text">{skills.length} dimensões avaliadas</span>
            </div>
            <div className="fw-list">
              {skills.map((sk, i) => (
                <div key={i} className="sk-row">
                  <span className="sk-row-name">{sk.name}</span>
                  <div className="sk-row-track">
                    <div className="fw-row-fill" style={{ width: `${sk.score * 10}%`, background: skillColor(sk.score) }} />
                  </div>
                  <span className="sk-row-score" style={{ color: skillColor(sk.score) }}>
                    {sk.score}<em>/10</em>
                  </span>
                  <span className="sk-row-note">{sk.note}</span>
                  {sk.detalhe && (
                    <div className="sk-detail">
                      <PerfDetail d={sk.detalhe} compact />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. ICP */}
        {hasICP && (
          <section className="content-section anim d3">
            <div className="s-header">
              <span className="s-label">ICP</span>
              <span className="s-title">Aderência ao perfil ideal</span>
              <span className="s-meta-text">{icp!.criterios.length} critérios avaliados</span>
            </div>
            <div className="card">
              <div className="icp-grid">
                {icp!.criterios.map((c, i) => (
                  <div key={i} className={`icp-chip ${chipClass(c.status)}`}>
                    <div className="icp-mark">{chipMark(c.status)}</div>
                    <div className="icp-info">
                      <span className="icp-label">{c.criterio}</span>
                      <span className="icp-value">{c.valor_prospect}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className={`icp-banner${icpGood ? '' : ' warn'}`}>
                <div className="ico">
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                    {icpGood
                      ? <path d="M2 6l3 3 5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      : <path d="M6 2v5M6 9.5v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                    }
                  </svg>
                </div>
                <span>{icp!.veredicto}</span>
              </div>
            </div>
          </section>
        )}

        {/* 5. Actions */}
        {actions.length > 0 && (
          <section className="content-section anim d3">
            <div className="s-header">
              <span className="s-label">Próximas ações</span>
              <span className="s-title">Recomendações para a próxima call</span>
              <span className="s-meta-text">{actions.length} itens priorizados</span>
            </div>
            <div className="card actions-list">
              {actions.map((opp, i) => {
                const cls = urgClass(opp.urgencia);
                return (
                  <div key={i} className={`action ${cls}`}>
                    <span className="action-num">{String(i + 1).padStart(2, '0')}</span>
                    <span className={`action-urg ${cls}`}>{urgLabel(opp.urgencia)}</span>
                    <div className="action-body">
                      <span className="action-title">{opp.oportunidade}</span>
                      <span className="action-desc">{opp.como_explorar}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. CRM */}
        {hasCRM && (
          <section className="content-section anim d4">
            <div className="s-header">
              <span className="s-label">CRM</span>
              <span className="s-title">Atualização do CRM</span>
              <span className="s-meta-text">{totalCrm} campos prontos para sincronizar</span>
            </div>
            <div className="card crm-card">
              <div className="crm-section-label">Insights da call</div>
              {crmData.map((ins, i) => (
                <div key={i} className="crm-row priority">
                  <div>
                    <span className="crm-key">{ins.key}</span>
                    <span className="crm-val">{ins.value}</span>
                  </div>
                  <CopyBtn text={ins.value} />
                </div>
              ))}
              {contactFields.length > 0 && (
                <details className="crm-collapse">
                  <summary>
                    <span>Dados de cadastro{' '}
                      <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--muted-foreground)', textTransform: 'none', letterSpacing: 0 }}>
                        {contactFields.length} campos
                      </span>
                    </span>
                    <svg className="chev" width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M3.5 2L6.5 5L3.5 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </summary>
                  {contactFields.map((f, i) => (
                    <div key={i} className="crm-row">
                      <div>
                        <span className="crm-key">{f.label}</span>
                        <span className="crm-val">{f.value}</span>
                      </div>
                      <CopyBtn text={f.value} />
                    </div>
                  ))}
                </details>
              )}
              <div className="crm-foot">
                <span style={{ fontSize: 12, color: 'var(--muted-foreground)', fontWeight: 500 }}>
                  {totalCrm} campos
                </span>
                <button className="btn-primary">
                  <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-7" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Sincronizar com CRM
                </button>
              </div>
            </div>
          </section>
        )}

      </div>}
    </>
  );
}
