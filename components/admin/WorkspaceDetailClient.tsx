'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import { ConfirmModal } from './ConfirmModal';
import { AdminKPICard } from './AdminKPICard';

const GLASS: React.CSSProperties = {
  background:     'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(20px)',
  border:         '1px solid rgba(255,255,255,0.08)',
  borderRadius:   16,
  overflow:       'hidden',
};
const MUTED  = 'var(--muted-foreground)';
const TEXT   = 'var(--foreground)';
const GREEN  = 'var(--primary)';
const BORDER = 'rgba(255,255,255,0.07)';

const BADGE_COLORS: Record<string, string> = {
  'Elite':           '#4ade80',
  'Bom':             '#22c55e',
  'Em Desenvolvimento': '#fbbf24',
  'Crítico':         '#f87171',
};

type Tab = 'members' | 'metrics' | 'config';

interface Member {
  userId: string; email: string; name: string;
  role: string; joinedAt: string;
  callCount: number; avgScore: number | null; lastCallAt: string | null;
}

interface AnalysisStat {
  date: string;
  count: number;
}

interface BadgeStat { badge: string; count: number; }

interface WorkspaceConfig {
  product?: string | null; market?: string | null;
  framework_type?: string | null; framework_name?: string | null;
  framework_document?: string | null;
  framework_custom?: unknown; icp?: unknown;
}

interface WorkspaceDetailClientProps {
  workspace: { id: string; name: string; slug: string; status: string; created_at: string };
  members:     Member[];
  dailyStats:  AnalysisStat[];
  badgeStats:  BadgeStat[];
  totalAnalyses: number;
  avgScore:    number | null;
  errorCount:  number;
  config:      WorkspaceConfig | null;
}

