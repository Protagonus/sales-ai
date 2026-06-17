'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Lock, Check, AlertCircle } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import { logout } from '@/app/actions/auth';

interface Props {
  user:     { id: string; name: string; email: string };
  wsConfig: { workspaceName: string };
  isManager: boolean;
}

const BG    = 'var(--background)';
const TEXT  = 'var(--foreground)';
const MUTED = 'var(--muted-foreground)';
const GREEN = '#22c55e';

const GLASS: React.CSSProperties = {
  background:    'rgba(255,255,255,0.04)',
  backdropFilter:'blur(20px)',
  border:        '1px solid rgba(255,255,255,0.08)',
  boxShadow:     '0 8px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function inputStyle(focused: boolean): React.CSSProperties {
  return {
    width: '100%', boxSizing: 'border-box',
    background: focused ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.04)',
    border: focused ? `1px solid rgba(34,197,94,0.4)` : '1px solid rgba(255,255,255,0.1)',
    borderRadius: 9, padding: '10px 13px',
    color: TEXT, fontSize: 14, outline: 'none',
    fontFamily: "'DM Sans', sans-serif",
    transition: 'all 0.15s',
  };
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 11, fontWeight: 600, color: MUTED, letterSpacing: '0.05em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
      {children}
    </label>
  );
}

function StatusMsg({ type, msg }: { type: 'ok' | 'err'; msg: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
      style={{
        display: 'flex', alignItems: 'center', gap: 7,
        padding: '9px 12px', borderRadius: 8,
        background: type === 'ok' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
        border: `1px solid ${type === 'ok' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)'}`,
        fontSize: 13, color: type === 'ok' ? GREEN : '#f87171',
      }}
    >
      {type === 'ok' ? <Check size={14} /> : <AlertCircle size={14} />}
      {msg}
    </motion.div>
  );
}

const AVATAR_COLORS = ['#7c3aed','#2563eb','#0891b2','#059669','#d97706','#dc2626','#be185d','#6d28d9'];
function avatarColor(id: string) {
  const hash = id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?';
}

