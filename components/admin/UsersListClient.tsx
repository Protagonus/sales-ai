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

interface User {
  id: string; email: string; name: string;
  workspaceId: string | null; workspaceName: string | null;
  role: string | null; joinedAt: string;
  lastAnalysisAt: string | null; createdAt: string;
}

interface Workspace { id: string; name: string; }

function relDate(iso: string | null) {
  if (!iso) return '—';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return 'hoje';
  if (d === 1) return 'ontem';
  if (d < 30) return `${d}d atrás`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: '2-digit' });
}

const inputStyle: React.CSSProperties = {
  padding: '9px 14px', borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.12)',
  background: 'rgba(255,255,255,0.05)',
  color: TEXT, fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box',
};

const selectStyle: React.CSSProperties = {
  padding: '9px 14px', borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.12)',
  background: '#1c1c1e', color: TEXT, fontSize: 13, cursor: 'pointer',
  width: '100%', boxSizing: 'border-box',
};

export function UsersListClient({ users, workspaces }: { users: User[]; workspaces: Workspace[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [search, setSearch]   = useState('');
  const [confirm, setConfirm] = useState<{ type: 'reset' | 'delete'; user: User } | null>(null);
  const [editing, setEditing] = useState<User | null>(null);
  const [editName, setEditName]         = useState('');
  const [editEmail, setEditEmail]       = useState('');
  const [editWorkspaceId, setEditWorkspaceId] = useState<string>('');
  const [editRole, setEditRole]         = useState<string>('sdr');
  const [editError, setEditError]       = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast]     = useState('');

  const filtered = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.workspaceName ?? '').toLowerCase().includes(search.toLowerCase())
  );

  function openEdit(u: User) {
    setEditing(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditWorkspaceId(u.workspaceId ?? '');
    setEditRole(u.role ?? 'sdr');
    setEditError('');
  }

  async function handleResetPassword() {
    if (!confirm) return;
    setLoading(true);
    const res = await fetch(`/api/admin/users/${confirm.user.id}/reset-password`, { method: 'POST' });
    setLoading(false);
    setConfirm(null);
    if (res.ok) {
      setToast(`Senha de ${confirm.user.name || confirm.user.email} marcada para redefinição.`);
      setTimeout(() => setToast(''), 4000);
      startTransition(() => router.refresh());
    }
  }

  async function handleDeleteUser() {
    if (!confirm || confirm.type !== 'delete') return;
    setLoading(true);
    const res = await fetch(`/api/admin/users/${confirm.user.id}`, { method: 'DELETE' });
    setLoading(false);
    setConfirm(null);
    if (res.ok) {
      setToast(`Conta de ${confirm.user.name || confirm.user.email} apagada.`);
      setTimeout(() => setToast(''), 4000);
      startTransition(() => router.refresh());
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setEditError('');
    setLoading(true);
    const res = await fetch(`/api/admin/users/${editing.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:        editName.trim(),
        email:       editEmail.trim(),
        workspaceId: editWorkspaceId || null,
        role:        editWorkspaceId ? editRole : null,
      }),
    });
    setLoading(false);
    if (res.ok) {
      setEditing(null);
      setToast('Usuário atualizado com sucesso.');
      setTimeout(() => setToast(''), 4000);
      startTransition(() => router.refresh());
    } else {
      const d = await res.json();
      setEditError(d.error ?? 'Erro ao salvar.');
    }
  }

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1100 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: TEXT, margin: '0 0 4px' }}>Usuários</h1>
        <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>{users.length} usuário{users.length !== 1 ? 's' : ''} na plataforma</p>
      </div>

      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Buscar por nome, e-mail ou workspace..."
        style={{
          width: '100%', maxWidth: 400, padding: '9px 14px', borderRadius: 10,
          border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)',
          color: TEXT, fontSize: 13, outline: 'none', marginBottom: 20, boxSizing: 'border-box',
        }}
      />

      <div style={GLASS}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
              {['Nome', 'E-mail', 'Workspace', 'Role', 'Último acesso', 'Cadastro', 'Ações'].map(h => (
                <th key={h} style={{ padding: '10px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: MUTED, fontSize: 13 }}>Nenhum usuário encontrado.</td></tr>
            )}
            {filtered.map((u, i) => (
              <tr key={u.id} style={{ borderBottom: i < filtered.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                <td style={{ padding: '12px 18px', fontSize: 13, fontWeight: 500, color: TEXT }}>
                  {u.name || <span style={{ color: MUTED, fontStyle: 'italic' }}>sem nome</span>}
                </td>
                <td style={{ padding: '12px 18px', fontSize: 12, color: MUTED }}>{u.email}</td>
                <td style={{ padding: '12px 18px', fontSize: 12 }}>
                  {u.workspaceName
                    ? <a href={`/admin/workspaces/${u.workspaceId}`} style={{ color: TEXT, textDecoration: 'none', fontWeight: 500 }}>{u.workspaceName}</a>
                    : <span style={{ color: MUTED }}>—</span>
                  }
                </td>
                <td style={{ padding: '12px 18px' }}>
                  {u.role ? (
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 5, background: 'rgba(255,255,255,0.07)', color: TEXT }}>{u.role}</span>
                  ) : <span style={{ color: MUTED, fontSize: 12 }}>—</span>}
                </td>
                <td style={{ padding: '12px 18px', fontSize: 12, color: MUTED }}>{relDate(u.lastAnalysisAt)}</td>
                <td style={{ padding: '12px 18px', fontSize: 12, color: MUTED }}>{relDate(u.createdAt)}</td>
                <td style={{ padding: '12px 18px' }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => openEdit(u)}
                      style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: 'rgba(34,197,94,0.15)', color: GREEN, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => setConfirm({ type: 'reset', user: u })}
                      title="Forçar redefinição de senha no próximo login"
                      style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: MUTED, fontSize: 11, cursor: 'pointer' }}
                    >
                      Redefinir senha
                    </button>
                    <button
                      onClick={() => setConfirm({ type: 'delete', user: u })}
                      title="Apagar conta permanentemente"
                      style={{ padding: '4px 10px', borderRadius: 6, border: 'none', background: 'rgba(239,68,68,0.15)', color: '#f87171', fontSize: 11, cursor: 'pointer' }}
                    >
                      Apagar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirm reset password */}
      {confirm?.type === 'reset' && (
        <ConfirmModal
          title="Forçar redefinição de senha?"
          message={`Na próxima vez que ${confirm.user.name || confirm.user.email} fizer login, será redirecionado para criar uma nova senha.`}
          confirmLabel="Confirmar"
          loading={loading}
          onConfirm={handleResetPassword}
          onCancel={() => setConfirm(null)}
        />
      )}

      {confirm?.type === 'delete' && (
        <ConfirmModal
          title={`Apagar conta de "${confirm.user.name || confirm.user.email}"?`}
          message="Esta ação é permanente e irreversível. O usuário perderá acesso imediatamente e todos os dados de membership serão removidos. As análises registradas são mantidas."
          confirmLabel="Apagar permanentemente"
          confirmDestructive
          loading={loading}
          onConfirm={handleDeleteUser}
          onCancel={() => setConfirm(null)}
        />
      )}

      {/* Edit user modal */}
      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }} onClick={() => setEditing(null)}>
          <div style={{ background: '#1c1c1e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '28px 32px', width: '100%', maxWidth: 440, boxShadow: '0 24px 80px rgba(0,0,0,0.6)' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: TEXT, margin: '0 0 20px' }}>Editar conta</h3>
            <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Nome</label>
                  <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Nome completo" style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>E-mail</label>
                <input type="email" required value={editEmail} onChange={e => setEditEmail(e.target.value)} style={inputStyle} />
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Workspace</label>
                  <select value={editWorkspaceId} onChange={e => setEditWorkspaceId(e.target.value)} style={selectStyle}>
                    <option value="">— sem workspace —</option>
                    {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: MUTED }}>Role</label>
                  <select
                    value={editRole}
                    onChange={e => setEditRole(e.target.value)}
                    disabled={!editWorkspaceId}
                    style={{ ...selectStyle, opacity: editWorkspaceId ? 1 : 0.4 }}
                  >
                    <option value="sdr">SDR</option>
                    <option value="closer">Closer</option>
                    <option value="manager">Manager</option>
                  </select>
                </div>
              </div>

              {editError && <p style={{ fontSize: 12, color: '#f87171', margin: 0 }}>{editError}</p>}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={() => setEditing(null)} style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'transparent', color: MUTED, fontSize: 13, cursor: 'pointer' }}>
                  Cancelar
                </button>
                <button type="submit" disabled={loading} style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          background: '#22c55e', color: '#fff', fontSize: 13, fontWeight: 500,
          padding: '12px 20px', borderRadius: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          zIndex: 9999,
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
