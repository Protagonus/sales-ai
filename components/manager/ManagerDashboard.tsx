'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip as RechartsTip,
} from 'recharts';
import { Settings, LogOut, ChevronRight, AlertTriangle, Users, BookOpen } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface SDRRankingItem {
  id: string;
  name: string;
  avatarColor: string;
  avgScore: number;
  tier: 'Elite' | 'Avançado' | 'Em Desenvolvimento';
  trend: 'up' | 'down' | 'stable';
  lastCallDate: string;
  recentScores: number[];
  callCount: number;
}

export interface TrainingAlert {
  sdrId: string;
  sdrName: string;
  avatarColor: string;
  avgScore: number;
  gaps: { component: string; score: number }[];
}

export interface ManagerDashboardProps {
  user: { name: string };
  workspace: { name: string };
  period: '7d' | '30d' | 'all';
  onPeriodChange: (p: '7d' | '30d' | 'all') => void;
  kpis: {
    teamAvgScore: number;
    teamAvgTrend: 'up' | 'down' | 'stable';
    teamAvgDelta: number;
    callsTotal: number;
    callsDelta: number;
    sdrsAboveThreshold: number;
    sdrsTotal: number;
    topPerformer: { name: string; score: number; trend: 'up' | 'down' | 'stable' };
  };
  tierDistribution: { elite: number; avancado: number; emDesenvolvimento: number };
  ranking: SDRRankingItem[];
  trainingAlerts: TrainingAlert[];
  hasPlaybook?: boolean;
  onSDRClick: (id: string) => void;
  onLogout: () => void;
}

// ── Tokens — apenas CSS vars do design system ─────────────────────────────────

const BG     = 'var(--background)';
const TEXT   = 'var(--foreground)';
const MUTED  = 'var(--muted-foreground)';
const BORDER = 'var(--border)';
const CARD   = 'var(--card)';
const GREEN  = 'var(--primary)';
const AMBER  = 'var(--score-developing)';
const RED    = 'var(--score-critical)';
// Avançado: azul não existe no design system — usa o token de "good" (verde)
const BLUE   = 'var(--score-good)';
// Pódio
const GOLD   = 'var(--score-elite)';
const SILVER = 'var(--muted-foreground)';
const BRONZE = 'var(--score-developing)';

// glass card base
const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border: `1px solid rgba(255,255,255,0.08)`,
  boxShadow: '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function glassCard(extra?: string): React.CSSProperties {
  return {
    ...GLASS,
    boxShadow: `0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)${extra ? `, ${extra}` : ''}`,
    borderRadius: 14,
  };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function tierStyle(tier: string) {
  if (tier === 'Elite')    return { c: GREEN, bg: 'rgba(34,197,94,0.12)',  bd: 'rgba(34,197,94,0.22)'  };
  if (tier === 'Avançado') return { c: BLUE,  bg: 'rgba(34,197,94,0.08)', bd: 'rgba(34,197,94,0.18)'  };
  return                          { c: AMBER, bg: 'rgba(251,191,36,0.12)', bd: 'rgba(251,191,36,0.22)' };
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function trendSpark(trend: 'up' | 'down' | 'stable') {
  const raw = trend === 'up' ? [3,4,4,5,6,7,8] : trend === 'down' ? [8,7,6,6,5,4,3] : [5,6,5,7,5,6,6];
  return raw.map(v => ({ v }));
}

// ── Accent line ───────────────────────────────────────────────────────────────

function AccentLine({ color }: { color: string }) {
  return (
    <div style={{
      height: 1,
      background: `linear-gradient(90deg, transparent 0%, ${color}55 25%, ${color}99 50%, ${color}55 75%, transparent 100%)`,
      marginBottom: 18,
    }} />
  );
}

// ── Count-up ──────────────────────────────────────────────────────────────────

function useCountUp(target: number, decimals = 1, delayMs = 0) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      let frame = 0;
      const id = setInterval(() => {
        frame++;
        const eased = 1 - Math.pow(1 - frame / 44, 3);
        setVal(Math.round(target * eased * 10 ** decimals) / 10 ** decimals);
        if (frame >= 44) { setVal(target); clearInterval(id); }
      }, 18);
    }, delayMs);
    return () => clearTimeout(t);
  }, [target, decimals, delayMs]);
  return val;
}

// ── SparkBar ──────────────────────────────────────────────────────────────────