export function ProfilePage({ user, wsConfig, isManager }: Props) {
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Name form
  const [name, setName]           = useState(user.name);
  const [nameFocused, setNameFocused] = useState(false);
  const [savingName, setSavingName]   = useState(false);
  const [nameStatus, setNameStatus]   = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Password form
  const [newPwd, setNewPwd]       = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [newFocused, setNewFocused] = useState(false);
  const [confFocused, setConfFocused] = useState(false);
  const [savingPwd, setSavingPwd]   = useState(false);
  const [pwdStatus, setPwdStatus]   = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const saveName = async () => {
    if (!name.trim() || name.trim() === user.name) return;
    setSavingName(true);
    setNameStatus(null);
    const { error } = await supabase.auth.updateUser({ data: { name: name.trim() } });
    setSavingName(false);
    if (error) {
      setNameStatus({ type: 'err', msg: error.message });
    } else {
      setNameStatus({ type: 'ok', msg: 'Nome atualizado com sucesso.' });
      setTimeout(() => router.refresh(), 800);
    }
  };

  const savePassword = async () => {
    setNameStatus(null);
    if (newPwd.length < 6) {
      setPwdStatus({ type: 'err', msg: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdStatus({ type: 'err', msg: 'As senhas não coincidem.' });
      return;
    }
    setSavingPwd(true);
    setPwdStatus(null);
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    setSavingPwd(false);
    if (error) {
      setPwdStatus({ type: 'err', msg: error.message });
    } else {
      setPwdStatus({ type: 'ok', msg: 'Senha alterada com sucesso.' });
      setNewPwd('');
      setConfirmPwd('');
    }
  };

  const color = avatarColor(user.id);

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans', sans-serif" }}>

      {/* Ambient */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -300, left: -200, width: 700, height: 700, background: 'radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      </div>

      {/* Navbar */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', padding: '0 24px', height: 56,
        background: 'rgba(8,8,11,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)', gap: 12,
      }}>
        <button
          onClick={() => router.push(isManager ? '/manager' : '/')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: MUTED, fontSize: 12, padding: 0 }}
        >
          <ArrowLeft size={14} /> Início
        </button>
        <div style={{ width: 1, height: 16, background: 'rgba(255,255,255,0.1)' }} />
        <span style={{ fontSize: 13, fontWeight: 600 }}>Meu perfil</span>
        <span style={{ fontSize: 12, color: MUTED }}>· {wsConfig.workspaceName}</span>
        <div style={{ flex: 1 }} />
        <button
          onClick={async () => { await logout(); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: MUTED, fontSize: 12 }}
        >
          Sair
        </button>
      </nav>

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 480, margin: '0 auto', padding: '40px 24px 72px' }}>

        {/* Avatar hero */}
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, marginBottom: 40 }}
        >
          <div style={{
            width: 72, height: 72, borderRadius: '50%', background: color,
            display: 'grid', placeItems: 'center',
            fontSize: 26, fontWeight: 700, color: '#fff',
            boxShadow: `0 0 28px ${color}60, 0 0 0 4px rgba(255,255,255,0.06)`,
          }}>
            {initials(name || user.email.split('@')[0])}
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }}>{name || user.email.split('@')[0]}</p>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: MUTED }}>{user.email}</p>
          </div>
        </motion.div>

        {/* Name section */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }}
          style={{ ...GLASS, borderRadius: 14, padding: '24px', marginBottom: 14 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.2)', display: 'grid', placeItems: 'center' }}>
              <User size={13} color={GREEN} />
            </div>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Informações pessoais</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <Label>Nome de exibição</Label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                onKeyDown={e => e.key === 'Enter' && saveName()}
                style={inputStyle(nameFocused)}
              />
            </div>
            <div>
              <Label>E-mail</Label>
              <input
                type="email"
                value={user.email}
                disabled
                style={{ ...inputStyle(false), opacity: 0.5, cursor: 'not-allowed' }}
              />
              <p style={{ margin: '5px 0 0', fontSize: 11, color: MUTED }}>O e-mail não pode ser alterado.</p>
            </div>

            {nameStatus && <StatusMsg type={nameStatus.type} msg={nameStatus.msg} />}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={saveName}
              disabled={savingName || !name.trim() || name.trim() === user.name}
              style={{
                padding: '10px', borderRadius: 9, border: 'none',
                background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600,
                cursor: (savingName || !name.trim() || name.trim() === user.name) ? 'not-allowed' : 'pointer',
                opacity: (savingName || !name.trim() || name.trim() === user.name) ? 0.5 : 1,
                fontFamily: "'DM Sans', sans-serif", transition: 'opacity 0.15s',
              }}
            >
              {savingName ? 'Salvando...' : 'Salvar nome'}
            </motion.button>
          </div>
        </motion.div>

        {/* Password section */}
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.14 }}
          style={{ ...GLASS, borderRadius: 14, padding: '24px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.2)', display: 'grid', placeItems: 'center' }}>
              <Lock size={13} color={GREEN} />
            </div>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Alterar senha</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <Label>Nova senha</Label>
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={newPwd}
                onChange={e => setNewPwd(e.target.value)}
                onFocus={() => setNewFocused(true)}
                onBlur={() => setNewFocused(false)}
                style={inputStyle(newFocused)}
              />
            </div>
            <div>
              <Label>Confirmar nova senha</Label>
              <input
                type="password"
                placeholder="Repita a senha"
                value={confirmPwd}
                onChange={e => setConfirmPwd(e.target.value)}
                onFocus={() => setConfFocused(true)}
                onBlur={() => setConfFocused(false)}
                onKeyDown={e => e.key === 'Enter' && savePassword()}
                style={inputStyle(confFocused)}
              />
            </div>

            {pwdStatus && <StatusMsg type={pwdStatus.type} msg={pwdStatus.msg} />}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={savePassword}
              disabled={savingPwd || !newPwd || !confirmPwd}
              style={{
                padding: '10px', borderRadius: 9, border: 'none',
                background: GREEN, color: '#fff', fontSize: 13, fontWeight: 600,
                cursor: (savingPwd || !newPwd || !confirmPwd) ? 'not-allowed' : 'pointer',
                opacity: (savingPwd || !newPwd || !confirmPwd) ? 0.5 : 1,
                fontFamily: "'DM Sans', sans-serif", transition: 'opacity 0.15s',
              }}
            >
              {savingPwd ? 'Salvando...' : 'Alterar senha'}
            </motion.button>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