function relDate(iso: string | null) {
  if (!iso) return '—';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return 'hoje';
  if (d === 1) return 'ontem';
  if (d < 30) return `${d}d atrás`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

const ROLES = ['sdr', 'closer', 'manager'] as const;

export function WorkspaceDetailClient({
  workspace, members, dailyStats, badgeStats,
  totalAnalyses, avgScore, errorCount, config,
}: WorkspaceDetailClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [tab, setTab]   = useState<Tab>('members');
  const [confirm, setConfirm]       = useState<{ userId: string; name: string } | null>(null);
  const [editingMember, setEditingMember] = useState<{ userId: string; name: string; email: string } | null>(null);
  const [editMemberName, setEditMemberName]   = useState('');
  const [editMemberEmail, setEditMemberEmail] = useState('');
  const [editMemberError, setEditMemberError] = useState('');
  const [inviting, setInviting]         = useState(false);
  const [inviteEmail, setInviteEmail]   = useState('');
  const [inviteRole, setInviteRole]     = useState<'sdr' | 'closer' | 'manager'>('sdr');
  const [inviteError, setInviteError]   = useState('');
  const [directCreate, setDirectCreate] = useState(false);
  const [directName, setDirectName]     = useState('');
  const [directEmail, setDirectEmail]   = useState('');
  const [directRole, setDirectRole]     = useState<'sdr' | 'closer' | 'manager'>('sdr');
  const [directError, setDirectError]   = useState('');
  const [directTempPassword, setDirectTempPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [searchMember, setSearchMember] = useState('');

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(searchMember.toLowerCase()) ||
    m.email.toLowerCase().includes(searchMember.toLowerCase())
  );

  async function handleRemoveMember() {
    if (!confirm) return;
    setLoading(true);
    const res = await fetch(`/api/admin/workspaces/${workspace.id}/members`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: confirm.userId }),
    });
    setLoading(false);
    setConfirm(null);
    if (res.ok) startTransition(() => router.refresh());
  }

  async function handleRoleChange(userId: string, role: string) {
    await fetch(`/api/admin/workspaces/${workspace.id}/members/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    startTransition(() => router.refresh());
  }

  function openEditMember(m: Member) {
    setEditingMember({ userId: m.userId, name: m.name, email: m.email });
    setEditMemberName(m.name);
    setEditMemberEmail(m.email);
    setEditMemberError('');
  }

  async function handleEditMember(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    setEditMemberError('');
    setLoading(true);
    const res = await fetch(`/api/admin/users/${editingMember.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editMemberName.trim(), email: editMemberEmail.trim() }),
    });
    setLoading(false);
    if (res.ok) {
      setEditingMember(null);
      startTransition(() => router.refresh());
    } else {
      const d = await res.json();
      setEditMemberError(d.error ?? 'Erro ao salvar.');
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError('');
    setLoading(true);
    const res = await fetch(`/api/admin/workspaces/${workspace.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    setLoading(false);
    if (res.ok) {
      setInviting(false);
      setInviteEmail('');
      startTransition(() => router.refresh());
    } else {
      const d = await res.json();
      setInviteError(d.error ?? 'Erro ao convidar.');
    }
  }

  async function handleDirectCreate(e: React.FormEvent) {
    e.preventDefault();
    setDirectError('');
    setLoading(true);
    const res = await fetch(`/api/admin/workspaces/${workspace.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: directName.trim(), email: directEmail.trim(), role: directRole, mode: 'direct' }),
    });
    setLoading(false);
    if (res.ok) {
      const d = await res.json();
      setDirectTempPassword(d.tempPassword ?? '');
      setDirectName('');
      setDirectEmail('');
      startTransition(() => router.refresh());
    } else {
      const d = await res.json();
      setDirectError(d.error ?? 'Erro ao criar conta.');
    }
  }

  const errorRate = totalAnalyses > 0 ? `${((errorCount / totalAnalyses) * 100).toFixed(1)}%` : '0%';

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, fontSize: 13, color: MUTED }}>
        <a href="/admin/workspaces" style={{ color: MUTED, textDecoration: 'none' }}>Workspaces</a>
        <span>/</span>
        <span style={{ color: TEXT }}>{workspace.name}</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: TEXT, margin: '0 0 4px' }}>{workspace.name}</h1>
          <p style={{ fontSize: 13, color: MUTED, margin: 0, fontFamily: 'monospace' }}>{workspace.slug}</p>
        </div>
        <span style={{
          marginLeft: 4, fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
          background: workspace.status === 'active' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
          color: workspace.status === 'active' ? '#4ade80' : '#f87171',
          border: `1px solid ${workspace.status === 'active' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
        }}>
          {workspace.status === 'active' ? 'Ativo' : 'Suspenso'}
        </span>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: `1px solid ${BORDER}`, paddingBottom: 0 }}>
        {(['members', 'metrics', 'config'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '8px 16px', borderRadius: '8px 8px 0 0', border: 'none',
              background: tab === t ? 'rgba(255,255,255,0.07)' : 'transparent',
              color: tab === t ? TEXT : MUTED,
              fontSize: 13, fontWeight: tab === t ? 600 : 400, cursor: 'pointer',
              borderBottom: tab === t ? '2px solid var(--primary)' : '2px solid transparent',
            }}
          >
            {t === 'members' ? 'Membros' : t === 'metrics' ? 'Métricas' : 'Configuração'}
          </button>
        ))}
      </div>

      {/* ── MEMBROS ── */}
      {tab === 'members' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <input
              value={searchMember}
              onChange={e => setSearchMember(e.target.value)}
              placeholder="Buscar membro..."
              style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: TEXT, fontSize: 13, outline: 'none', width: 260 }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setDirectCreate(true)}
                style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid rgba(34,197,94,0.4)`, background: 'transparent', color: GREEN, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                + Criar conta
              </button>
              <button
                onClick={() => setInviting(true)}
                style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                + Convidar
              </button>
            </div>
          </div>
          <div style={GLASS}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                  {['Nome', 'E-mail', 'Role', 'Entrou', 'Ligações', 'Score médio', ''].map(h => (
                    <th key={h} style={{ padding: '10px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredMembers.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: '36px 18px', textAlign: 'center', color: MUTED, fontSize: 13 }}>Nenhum membro.</td></tr>
                )}
                {filteredMembers.map((m, i) => (
                  <tr key={m.userId} style={{ borderBottom: i < filteredMembers.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                    <td style={{ padding: '12px 18px', fontSize: 13, fontWeight: 500, color: TEXT }}>{m.name || '—'}</td>
                    <td style={{ padding: '12px 18px', fontSize: 12, color: MUTED }}>{m.email}</td>
                    <td style={{ padding: '12px 18px' }}>
                      <select
                        value={m.role}
                        onChange={e => handleRoleChange(m.userId, e.target.value)}
                        style={{ fontSize: 12, padding: '3px 8px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#1c1c1e', color: TEXT, cursor: 'pointer' }}
                      >
                        {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: '12px 18px', fontSize: 12, color: MUTED }}>{relDate(m.joinedAt)}</td>
                    <td style={{ padding: '12px 18px', fontSize: 13, color: MUTED }}>{m.callCount}</td>
                    <td style={{ padding: '12px 18px', fontSize: 13, color: m.avgScore !== null ? TEXT : MUTED, fontWeight: m.avgScore !== null ? 600 : 400 }}>
                      {m.avgScore !== null ? m.avgScore.toFixed(1) : '—'}
                    </td>
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => openEditMember(m)}
                          style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: 'rgba(34,197,94,0.15)', color: '#4ade80', fontSize: 12, cursor: 'pointer' }}
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => setConfirm({ userId: m.userId, name: m.name || m.email })}
                          style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: 'rgba(239,68,68,0.15)', color: '#f87171', fontSize: 12, cursor: 'pointer' }}
                        >
                          Remover
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MÉTRICAS ── */}
      {tab === 'metrics' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
            <AdminKPICard label="Total análises" value={totalAnalyses} accent="neutral" />
            <AdminKPICard label="Score médio" value={avgScore !== null ? avgScore.toFixed(1) : '—'} accent={avgScore !== null && avgScore >= 85 ? 'green' : 'amber'} />
            <AdminKPICard label="Taxa de erro" value={errorRate} accent={errorCount > 0 ? 'red' : 'green'} sub={`${errorCount} com erro`} />
            <AdminKPICard label="Membros" value={members.length} accent="neutral" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20 }}>
            {/* Area chart: análises por dia */}
            <div style={{ ...GLASS, padding: '20px 24px' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: TEXT, margin: '0 0 16px' }}>Análises por dia (últimos 30 dias)</p>
              {dailyStats.length === 0 ? (
                <div style={{ height: 180, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>Sem dados.</div>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={dailyStats} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="aGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6E6E73' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#6E6E73' }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
                      labelStyle={{ color: TEXT }}
                      itemStyle={{ color: '#4ade80' }}
                    />
                    <Area type="monotone" dataKey="count" stroke="#22c55e" strokeWidth={2} fill="url(#aGrad)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Pie: distribuição de badges */}
            <div style={{ ...GLASS, padding: '20px 24px' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: TEXT, margin: '0 0 16px' }}>Distribuição de badges</p>
              {badgeStats.length === 0 ? (
                <div style={{ height: 180, display: 'grid', placeItems: 'center', color: MUTED, fontSize: 13 }}>Sem dados.</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie data={badgeStats} dataKey="count" nameKey="badge" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3}>
                        {badgeStats.map(b => (
                          <Cell key={b.badge} fill={BADGE_COLORS[b.badge] ?? '#6E6E73'} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                    {badgeStats.map(b => (
                      <div key={b.badge} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 2, background: BADGE_COLORS[b.badge] ?? '#6E6E73' }} />
                          <span style={{ fontSize: 12, color: MUTED }}>{b.badge}</span>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, color: TEXT }}>{b.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CONFIG ── */}
      {tab === 'config' && (
        <div style={{ ...GLASS, padding: '24px 28px' }}>
          {!config ? (
            <p style={{ fontSize: 13, color: MUTED }}>Nenhuma configuração salva.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', rowGap: 16, columnGap: 24 }}>
              {([
                ['Produto',    config.product],
                ['Mercado',    config.market],
                ['Framework',  config.framework_type ? `${config.framework_type}${config.framework_name ? ` — ${config.framework_name}` : ''}` : null],
              ] as [string, string | null | undefined][]).map(([label, value]) => (
                <>
                  <span key={`l-${label}`} style={{ fontSize: 12, fontWeight: 600, color: MUTED, paddingTop: 2 }}>{label}</span>
                  <span key={`v-${label}`} style={{ fontSize: 13, color: value ? TEXT : MUTED }}>{value || '—'}</span>
                </>
              ))}
              {Boolean(config.icp) && (
                <>
                  <span style={{ fontSize: 12, fontWeight: 600, color: MUTED, paddingTop: 2 }}>ICP</span>
                  <pre style={{ fontSize: 11, color: TEXT, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '10px 14px', margin: 0, overflowX: 'auto', lineHeight: 1.6 }}>
                    {JSON.stringify(config.icp, null, 2)}
                  </pre>
                </>
              )}
              {config.framework_document && (
                <>
                  <span style={{ fontSize: 12, fontWeight: 600, color: MUTED, paddingTop: 2 }}>Documento</span>
                  <pre style={{ fontSize: 11, color: TEXT, background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '10px 14px', margin: 0, overflowX: 'auto', lineHeight: 1.6, maxHeight: 200 }}>
                    {config.framework_document}
                  </pre>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Remove member modal */}
      {confirm && (
        <ConfirmModal
          title={`Remover "${confirm.name}"?`}
          message="O usuário perderá acesso ao workspace. Os dados de análise são mantidos."
          confirmLabel="Remover"
          confirmDestructive
          loading={loading}
          onConfirm={handleRemoveMember}
          onCancel={() => setConfirm(null)}
        />
      )}

      {/* Invite modal */}
      {inviting && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setInviting(false)}>
          <div style={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '28px 32px', width: '100%', maxWidth: 400, boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: TEXT, margin: '0 0 20px' }}>Convidar membro</h3>
            <form onSubmit={handleInvite} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>E-mail</label>
                <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="email@empresa.com"
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Role</label>
                <select value={inviteRole} onChange={e => setInviteRole(e.target.value as typeof inviteRole)}
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: '#1c1c1e', color: TEXT, fontSize: 13, cursor: 'pointer' }}>
                  <option value="sdr">SDR</option>
                  <option value="closer">Closer</option>
                  <option value="manager">Manager</option>
                </select>
              </div>
              {inviteError && <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{inviteError}</p>}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={() => setInviting(false)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: MUTED, fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={loading} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Enviando...' : 'Enviar convite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal — Editar membro */}
      {editingMember && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setEditingMember(null)}>
          <div style={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '28px 32px', width: '100%', maxWidth: 420, boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: TEXT, margin: '0 0 20px' }}>Editar conta</h3>
            <form onSubmit={handleEditMember} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Nome</label>
                <input value={editMemberName} onChange={e => setEditMemberName(e.target.value)} placeholder="Nome completo"
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>E-mail</label>
                <input type="email" required value={editMemberEmail} onChange={e => setEditMemberEmail(e.target.value)}
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }} />
              </div>
              {editMemberError && <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{editMemberError}</p>}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={() => setEditingMember(null)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: MUTED, fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={loading} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal — Criar conta direta */}
      {(directCreate || directTempPassword) && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => { setDirectCreate(false); setDirectTempPassword(''); }}>
          <div style={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '28px 32px', width: '100%', maxWidth: 420, boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            {directTempPassword ? (
              <>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: '#4ade80', margin: '0 0 12px' }}>✓ Conta criada</h3>
                <p style={{ fontSize: 13, color: MUTED, margin: '0 0 16px', lineHeight: 1.6 }}>
                  Compartilhe a senha provisória abaixo com o usuário. Ela não será mostrada novamente.
                </p>
                <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <code style={{ fontSize: 15, fontWeight: 700, color: TEXT, letterSpacing: 1 }}>{directTempPassword}</code>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(directTempPassword)}
                    style={{ padding: '5px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.15)', background: 'transparent', color: MUTED, fontSize: 12, cursor: 'pointer' }}
                  >Copiar</button>
                </div>
                <button
                  type="button"
                  onClick={() => { setDirectCreate(false); setDirectTempPassword(''); }}
                  style={{ width: '100%', padding: '9px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                >Fechar</button>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: TEXT, margin: '0 0 6px' }}>Criar conta diretamente</h3>
                <p style={{ fontSize: 12, color: MUTED, margin: '0 0 20px', lineHeight: 1.5 }}>
                  Uma senha provisória única é gerada automaticamente. Você vai recebê-la após a criação para repassar ao usuário.
                </p>
                <form onSubmit={handleDirectCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Nome</label>
                    <input value={directName} onChange={e => setDirectName(e.target.value)} required placeholder="João Silva"
                      style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>E-mail</label>
                    <input type="email" required value={directEmail} onChange={e => setDirectEmail(e.target.value)} placeholder="joao@empresa.com"
                      style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Role</label>
                    <select value={directRole} onChange={e => setDirectRole(e.target.value as typeof directRole)}
                      style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: '#1c1c1e', color: TEXT, fontSize: 13, cursor: 'pointer' }}>
                      <option value="sdr">SDR</option>
                      <option value="closer">Closer</option>
                      <option value="manager">Manager</option>
                    </select>
                  </div>
                  {directError && <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{directError}</p>}
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                    <button type="button" onClick={() => setDirectCreate(false)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: MUTED, fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
                    <button type="submit" disabled={loading} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                      {loading ? 'Criando...' : 'Criar conta'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
