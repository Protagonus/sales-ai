'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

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

function pwStrength(p: string): { score: 0|1|2|3; label: string; color: string } {
  if (!p) return { score: 0, label: '', color: 'transparent' };
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) || /[0-9]/.test(p)) s++;
  if (p.length >= 12 && /[^a-zA-Z0-9]/.test(p)) s++;
  if (s === 0) return { score: 0, label: 'Fraca',  color: RED };
  if (s === 1) return { score: 1, label: 'Média',  color: '#f59e0b' };
  if (s === 2) return { score: 2, label: 'Boa',    color: '#60a5fa' };
  return              { score: 3, label: 'Forte',  color: GREEN };
}

function formatCPF(value: string) {
  const d = value.replace(/\D/g, '').slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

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

const slide = {
  enter:  (d: number) => ({ opacity: 0, x: d * 40 }),
  center: { opacity: 1, x: 0 },
  exit:   (d: number) => ({ opacity: 0, x: d * -40 }),
};

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState<1|2>(1);
  const [dir,  setDir]  = useState(1);

  // Step 1
  const [companyName, setCompanyName] = useState('');
  const [name,        setName]        = useState('');
  const [cpf,         setCpf]         = useState('');
  const [companyErr,  setCompanyErr]  = useState('');
  const [nameErr,     setNameErr]     = useState('');
  const [cpfErr,      setCpfErr]      = useState('');

  // Step 2
  const [email,    setEmail]    = useState('');
  const [pass,     setPass]     = useState('');
  const [conf,     setConf]     = useState('');
  const [emailErr, setEmailErr] = useState('');
  const [passErr,  setPassErr]  = useState('');
  const [confErr,  setConfErr]  = useState('');
  const [globalErr, setGErr]   = useState('');
  const [loading,  setLoading]  = useState(false);

  const pw = pwStrength(pass);

  function goStep2() {
    let ok = true;
    if (!companyName.trim()) { setCompanyErr('Digite o nome da empresa.'); ok = false; } else setCompanyErr('');
    if (!name.trim())        { setNameErr('Digite seu nome.');             ok = false; } else setNameErr('');
    if (cpf.replace(/\D/g, '').length < 11) { setCpfErr('CPF inválido.'); ok = false; } else setCpfErr('');
    if (!ok) return;
    setDir(1); setStep(2);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    let ok = true;
    if (!email.includes('@'))  { setEmailErr('E-mail inválido.'); ok = false; } else setEmailErr('');
    if (pass.length < 8)       { setPassErr('Mínimo 8 caracteres.'); ok = false; } else setPassErr('');
    if (pass !== conf)         { setConfErr('Senhas não coincidem.'); ok = false; } else setConfErr('');
    if (!ok) return;

    setLoading(true); setGErr('');

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company_name: companyName.trim(), name: name.trim(), email: email.trim(), cpf: cpf.trim(), password: pass }),
    });

    setLoading(false);

    if (res.ok) { router.push('/auth/pending'); return; }

    const data = await res.json();
    setGErr(data.error ?? 'Ocorreu um erro. Tente novamente.');
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', position: 'relative', overflow: 'hidden' }}>
      <AmbientBg />
      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 460 }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, justifyContent: 'center', marginBottom: 28 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700, color: '#fff', boxShadow: '0 0 20px rgba(34,197,94,0.4)' }}>S</div>
          <span style={{ fontSize: 18, fontWeight: 600 }}>Sales AI</span>
        </div>

        {/* Step indicators */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
          {[1, 2].map(s => (
            <motion.div
              key={s}
              animate={{ width: s === step ? 24 : 8, background: s === step ? GREEN : s < step ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.15)' }}
              transition={{ duration: 0.3 }}
              style={{ height: 8, borderRadius: 4 }}
            />
          ))}
        </div>

        <div style={{ ...GLASS, borderRadius: 20, padding: '32px 28px', overflow: 'hidden' }}>
          <AnimatePresence mode="wait" custom={dir}>

            {/* Step 1 — Dados da empresa e responsável */}
            {step === 1 && (
              <motion.div key="s1" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }}>
                <p style={{ margin: '0 0 4px', fontSize: 21, fontWeight: 700 }}>Criar conta</p>
                <p style={{ margin: '0 0 18px', fontSize: 13, color: 'rgba(255,255,255,0.48)' }}>
                  Dados da empresa e do responsável.
                </p>
                <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', marginBottom: 20 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <Field label="Nome da empresa" type="text" placeholder="ex: Acme Vendas" value={companyName} autoFocus
                    onChange={e => { setCompanyName(e.target.value); setCompanyErr(''); }} error={companyErr} />
                  <Field label="Seu nome completo" type="text" placeholder="João Silva" value={name}
                    onChange={e => { setName(e.target.value); setNameErr(''); }} error={nameErr} />
                  <Field label="CPF" type="text" placeholder="000.000.000-00" value={cpf} inputMode="numeric"
                    onChange={e => { setCpf(formatCPF(e.target.value)); setCpfErr(''); }} error={cpfErr} />
                  <motion.button type="button" onClick={goStep2} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    style={{ padding: '13px', borderRadius: 10, border: 'none', background: GREEN, color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", boxShadow: '0 0 24px rgba(34,197,94,0.3)' }}>
                    Continuar →
                  </motion.button>
                  <p style={{ textAlign: 'center', margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.35)' }}>
                    Já tem conta?{' '}
                    <a href="/login" style={{ color: GREEN, fontWeight: 600, textDecoration: 'none' }}>Entrar</a>
                  </p>
                </div>
              </motion.div>
            )}

            {/* Step 2 — Email e senha */}
            {step === 2 && (
              <motion.form key="s2" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.24, ease: [0.25, 0.1, 0.25, 1] }} onSubmit={submit}>
                <p style={{ margin: '0 0 4px', fontSize: 21, fontWeight: 700 }}>Acesso</p>
                <p style={{ margin: '0 0 18px', fontSize: 13, color: 'rgba(255,255,255,0.48)' }}>
                  E-mail e senha para entrar no Sales AI.
                </p>
                <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', marginBottom: 20 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <Field label="E-mail" type="email" placeholder="joao@empresa.com.br" value={email} autoFocus autoComplete="email"
                    onChange={e => { setEmail(e.target.value); setEmailErr(''); }} error={emailErr} />
                  <div>
                    <Field label="Senha" type="password" placeholder="Mínimo 8 caracteres" value={pass} autoComplete="new-password"
                      onChange={e => { setPass(e.target.value); setPassErr(''); }} error={passErr} />
                    {pass.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ display: 'flex', gap: 4, marginBottom: 3 }}>
                          {[0, 1, 2].map(i => (
                            <div key={i} style={{ flex: 1, height: 3, borderRadius: 3, transition: 'background 0.2s', background: i < pw.score + 1 ? pw.color : 'rgba(255,255,255,0.1)' }} />
                          ))}
                        </div>
                        <p style={{ margin: 0, fontSize: 11, color: pw.color }}>{pw.label}</p>
                      </div>
                    )}
                  </div>
                  <Field label="Confirmar senha" type="password" placeholder="Repita a senha" value={conf} autoComplete="new-password"
                    onChange={e => { setConf(e.target.value); setConfErr(''); }} error={confErr} />
                  {globalErr && <p style={{ margin: 0, fontSize: 13, color: RED, lineHeight: 1.5 }}>{globalErr}</p>}
                  <motion.button type="submit" disabled={loading} whileHover={{ scale: loading ? 1 : 1.01 }} whileTap={{ scale: loading ? 1 : 0.99 }}
                    style={{
                      padding: '13px', borderRadius: 10, border: 'none', color: '#fff', fontSize: 15, fontWeight: 600,
                      cursor: loading ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans',sans-serif", transition: 'background 0.15s',
                      background: loading ? 'rgba(34,197,94,0.5)' : GREEN,
                      boxShadow: loading ? 'none' : '0 0 24px rgba(34,197,94,0.3)',
                    }}>
                    {loading
                      ? <motion.span animate={{ opacity: [1, 0.5, 1] }} transition={{ duration: 0.9, repeat: Infinity }}>Enviando…</motion.span>
                      : 'Solicitar acesso'}
                  </motion.button>
                  <button type="button" onClick={() => { setDir(-1); setStep(1); }}
                    style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.38)', fontSize: 13, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", padding: 0 }}>
                    ← Voltar
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <p style={{ textAlign: 'center', marginTop: 18, fontSize: 11, color: 'rgba(255,255,255,0.18)' }}>
          Sales AI · Análise de performance de vendas
        </p>
      </div>
    </div>
  );
}
