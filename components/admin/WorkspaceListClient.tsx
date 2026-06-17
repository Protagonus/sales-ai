'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ConfirmModal } from './ConfirmModal';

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

interface Workspace {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at: string;
  manager_name: string | null;
  manager_email: string | null;
  cpf: string | null;
  memberCount: number;
  analysisCount: number;
  lastActivityAt: string | null;
}

interface WorkspaceListClientProps {
  workspaces: Workspace[];
}

function relDate(iso: string | null) {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'hoje';
  if (d === 1) return 'ontem';
  if (d < 30) return `${d}d atrás`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

function slugify(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

type ConfirmState =
  | { type: 'status'; id: string; name: string; action: 'suspend' | 'activate' }
  | { type: 'approve'; id: string; name: string }
  | { type: 'reject'; id: string; name: string };

export function WorkspaceListClient({ workspaces: initial }: WorkspaceListClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [search, setSearch]   = useState('');
  const [tab, setTab]         = useState<'active' | 'pending'>('pending');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName]   = useState('');
  const [newSlug, setNewSlug]   = useState('');
  const [createError, setCreateError] = useState('');

  const pending  = initial.filter(w => w.status === 'pending');
  const active   = initial.filter(w => w.status !== 'pending');

  const list = (tab === 'pending' ? pending : active).filter(w =>
    w.name.toLowerCase().includes(search.toLowerCase()) ||
    w.slug.toLowerCase().includes(search.toLowerCase()) ||
    (w.manager_email ?? '').toLowerCase().includes(search.toLowerCase())
  );

  async function handleStatusChange() {
    if (!confirm || confirm.type !== 'status') return;
    setLoading(true);
    await fetch(`/api/admin/workspaces/${confirm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: confirm.action === 'suspend' ? 'suspended' : 'active' }),
    });
    setLoading(false);
    setConfirm(null);
    startTransition(() => router.refresh());
  }

  async function handleApprove() {
    if (!confirm || confirm.type !== 'approve') return;
    setLoading(true);
    await fetch(`/api/admin/workspaces/${confirm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'active' }),
    });
    setLoading(false);
    setConfirm(null);
    startTransition(() => router.refresh());
  }

  async function handleReject() {
    if (!confirm || confirm.type !== 'reject') return;
    setLoading(true);
    await fetch(`/api/admin/workspaces/${confirm.id}`, { method: 'DELETE' });
    setLoading(false);
    setConfirm(null);
    startTransition(() => router.refresh());
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError('');
    setLoading(true);
    const res = await fetch('/api/admin/workspaces', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), slug: newSlug.trim() }),
    });
    setLoading(false);
    if (res.ok) {
      setCreating(false);
      setNewName('');
      setNewSlug('');
      startTransition(() => router.refresh());
    } else {
      const d = await res.json();
      setCreateError(d.error ?? 'Erro ao criar workspace.');
    }
  }

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: '7px 16px',
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    border: 'none',
    cursor: 'pointer',
    background: active ? 'rgba(255,255,255,0.1)' : 'transparent',
    color: active ? TEXT : MUTED,
    position: 'relative',
  });

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: TEXT, margin: '0 0 4px' }}>Workspaces</h1>
          <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>
            {initial.length} workspace{initial.length !== 1 ? 's' : ''} no total
            {pending.length > 0 && ` · `}
            {pending.length > 0 && (
              <span style={{ color: '#f59e0b', fontWeight: 600 }}>
                {pending.length} aguardando aprovação
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => setCreating(true)}
          style={{
            padding: '9px 18px', borderRadius: 10, border: 'none',
            background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}
        >
          + Novo workspace
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, background: 'rgba(255,255,255,0.04)', padding: 4, borderRadius: 10, width: 'fit-content' }}>
        <button style={tabStyle(tab === 'pending')} onClick={() => setTab('pending')}>
          Pendentes
          {pending.length > 0 && (
            <span style={{
              marginLeft: 6, fontSize: 10, fontWeight: 700,
              background: '#f59e0b', color: '#000',
              borderRadius: 999, padding: '1px 6px',
            }}>
              {pending.length}
            </span>
          )}
        </button>
        <button style={tabStyle(tab === 'active')} onClick={() => setTab('active')}>
          Ativos / Suspensos
        </button>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder={tab === 'pending' ? 'Buscar por empresa, slug ou e-mail...' : 'Buscar por nome ou slug...'}
        style={{
          width: '100%', maxWidth: 400, padding: '9px 14px', borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)',
          color: TEXT, fontSize: 13, outline: 'none', marginBottom: 20, boxSizing: 'border-box',
        }}
      />

      {/* Tabela de pendentes */}
      {tab === 'pending' && (
        <div style={GLASS}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                {['Empresa', 'Responsável', 'E-mail', 'CPF', 'Solicitado em', ''].map(h => (
                  <th key={h} style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '40px 20px', textAlign: 'center', color: MUTED, fontSize: 13 }}>
                    {pending.length === 0 ? 'Nenhuma solicitação pendente.' : 'Nenhum resultado para a busca.'}
                  </td>
                </tr>
              )}
              {list.map((ws, i) => (
                <tr key={ws.id} style={{ borderBottom: i < list.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ fontSize: 14, fontWeight: 500, color: TEXT }}>{ws.name}</div>
                    <div style={{ fontSize: 11, color: MUTED, fontFamily: 'monospace', marginTop: 2 }}>{ws.slug}</div>
                  </td>
                  <td style={{ padding: '14px 20px', fontSize: 13, color: TEXT }}>{ws.manager_name ?? '—'}</td>
                  <td style={{ padding: '14px 20px', fontSize: 13, color: MUTED }}>{ws.manager_email ?? '—'}</td>
                  <td style={{ padding: '14px 20px', fontSize: 12, color: MUTED, fontFamily: 'monospace' }}>{ws.cpf ?? '—'}</td>
                  <td style={{ padding: '14px 20px', fontSize: 12, color: MUTED }}>{new Date(ws.created_at).toLocaleDateString('pt-BR')}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        onClick={() => setConfirm({ type: 'approve', id: ws.id, name: ws.name })}
                        style={{
                          padding: '5px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none',
                          background: 'rgba(34,197,94,0.15)', color: '#4ade80',
                        }}
                      >
                        Aprovar
                      </button>
                      <button
                        onClick={() => setConfirm({ type: 'reject', id: ws.id, name: ws.name })}
                        style={{
                          padding: '5px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none',
                          background: 'rgba(239,68,68,0.15)', color: '#f87171',
                        }}
                      >
                        Rejeitar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tabela de ativos/suspensos */}
      {tab === 'active' && (
        <div style={GLASS}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
                {['Nome', 'Slug', 'Status', 'Membros', 'Análises', 'Última atividade', 'Criado em', ''].map(h => (
                  <th key={h} style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr><td colSpan={8} style={{ padding: '40px 20px', textAlign: 'center', color: MUTED, fontSize: 13 }}>Nenhum workspace encontrado.</td></tr>
              )}
              {list.map((ws, i) => (
                <tr key={ws.id} style={{ borderBottom: i < list.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                  <td style={{ padding: '14px 20px' }}>
                    <a href={`/admin/workspaces/${ws.id}`} style={{ color: TEXT, fontSize: 14, fontWeight: 500, textDecoration: 'none' }}>
                      {ws.name}
                    </a>
                  </td>
                  <td style={{ padding: '14px 20px', fontSize: 12, color: MUTED, fontFamily: 'monospace' }}>{ws.slug}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                      background: ws.status === 'active' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                      color: ws.status === 'active' ? '#4ade80' : '#f87171',
                      border: `1px solid ${ws.status === 'active' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
                    }}>
                      {ws.status === 'active' ? 'Ativo' : 'Suspenso'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px', fontSize: 13, color: MUTED }}>{ws.memberCount}</td>
                  <td style={{ padding: '14px 20px', fontSize: 13, color: MUTED }}>{ws.analysisCount}</td>
                  <td style={{ padding: '14px 20px', fontSize: 12, color: MUTED }}>{relDate(ws.lastActivityAt)}</td>
                  <td style={{ padding: '14px 20px', fontSize: 12, color: MUTED }}>{new Date(ws.created_at).toLocaleDateString('pt-BR')}</td>
                  <td style={{ padding: '14px 20px' }}>
                    <button
                      onClick={() => setConfirm({ type: 'status', id: ws.id, name: ws.name, action: ws.status === 'active' ? 'suspend' : 'activate' })}
                      style={{
                        padding: '5px 12px', borderRadius: 7, fontSize: 12, fontWeight: 500, cursor: 'pointer', border: 'none',
                        background: ws.status === 'active' ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)',
                        color: ws.status === 'active' ? '#f87171' : '#4ade80',
                      }}
                    >
                      {ws.status === 'active' ? 'Suspender' : 'Reativar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modais de confirmação */}
      {confirm?.type === 'status' && (
        <ConfirmModal
          title={confirm.action === 'suspend' ? `Suspender "${confirm.name}"?` : `Reativar "${confirm.name}"?`}
          message={confirm.action === 'suspend'
            ? 'O workspace ficará marcado como suspenso. Os dados são mantidos e pode ser reativado a qualquer momento.'
            : 'O workspace voltará ao status ativo normalmente.'}
          confirmLabel={confirm.action === 'suspend' ? 'Suspender' : 'Reativar'}
          confirmDestructive={confirm.action === 'suspend'}
          loading={loading}
          onConfirm={handleStatusChange}
          onCancel={() => setConfirm(null)}
        />
      )}

      {confirm?.type === 'approve' && (
        <ConfirmModal
          title={`Aprovar "${confirm.name}"?`}
          message="O manager receberá acesso imediato ao sistema assim que fizer login."
          confirmLabel="Aprovar"
          confirmDestructive={false}
          loading={loading}
          onConfirm={handleApprove}
          onCancel={() => setConfirm(null)}
        />
      )}

      {confirm?.type === 'reject' && (
        <ConfirmModal
          title={`Rejeitar "${confirm.name}"?`}
          message="O workspace e a conta do manager serão removidos permanentemente. Esta ação não pode ser desfeita."
          confirmLabel="Rejeitar"
          confirmDestructive={true}
          loading={loading}
          onConfirm={handleReject}
          onCancel={() => setConfirm(null)}
        />
      )}

      {/* Modal de criação manual */}
      {creating && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setCreating(false)}>
          <div style={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '28px 32px', width: '100%', maxWidth: 420, boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: TEXT, margin: '0 0 20px' }}>Novo workspace</h3>
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Nome da empresa</label>
                <input
                  value={newName}
                  onChange={e => { setNewName(e.target.value); setNewSlug(slugify(e.target.value)); }}
                  required placeholder="ex: Acme Corp"
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Slug (identificador único)</label>
                <input
                  value={newSlug}
                  onChange={e => setNewSlug(e.target.value)}
                  required placeholder="ex: acme-corp"
                  style={{ padding: '9px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 14, outline: 'none', fontFamily: 'monospace' }}
                />
              </div>
              {createError && <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{createError}</p>}
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={() => setCreating(false)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: MUTED, fontSize: 13, cursor: 'pointer' }}>Cancelar</button>
                <button type="submit" disabled={loading} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Criando...' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
