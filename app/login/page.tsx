'use client';

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { login } from '@/app/actions/auth';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const BG    = '#08080b';
const TEXT  = '#f5f5f7';
const GREEN = '#22c55e';
const RED   = '#ef4444';
const GLASS: React.CSSProperties = {
  background:     'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(24px)',
  border:         '1px solid rgba(255,255,255,0.09)',
  boxShadow:      '0 24px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: -200, left: -150, width: 700, height: 700, background: 'radial-gradient(circle, rgba(34,197,94,0.08) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: -150, right: -100, width: 500, height: 500, background: 'radial-gradient(circle, rgba(34,197,94,0.05) 0%, transparent 55%)', filter: 'blur(80px)' }} />
    </div>
  );
}

function Field({ label, error, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <div>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.48)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>
        {label}
      </label>
      <input
        {...rest}
        onFocus={e => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={e  => { setFocus(false); rest.onBlur?.(e); }}
        style={{
          width: '100%', boxSizing: 'border-box', padding: '13px 16px', borderRadius: 10,
          background: 'rgba(255,255,255,0.05)', color: TEXT, fontSize: 15, outline: 'none',
          fontFamily: "'DM Sans',sans-serif", transition: 'border-color 0.15s',
          border: error
            ? '1.5px solid rgba(239,68,68,0.6)'
            : focus
              ? '1.5px solid rgba(34,197,94,0.5)'
              : '1.5px solid rgba(255,255,255,0.1)',
        }}
      />
      {error && <p style={{ margin: '5px 0 0', fontSize: 12, color: RED }}>{error}</p>}
    </div>
  );
}

function LoginForm() {
  const sp   = useSearchParams();
  const next  = sp.get('next')  ?? '/';
  const urlError = sp.get('error') ? decodeURIComponent(sp.get('error')!) : '';

  const [, startTransition] = useTransition();
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    startTransition(() => {
      login(formData).finally(() => setLoading(false));
    });
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', position: 'relative', overflow: 'hidden' }}>
      <AmbientBg />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, justifyContent: 'center', marginBottom: 28 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700, color: '#fff', boxShadow: '0 0 20px rgba(34,197,94,0.4)' }}>S</div>
          <span style={{ fontSize: 18, fontWeight: 600 }}>Sales AI</span>
        </div>

        <div style={{ ...GLASS, borderRadius: 20, padding: '32px 28px' }}>
          <p style={{ margin: '0 0 4px', fontSize: 21, fontWeight: 700 }}>Entrar</p>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: 'rgba(255,255,255,0.48)' }}>
            Acesse sua conta para continuar.
          </p>
          <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', marginBottom: 20 }} />

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <input type="hidden" name="next" value={next} />

            <Field label="E-mail" name="email" type="email" required autoFocus autoComplete="email" placeholder="seu@email.com" />
            <Field label="Senha" name="password" type="password" required autoComplete="current-password" placeholder="••••••••" error={urlError || undefined} />

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.99 }}
              style={{
                marginTop: 4, padding: '13px', borderRadius: 10, border: 'none', color: '#fff',
                fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: "'DM Sans',sans-serif", transition: 'background 0.15s',
                background: loading ? 'rgba(34,197,94,0.5)' : GREEN,
                boxShadow: loading ? 'none' : '0 0 24px rgba(34,197,94,0.3)',
              }}
            >
              {loading
                ? <motion.span animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>Entrando…</motion.span>
                : 'Entrar'}
            </motion.button>

            <p style={{ textAlign: 'center', margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
              Não tem conta?{' '}
              <a href="/register" style={{ color: GREEN, fontWeight: 600, textDecoration: 'none' }}>Solicitar acesso</a>
            </p>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 18, fontSize: 11, color: 'rgba(255,255,255,0.18)' }}>
          Sales AI · Análise de performance de vendas
        </p>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: BG }} />}>
      <LoginForm />
    </Suspense>
  );
}
