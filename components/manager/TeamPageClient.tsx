'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Users, ChevronRight, Search, UserPlus, X, Trash2, Mail } from 'lucide-react';
import { logout } from '@/app/actions/auth';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface TeamMember {
  userId: string;
  role: 'manager' | 'sdr' | 'closer';
  email: string;
  name: string;
  callCount: number;
  avgScore: number | null;
  lastCallAt: string | null;
  joinedAt: string;
}

interface Props {
  workspace: { name: string };
  currentUser: { name: string };
  members: TeamMember[];
}

// ── Tokens — apenas CSS vars do design system ─────────────────────────────────

const BG    = 'var(--background)';
const TEXT  = 'var(--foreground)';
const MUTED = 'var(--muted-foreground)';
const GREEN = 'var(--primary)';
const AMBER = 'var(--score-developing)';
const RED   = 'var(--score-critical)';

const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.08)',
  boxShadow: '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function glassCard(): React.CSSProperties {
  return { ...GLASS, borderRadius: 14 };
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#7c3aed','#2563eb','#0891b2','#059669','#d97706','#dc2626','#be185d','#6d28d9'];
function avatarColor(id: string) {
  const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

function tierStyle(score: number) {
  if (score >= 90) return { label: 'Elite',              color: GREEN, bg: 'rgba(34,197,94,0.12)',  bd: 'rgba(34,197,94,0.22)'  };
  if (score >= 85) return { label: 'Avançado',           color: GREEN, bg: 'rgba(34,197,94,0.08)',  bd: 'rgba(34,197,94,0.18)'  };
  return                   { label: 'Em Desenvolvimento', color: AMBER, bg: 'rgba(251,191,36,0.12)', bd: 'rgba(251,191,36,0.22)' };
}

function roleStyle(role: string) {
  if (role === 'manager') return { label: 'Gestor', color: GREEN  };
  if (role === 'sdr')     return { label: 'SDR',    color: TEXT   };
  return                         { label: 'Closer', color: MUTED  };
}

function relativeDate(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  if (days < 7)  return `${days}d atrás`;
  if (days < 30) return `${Math.floor(days / 7)}sem atrás`;
  return `${Math.floor(days / 30)}m atrás`;
}

// ── Ambient ────────────────────────────────────────────────────────────────────

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: -250, left: -200, width: 800, height: 800, background: 'radial-gradient(circle, rgba(34,197,94,0.07) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: -200, right: -150, width: 700, height: 700, background: 'radial-gradient(circle, rgba(34,197,94,0.04) 0%, transparent 55%)', filter: 'blur(80px)' }} />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

// ── Invite Modal ──────────────────────────────────────────────────────────────

interface InviteModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function InviteModal({ onClose, onSuccess }: InviteModalProps) {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [sent, setSent]       = useState(false);
  const inputRef              = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res  = await fetch('/api/manager/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    const data = await res.json() as { ok?: boolean; error?: string };
    setLoading(false);

    if (!res.ok || !data.ok) {
      setError(data.error ?? 'Erro ao enviar convite.');
      return;
    }

    setSent(true);
    onSuccess();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={sent ? undefined : onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 16 }}
        transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
        onClick={e => e.stopPropagation()}
        style={{
          ...GLASS, borderRadius: 18, padding: '32px 28px 28px',
          width: '100%', maxWidth: 400, position: 'relative',
        }}
      >
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)', padding: 4, display: 'grid', placeItems: 'center', transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.8)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}
        >
          <X size={16} />
        </button>

        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              style={{ textAlign: 'center', padding: '8px 0' }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 14 }}
                style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(34,197,94,0.15)', border: '1.5px solid rgba(34,197,94,0.4)', display: 'grid', placeItems: 'center', margin: '0 auto 16px', fontSize: 22 }}
              >
                ✓
              </motion.div>
              <p style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 700 }}>Convite enviado!</p>
              <p style={{ margin: '0 0 20px', fontSize: 14, color: 'rgba(255,255,255,0.5)', lineHeight: 1.5 }}>
                Um e-mail foi enviado para{' '}
                <strong style={{ color: 'rgba(255,255,255,0.8)' }}>{email}</strong> com o link de cadastro.
              </p>
              <button
                onClick={onClose}
                style={{
                  padding: '11px 24px', borderRadius: 9, border: 'none',
                  background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)',
                  fontSize: 14, fontWeight: 600, cursor: 'pointer',
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                Fechar
              </button>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.25)', display: 'grid', placeItems: 'center' }}>
                  <Mail size={15} color={GREEN} />
                </div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Convidar membro</h2>
              </div>
              <p style={{ margin: '0 0 22px', fontSize: 13, color: 'rgba(255,255,255,0.48)', lineHeight: 1.5 }}>
                Digite o e-mail. O vendedor receberá um link para criar a conta e definir seu perfil.
              </p>

              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 7 }}>
                    E-mail do vendedor
                  </label>
                  <input
                    ref={inputRef}
                    type="email"
                    required
                    autoFocus
                    value={email}
                    onChange={e => { setEmail(e.target.value); setError(''); }}
                    placeholder="nome@empresa.com"
                    style={{
                      width: '100%', boxSizing: 'border-box',
                      background: 'rgba(255,255,255,0.05)',
                      border: error ? '1.5px solid rgba(239,68,68,0.5)' : '1.5px solid rgba(255,255,255,0.1)',
                      borderRadius: 10, padding: '12px 14px',
                      color: 'var(--foreground)', fontSize: 14, outline: 'none',
                      fontFamily: "'DM Sans', sans-serif", transition: 'border-color 0.15s',
                    }}
                    onFocus={e => { if (!error) e.currentTarget.style.borderColor = 'rgba(34,197,94,0.4)'; }}
                    onBlur={e => { if (!error) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                  />
                  {error && <p style={{ margin: '6px 0 0', fontSize: 12, color: RED }}>{error}</p>}
                </div>

                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: loading ? 1 : 1.01 }}
                  whileTap={{ scale: loading ? 1 : 0.99 }}
                  style={{
                    padding: '12px', borderRadius: 10, border: 'none',
                    background: loading ? 'rgba(34,197,94,0.5)' : GREEN,
                    color: '#fff', fontSize: 14, fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: "'DM Sans', sans-serif",
                    boxShadow: loading ? 'none' : '0 0 20px rgba(34,197,94,0.25)',
                    transition: 'background 0.15s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                  }}
                >
                  {loading ? (
                    <motion.span animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>
                      Enviando…
                    </motion.span>
                  ) : (
                    <><Mail size={14} /> Enviar convite por e-mail</>
                  )}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function TeamPageClient({ workspace, currentUser, members }: Props) {
  const router = useRouter();
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'manager' | 'sdr' | 'closer'>('all');
  const [hoveredId, setHoveredId]   = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [removing, setRemoving]     = useState<string | null>(null);
  const [confirmId, setConfirmId]   = useState<string | null>(null);
  const [fading, setFading]         = useState<string | null>(null);

  const removeMember = async (userId: string) => {
    setRemoving(userId);
    const res = await fetch('/api/manager/remove-member', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    setRemoving(null);
    setConfirmId(null);
    if (res.ok) {
      setFading(userId);
      setTimeout(() => { setFading(null); router.refresh(); }, 380);
    } else {
      router.refresh();
    }
  };

  const filtered = members.filter(m => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
                        m.email.toLowerCase().includes(search.toLowerCase());
    const matchRole   = roleFilter === 'all' || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const sdrs    = members.filter(m => m.role === 'sdr');
  const active  = sdrs.filter(m => m.callCount > 0);
  const avgTeam = active.length > 0
    ? (active.reduce((s, m) => s + (m.avgScore ?? 0), 0) / active.length).toFixed(1)
    : '—';

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif", position: 'relative' }}>
      {inviteOpen && (
        <InviteModal
          onClose={() => setInviteOpen(false)}
          onSuccess={() => router.refresh()}
        />
      )}
      <AmbientBg />

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 28px', height: 62,
        background: 'rgba(8,8,11,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        gap: 16,
      }}>
        <button
          onClick={() => router.push('/manager')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.55)', fontSize: 14, padding: 0 }}
        >
          <ArrowLeft size={15} /> Dashboard
        </button>

        <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.1)' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 15, fontWeight: 700, color: '#fff', boxShadow: '0 0 16px rgba(34,197,94,0.45)' }}>S</div>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Sales AI</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)' }}>/</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.5)' }}>{workspace.name}</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)' }}>/</span>
          <span style={{ fontSize: 14, color: TEXT, fontWeight: 500 }}>Equipe</span>
        </div>

        <div style={{ flex: 1 }} />

        <button
          onClick={async () => { await logout(); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.55)', fontSize: 14 }}
        >
          Sair
        </button>
      </nav>

      {/* ── Content ── */}
      <div style={{ position: 'relative', zIndex: 1, padding: '28px 28px 56px', maxWidth: 1200, margin: '0 auto' }}>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          style={{ marginBottom: 24 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <Users size={18} color={GREEN} />
              <h1 style={{ margin: 0, fontSize: 28, fontWeight: 600, letterSpacing: '-0.025em' }}>Equipe</h1>
            </div>
            <button
              onClick={() => setInviteOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(34,197,94,0.3)',
                background: 'rgba(34,197,94,0.1)', color: GREEN,
                fontSize: 14, fontWeight: 600, cursor: 'pointer',
                fontFamily: "'DM Sans', sans-serif", transition: 'all 0.15s',
              }}
            >
              <UserPlus size={13} />
              Convidar membro
            </button>
          </div>
          <p style={{ margin: 0, fontSize: 15, color: 'rgba(255,255,255,0.55)' }}>
            Olá, {currentUser.name} · {members.length} {members.length === 1 ? 'membro' : 'membros'} no workspace
          </p>
        </motion.div>

        {/* ── Summary KPIs ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 20 }}
        >
          {[
            { label: 'Total de membros',  value: members.length, color: TEXT  },
            { label: 'SDRs ativos',        value: active.length,  color: GREEN },
            { label: 'Score médio equipe', value: avgTeam,        color: GREEN },
          ].map((kpi, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.06 + i * 0.08 }}
              style={{ ...glassCard(), padding: '20px 20px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>{kpi.label}</span>
              <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em', color: kpi.color, filter: i > 0 ? 'drop-shadow(0 0 12px rgba(34,197,94,0.4))' : undefined }}>
                {kpi.value}
              </span>
            </motion.div>
          ))}
        </motion.div>

        {/* ── Filtros ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
          style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'center' }}
        >
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
            <Search size={13} color={MUTED} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar por nome ou e-mail…"
              style={{
                width: '100%', boxSizing: 'border-box',
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 9, padding: '7px 12px 7px 32px',
                color: TEXT, fontSize: 12, outline: 'none',
                fontFamily: "'DM Sans', sans-serif",
              }}
            />
          </div>

          {/* Role filter */}
          <div style={{ display: 'flex', gap: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 3, border: '1px solid rgba(255,255,255,0.06)' }}>
            {(['all', 'manager', 'sdr', 'closer'] as const).map(r => (
              <button key={r} onClick={() => setRoleFilter(r)} style={{
                padding: '3px 11px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, transition: 'all 0.15s',
                background: roleFilter === r ? 'rgba(255,255,255,0.12)' : 'transparent',
                color: roleFilter === r ? TEXT : 'rgba(255,255,255,0.5)',
                fontFamily: "'DM Sans', sans-serif",
              }}>
                {r === 'all' ? 'Todos' : r === 'manager' ? 'Gestores' : r === 'sdr' ? 'SDRs' : 'Closers'}
              </button>
            ))}
          </div>

          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>{filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}</span>
        </motion.div>

        {/* ── Member list ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}
          style={{ ...GLASS, borderRadius: 14, overflow: 'hidden' }}
        >
          {filtered.length === 0 ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 15 }}>
              Nenhum membro encontrado
            </div>
          ) : (
            filtered.map((m, i) => {
              const role     = roleStyle(m.role);
              const tier     = m.avgScore !== null ? tierStyle(m.avgScore) : null;
              const isHov    = hoveredId === m.userId;
              const canClick = m.role !== 'manager' && m.callCount > 0;

              const isConfirming = confirmId === m.userId;
              const isFading     = fading === m.userId;

              return (
                <motion.div
                  key={m.userId}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{
                    opacity: isFading ? 0 : 1,
                    x: isFading ? -24 : 0,
                    scaleY: isFading ? 0.92 : 1,
                    backgroundColor: isConfirming
                      ? 'rgba(239,68,68,0.06)'
                      : isHov ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0)',
                  }}
                  transition={{ duration: isFading ? 0.32 : 0.32, ease: 'easeOut', delay: isFading ? 0 : 0.18 + i * 0.04 }}
                  onMouseEnter={() => setHoveredId(m.userId)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => canClick && !isConfirming && router.push(`/manager/sdr/${m.userId}`)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 22px',
                    borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                    borderLeft: isConfirming ? '2px solid rgba(239,68,68,0.35)' : '2px solid transparent',
                    cursor: canClick && !isConfirming ? 'pointer' : 'default',
                    boxShadow: isHov && !isConfirming ? 'inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(255,255,255,0.03)' : 'none',
                    overflow: 'hidden',
                  }}
                >
                  {/* Avatar */}
                  <div style={{
                    width: 40, height: 40, borderRadius: '50%', background: avatarColor(m.userId),
                    display: 'grid', placeItems: 'center', fontSize: 13, fontWeight: 700, color: '#fff',
                    flexShrink: 0, boxShadow: `0 0 14px ${avatarColor(m.userId)}55, inset 0 1px 0 rgba(255,255,255,0.2)`,
                  }}>
                    {initials(m.name)}
                  </div>

                  {/* Name + email */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</p>
                    <p style={{ margin: '2px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.email}</p>
                  </div>

                  {/* Role badge */}
                  <div style={{
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 6, padding: '3px 10px', fontSize: 13, fontWeight: 600, color: role.color,
                    flexShrink: 0,
                  }}>
                    {role.label}
                  </div>

                  {/* Stats */}
                  <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexShrink: 0 }}>

                    <div style={{ textAlign: 'center', minWidth: 48 }}>
                      <p style={{ margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1 }}>{m.callCount}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>calls</p>
                    </div>

                    <div style={{ textAlign: 'center', minWidth: 52 }}>
                      {m.avgScore !== null ? (
                        <>
                          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1, color: tier?.color, filter: `drop-shadow(0 0 6px ${tier?.color}60)` }}>{m.avgScore.toFixed(1)}</p>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>score médio</p>
                        </>
                      ) : (
                        <>
                          <p style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1, color: 'rgba(255,255,255,0.4)' }}>—</p>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.4)' }}>sem análises</p>
                        </>
                      )}
                    </div>

                    <div style={{ textAlign: 'center', minWidth: 64 }}>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 500, lineHeight: 1 }}>
                        {m.lastCallAt ? relativeDate(m.lastCallAt) : '—'}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>última call</p>
                    </div>
                  </div>

                  {/* Tier badge */}
                  {tier && (
                    <div style={{
                      background: tier.bg, border: `1px solid ${tier.bd}`,
                      borderRadius: 6, padding: '3px 10px', fontSize: 13, fontWeight: 600, color: tier.color,
                      flexShrink: 0,
                    }}>
                      {tier.label}
                    </div>
                  )}

                  {/* Sem análises badge */}
                  {m.role !== 'manager' && m.callCount === 0 && (
                    <div style={{
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: 6, padding: '3px 10px', fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.45)',
                      flexShrink: 0,
                    }}>
                      Sem análises
                    </div>
                  )}

                  {/* Chevron */}
                  {canClick && confirmId !== m.userId && (
                    <ChevronRight size={14} color={isHov ? TEXT : MUTED} style={{ flexShrink: 0, transition: 'color 0.15s' }} />
                  )}

                  {/* Remove button (não-gestores) */}
                  {m.role !== 'manager' && (
                    <div
                      onClick={e => e.stopPropagation()}
                      style={{ flexShrink: 0, display: 'flex', alignItems: 'center', minWidth: 32 }}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isConfirming ? (
                          <motion.div
                            key="confirm"
                            initial={{ opacity: 0, x: 10, scale: 0.9 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: 10, scale: 0.9 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                          >
                            <span style={{ fontSize: 13, color: RED, fontWeight: 600, whiteSpace: 'nowrap' }}>Remover?</span>
                            <motion.button
                              whileTap={{ scale: 0.93 }}
                              onClick={() => removeMember(m.userId)}
                              disabled={removing === m.userId}
                              style={{
                                padding: '4px 12px', borderRadius: 6, border: `1px solid ${RED}55`,
                                background: `${RED}18`, color: RED, fontSize: 13, fontWeight: 600,
                                cursor: removing === m.userId ? 'not-allowed' : 'pointer',
                                opacity: removing === m.userId ? 0.5 : 1,
                                fontFamily: "'DM Sans', sans-serif", whiteSpace: 'nowrap',
                              }}
                            >
                              {removing === m.userId ? (
                                <motion.span
                                  animate={{ opacity: [1, 0.4, 1] }}
                                  transition={{ duration: 0.8, repeat: Infinity }}
                                >
                                  …
                                </motion.span>
                              ) : 'Sim'}
                            </motion.button>
                            <motion.button
                              whileTap={{ scale: 0.93 }}
                              onClick={() => setConfirmId(null)}
                              style={{
                                padding: '4px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.1)',
                                background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: 600,
                                cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
                              }}
                            >
                              Não
                            </motion.button>
                          </motion.div>
                        ) : (
                          <motion.button
                            key="trash"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: isHov ? 0.55 : 0 }}
                            exit={{ opacity: 0 }}
                            whileHover={{ opacity: 1, color: '#ef4444', scale: 1.15 }}
                            whileTap={{ scale: 0.88 }}
                            transition={{ duration: 0.15 }}
                            onClick={() => setConfirmId(m.userId)}
                            title="Remover do workspace"
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              color: MUTED, padding: 4, display: 'grid', placeItems: 'center',
                            }}
                          >
                            <Trash2 size={13} />
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </motion.div>
      </div>
    </div>
  );
}