function SparkBar({ trend }: { trend: 'up' | 'down' | 'stable' }) {
  const data = trendSpark(trend);
  return (
    <ResponsiveContainer width="100%" height={32}>
      <BarChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barSize={7}>
        <Bar dataKey="v" radius={[2, 2, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={i === data.length - 1 ? 'var(--primary)' : 'rgba(34,197,94,0.22)'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── SparkLine ─────────────────────────────────────────────────────────────────

function SparkLine({ scores }: { scores: number[] }) {
  const data    = scores.map((v, i) => ({ v, i }));
  const rising  = scores.length > 1 && scores[scores.length - 1] > scores[0];
  const falling = scores.length > 1 && scores[scores.length - 1] < scores[0];
  const stroke  = rising ? 'var(--primary)' : falling ? 'var(--score-critical)' : 'var(--muted-foreground)';
  return (
    <ResponsiveContainer width={72} height={26}>
      <LineChart data={data} margin={{ top: 2, right: 2, bottom: 2, left: 2 }}>
        <Line type="monotone" dataKey="v" stroke={stroke} strokeWidth={1.5} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ── TrendBadge ────────────────────────────────────────────────────────────────

function TrendBadge({ trend, delta, unit = '' }: { trend: 'up' | 'down' | 'stable'; delta: number; unit?: string }) {
  const color = trend === 'up' ? GREEN : trend === 'down' ? RED : MUTED;
  const icon  = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '→';
  return (
    <span style={{ fontSize: 13, fontWeight: 600, color }}>
      {icon} {delta > 0 ? '+' : ''}{Math.abs(delta) < 2 && unit !== '%' ? delta.toFixed(1) : Math.round(delta)}{unit}
    </span>
  );
}

// ── Ambient background blobs ──────────────────────────────────────────────────

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -250, left: -200, width: 800, height: 800, background: 'radial-gradient(circle, rgba(34,197,94,0.07) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: -200, right: -150, width: 700, height: 700, background: 'radial-gradient(circle, rgba(34,197,94,0.04) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', top: '35%', left: '45%', width: 500, height: 300, background: 'radial-gradient(ellipse, rgba(255,255,255,0.012) 0%, transparent 65%)', filter: 'blur(60px)', transform: 'translate(-50%,-50%)' }} />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function ManagerDashboard({
  user, workspace, period, onPeriodChange,
  kpis, tierDistribution, ranking, trainingAlerts,
  hasPlaybook, onSDRClick, onLogout,
}: ManagerDashboardProps) {
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const total        = tierDistribution.elite + tierDistribution.avancado + tierDistribution.emDesenvolvimento;
  const pctAbove     = kpis.sdrsTotal > 0 ? Math.round((kpis.sdrsAboveThreshold / kpis.sdrsTotal) * 100) : 0;
  const avgCounted   = useCountUp(kpis.teamAvgScore, 1, 0);
  const callsCounted = useCountUp(kpis.callsTotal, 0, 80);

  const pieData = [
    { name: 'Elite',              value: tierDistribution.elite,             color: 'var(--primary)'          },
    { name: 'Avançado',           value: tierDistribution.avancado,          color: 'var(--score-good)'       },
    { name: 'Em Desenvolvimento', value: tierDistribution.emDesenvolvimento, color: 'var(--score-developing)' },
  ].filter(d => d.value > 0);

  const periodLabel = period === '7d' ? 'Últimos 7 dias' : period === '30d' ? 'Últimos 30 dias' : 'Todo o período';

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif", position: 'relative' }}>
      <AmbientBg />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 28px', height: 62,
        background: 'rgba(8,8,11,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: `1px solid rgba(255,255,255,0.06)`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, flex: 1 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 15, fontWeight: 700, color: '#fff', boxShadow: '0 0 16px rgba(34,197,94,0.45)' }}>S</div>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Sales AI</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)', marginLeft: 2 }}>/ Gestão</span>
        </div>
        <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>{workspace.name}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, justifyContent: 'flex-end' }}>
          <div style={{ display: 'flex', gap: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 3, border: '1px solid rgba(255,255,255,0.06)' }}>
            {(['7d', '30d', 'all'] as const).map(p => (
              <button key={p} onClick={() => onPeriodChange(p)} style={{
                padding: '3px 11px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, transition: 'all 0.18s',
                background: period === p ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: period === p ? TEXT : MUTED,
                boxShadow: period === p ? 'inset 0 1px 0 rgba(255,255,255,0.1)' : 'none',
              }}>
                {p === 'all' ? 'Tudo' : p}
              </button>
            ))}
          </div>
          <a href="/manager/team" style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.55)', fontSize: 14, textDecoration: 'none' }}>
            <Users size={15} /> Equipe
          </a>
          <a href="/settings" style={{ color: 'rgba(255,255,255,0.55)', display: 'flex' }}><Settings size={16} /></a>
          <button onClick={onLogout} style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.55)', fontSize: 14 }}>
            <LogOut size={14} /> Sair
          </button>
        </div>
      </nav>

      {/* ── Content ── */}
      <div style={{ position: 'relative', zIndex: 1, padding: '28px 28px 56px', maxWidth: 1440, margin: '0 auto' }}>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' as const }} style={{ marginBottom: 26 }}>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: '-0.025em' }}>Visão da equipe</h1>
          <p style={{ margin: '4px 0 0', fontSize: 15, color: 'rgba(255,255,255,0.55)' }}>Olá, {user.name} · {periodLabel}</p>
        </motion.div>

        {/* ── Playbook warning ── */}
        {!hasPlaybook && (
          <motion.a
            href="/settings"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' as const }}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: 14, marginBottom: 20, padding: '13px 18px',
              background: 'rgba(251,191,36,0.07)',
              border: '1px solid rgba(251,191,36,0.28)',
              borderRadius: 12,
              boxShadow: '0 0 32px rgba(251,191,36,0.07), inset 0 1px 0 rgba(251,191,36,0.1)',
              textDecoration: 'none', cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 9, flexShrink: 0,
                background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.25)',
                display: 'grid', placeItems: 'center',
              }}>
                <BookOpen size={15} color={AMBER} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: AMBER }}>
                  Playbook não configurado
                </p>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.55)' }}>
                  Sem framework e ICP definidos, as análises da equipe ficam sem parâmetros de avaliação. Configure agora.
                </p>
              </div>
            </div>
            <div style={{
              flexShrink: 0, display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 13, fontWeight: 600, color: AMBER,
              background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.22)',
              borderRadius: 8, padding: '6px 12px', whiteSpace: 'nowrap',
            }}>
              Configurar <ChevronRight size={13} />
            </div>
          </motion.a>
        )}

        {/* ── KPI Cards ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 16 }}>

          {/* Score Médio */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0 }}
            style={{ ...glassCard('0 0 60px rgba(34,197,94,0.08)'), padding: '20px 20px 16px', display: 'flex', flexDirection: 'column' }}>
            <AccentLine color={GREEN} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6 }}>Score Médio</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 'auto' }}>
              <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em', filter: 'drop-shadow(0 0 14px rgba(34,197,94,0.4))' }}>{avgCounted.toFixed(1)}</span>
              <TrendBadge trend={kpis.teamAvgTrend} delta={kpis.teamAvgDelta} />
            </div>
            <div style={{ marginTop: 12 }}><SparkBar trend={kpis.teamAvgTrend} /></div>
          </motion.div>

          {/* Calls */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.08 }}
            style={{ ...glassCard('0 0 60px rgba(34,197,94,0.04)'), padding: '20px 20px 16px', display: 'flex', flexDirection: 'column' }}>
            <AccentLine color={MUTED} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 6 }}>Calls Analisadas</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 'auto' }}>
              <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em' }}>{Math.round(callsCounted)}</span>
              <TrendBadge trend={kpis.callsDelta >= 0 ? 'up' : 'down'} delta={kpis.callsDelta} unit="%" />
            </div>
            <div style={{ marginTop: 12 }}><SparkBar trend={kpis.callsDelta >= 0 ? 'up' : 'down'} /></div>
          </motion.div>

          {/* Acima de 85 */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.16 }}
            style={{ ...glassCard('0 0 60px rgba(251,191,36,0.05)'), padding: '20px 20px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <AccentLine color={AMBER} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>Acima de 85</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em' }}>{kpis.sdrsAboveThreshold}</span>
              <span style={{ fontSize: 15, color: 'rgba(255,255,255,0.5)' }}>de {kpis.sdrsTotal}</span>
            </div>
            <div style={{ marginTop: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>da equipe</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: AMBER }}>{pctAbove}%</span>
              </div>
              <div style={{ height: 3, borderRadius: 10, background: 'rgba(255,255,255,0.07)', overflow: 'hidden' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${pctAbove}%` }} transition={{ duration: 1.1, ease: 'easeOut' as const, delay: 0.4 }}
                  style={{ height: '100%', background: `linear-gradient(90deg, ${AMBER}, ${GREEN})`, borderRadius: 10 }} />
              </div>
            </div>
          </motion.div>

          {/* Destaque */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.24 }}
            style={{ ...glassCard('0 0 80px rgba(34,197,94,0.1)'), padding: '20px 20px 16px', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ position: 'absolute', top: -40, right: -40, width: 120, height: 120, background: 'radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 65%)', filter: 'blur(20px)', pointerEvents: 'none' }} />
            <AccentLine color={GREEN} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>Destaque da Semana</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
                background: `radial-gradient(circle at 35% 35%, rgba(255,255,255,0.25), rgba(34,197,94,0.6))`,
                display: 'grid', placeItems: 'center', fontSize: 17, fontWeight: 700, color: '#fff',
                boxShadow: '0 0 20px rgba(34,197,94,0.3), inset 0 1px 0 rgba(255,255,255,0.25)',
              }}>
                {initials(kpis.topPerformer.name)}
              </div>
              <div>
                <p style={{ margin: 0, fontWeight: 600, fontSize: 15, lineHeight: 1.3 }}>{kpis.topPerformer.name}</p>
                <p style={{ margin: '4px 0 0', fontSize: 26, fontWeight: 700, color: GREEN, lineHeight: 1, letterSpacing: '-0.02em', filter: 'drop-shadow(0 0 10px rgba(34,197,94,0.45))' }}>
                  {kpis.topPerformer.score.toFixed(1)}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ── Ranking + Distribution ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 370px', gap: 14, marginBottom: 16 }}>

          {/* Ranking */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.28 }}
            style={{ ...GLASS, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '16px 22px 13px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Ranking da Equipe</h2>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{ranking.length} vendedores</span>
            </div>
            {ranking.length === 0 ? (
              <div style={{ padding: '40px 22px', textAlign: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>Nenhuma análise no período</div>
            ) : (
              ranking.map((sdr, i) => {
                const ts        = tierStyle(sdr.tier);
                const rankColor = i === 0 ? GOLD : i === 1 ? SILVER : i === 2 ? BRONZE : MUTED;
                const isHov     = hoveredRow === sdr.id;
                return (
                  <motion.div
                    key={sdr.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.38, ease: 'easeOut' as const, delay: 0.34 + i * 0.05 }}
                    whileHover={{ x: 3 }}
                    onMouseEnter={() => setHoveredRow(sdr.id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    onClick={() => onSDRClick(sdr.id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 13,
                      padding: '11px 22px', cursor: 'pointer',
                      background: isHov ? 'rgba(255,255,255,0.05)' : 'transparent',
                      borderBottom: i < ranking.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                      transition: 'background 0.15s',
                      boxShadow: isHov ? 'inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(255,255,255,0.03)' : 'none',
                    }}
                  >
                    <span style={{ fontSize: 14, fontWeight: 700, color: rankColor, width: 18, textAlign: 'center', flexShrink: 0 }}>{i + 1}</span>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', background: sdr.avatarColor,
                      display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
                      boxShadow: `0 0 14px ${sdr.avatarColor}55, inset 0 1px 0 rgba(255,255,255,0.2)`,
                    }}>
                      {initials(sdr.name)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sdr.name}</p>
                      <p style={{ margin: '1px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>{sdr.callCount} calls · {sdr.lastCallDate}</p>
                    </div>
                    <div style={{ flexShrink: 0 }}><SparkLine scores={sdr.recentScores} /></div>
                    <span style={{ fontSize: 26, fontWeight: 700, color: ts.c, letterSpacing: '-0.02em', flexShrink: 0, minWidth: 50, textAlign: 'right', filter: `drop-shadow(0 0 8px ${ts.c}60)` }}>
                      {sdr.avgScore.toFixed(1)}
                    </span>
                    <div style={{ flexShrink: 0, background: ts.bg, border: `1px solid ${ts.bd}`, borderRadius: 6, padding: '3px 9px', fontSize: 13, fontWeight: 600, color: ts.c, whiteSpace: 'nowrap' }}>
                      {sdr.tier}
                    </div>
                    <span style={{ fontSize: 15, flexShrink: 0, color: sdr.trend === 'up' ? GREEN : sdr.trend === 'down' ? RED : MUTED }}>
                      {sdr.trend === 'up' ? '↑' : sdr.trend === 'down' ? '↓' : '→'}
                    </span>
                    <ChevronRight size={13} color={isHov ? TEXT : MUTED} style={{ flexShrink: 0, transition: 'color 0.15s' }} />
                  </motion.div>
                );
              })
            )}
          </motion.div>

          {/* Distribution */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.32 }}
            style={{ ...glassCard(), padding: '18px 20px' }}>
            <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 600 }}>Distribuição de Tiers</h2>

            <div style={{ position: 'relative', height: 170 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={52} outerRadius={80} dataKey="value" strokeWidth={0} paddingAngle={4}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} opacity={0.9} />)}
                  </Pie>
                  <RechartsTip
                    contentStyle={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 9, fontSize: 12, color: TEXT, backdropFilter: 'blur(12px)' }}
                    formatter={(v) => [`${v} SDR${Number(v) !== 1 ? 's' : ''}`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center', pointerEvents: 'none' }}>
                <div style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>{total}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>SDRs</div>
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '12px 0 14px' }}>
              {[
                { label: 'Elite',              count: tierDistribution.elite,             color: GREEN },
                { label: 'Avançado',           count: tierDistribution.avancado,          color: BLUE  },
                { label: 'Em Desenvolvimento', count: tierDistribution.emDesenvolvimento, color: AMBER },
              ].map(({ label, count, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0, boxShadow: `0 0 6px ${color}` }} />
                  <span style={{ flex: 1, fontSize: 14, color: 'rgba(255,255,255,0.55)' }}>{label}</span>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{count}</span>
                  <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', minWidth: 30, textAlign: 'right' }}>
                    {total > 0 ? Math.round((count / total) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>

            {/* Tier glass blocks */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[
                { label: 'Elite',              count: tierDistribution.elite,             color: GREEN, rgba: '34,197,94'  },
                { label: 'Avançado',           count: tierDistribution.avancado,          color: BLUE,  rgba: '34,197,94'  },
                { label: 'Em Desenvolvimento', count: tierDistribution.emDesenvolvimento, color: AMBER, rgba: '251,191,36' },
              ].map(({ label, count, color, rgba }) => (
                <div key={label} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 13px', borderRadius: 9,
                  background: `rgba(${rgba},0.07)`,
                  border: `1px solid rgba(${rgba},0.18)`,
                  boxShadow: `inset 0 1px 0 rgba(${rgba},0.1), 0 0 20px rgba(${rgba},0.06)`,
                }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color }}>{label}</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                    <span style={{ fontSize: 22, fontWeight: 700, color, filter: `drop-shadow(0 0 6px ${color}60)` }}>{count}</span>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>{total > 0 ? Math.round((count / total) * 100) : 0}%</span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Training Alerts ── */}
        {trainingAlerts.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.46 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <AlertTriangle size={15} color={AMBER} />
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Atenção necessária</h2>
              <span style={{ background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.25)', borderRadius: 20, padding: '2px 11px', fontSize: 13, fontWeight: 600, color: AMBER, boxShadow: '0 0 12px rgba(251,191,36,0.15)' }}>
                {trainingAlerts.length}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 11 }}>
              {trainingAlerts.map((alert, i) => (
                <motion.div
                  key={alert.sdrId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: 'easeOut' as const, delay: 0.5 + i * 0.04 }}
                  whileHover={{ scale: 1.015, boxShadow: '0 8px 40px rgba(0,0,0,0.5), 0 0 40px rgba(251,191,36,0.1), inset 0 1px 0 rgba(255,255,255,0.08)' }}
                  onClick={() => onSDRClick(alert.sdrId)}
                  style={{
                    background: 'rgba(251,191,36,0.05)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(251,191,36,0.18)',
                    boxShadow: '0 4px 24px rgba(0,0,0,0.4), 0 0 30px rgba(251,191,36,0.06), inset 0 1px 0 rgba(251,191,36,0.1)',
                    borderRadius: 12, padding: '14px 16px', cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <div style={{ width: 33, height: 33, borderRadius: '50%', background: alert.avatarColor, display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0, boxShadow: `0 0 12px ${alert.avatarColor}55` }}>
                      {initials(alert.sdrName)}
                    </div>
                    <div>
                      <p style={{ margin: 0, fontWeight: 600, fontSize: 15 }}>{alert.sdrName}</p>
                      <p style={{ margin: 0, fontSize: 14, color: AMBER, fontWeight: 600 }}>Média {alert.avgScore.toFixed(1)}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {alert.gaps.map(gap => (
                      <span key={gap.component} style={{
                        background: gap.score < 4 ? 'rgba(248,113,113,0.1)' : 'rgba(251,191,36,0.1)',
                        border: `1px solid ${gap.score < 4 ? 'rgba(248,113,113,0.25)' : 'rgba(251,191,36,0.25)'}`,
                        borderRadius: 5, padding: '3px 9px', fontSize: 12, fontWeight: 600,
                        color: gap.score < 4 ? RED : AMBER,
                      }}>
                        {gap.component} {gap.score.toFixed(1)}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
