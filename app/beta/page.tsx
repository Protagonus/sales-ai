'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

const EASE: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } } };
const up = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } };

const BENEFITS = [
  { n: '01', title: 'Score por call',        desc: 'Cada reunião avaliada com nota real, baseada no seu framework de vendas.' },
  { n: '02', title: 'Próximos passos da IA', desc: 'Após cada call, a IA indica exatamente o que o SDR deve fazer diferente na próxima.' },
  { n: '03', title: 'Visão do gestor',       desc: 'Veja quem melhora, quem precisa de coaching e por quê. Sem ouvir uma call.' },
  { n: '04', title: 'Ranking do time',       desc: 'Crie competição saudável e engaje seu time a evoluir semana a semana.' },
];

/* lighter than muted-foreground for legibility */
const TEXT2 = 'rgba(203,213,225,0.85)'; /* slate-300 ~85% */

function maskPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2)  return digits.length ? `(${digits}` : '';
  if (digits.length <= 6)  return `(${digits.slice(0,2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0,2)}) ${digits.slice(2,6)}-${digits.slice(6)}`;
  return `(${digits.slice(0,2)}) ${digits.slice(2,7)}-${digits.slice(7)}`;
}

function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

function isValidPhone(v: string) {
  return v.replace(/\D/g, '').length >= 10;
}

function Field({ label, type, inputMode, autoComplete, placeholder, value, error, onChange, onBlur }: {
  label: string; type: string; inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string; placeholder: string; value: string; error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
}) {
  const hasError = !!error;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted-foreground)', cursor: 'text' }}>
        {label}
      </label>
      <input
        type={type} inputMode={inputMode} autoComplete={autoComplete}
        placeholder={placeholder} value={value} onChange={onChange}
        className="beta-field"
        style={{
          width: '100%', fontFamily: 'inherit',
          background: 'var(--background)',
          border: `1px solid ${hasError ? 'var(--destructive)' : 'var(--border)'}`,
          borderRadius: 10, padding: '11px 14px',
          fontSize: 14, color: 'var(--foreground)',
          outline: 'none', transition: 'border-color 0.2s, box-shadow 0.2s',
        }}
        onFocus={e => {
          e.target.style.borderColor = hasError ? 'var(--destructive)' : 'var(--primary)';
          e.target.style.boxShadow = hasError ? '0 0 0 3px rgba(239,68,68,0.11)' : '0 0 0 3px rgba(34,197,94,0.11)';
        }}
        onBlur={e => {
          e.target.style.borderColor = hasError ? 'var(--destructive)' : 'var(--border)';
          e.target.style.boxShadow = 'none';
          onBlur?.();
        }}
      />
      {hasError && (
        <span style={{ fontSize: 11, color: 'var(--destructive)', marginTop: 1 }}>{error}</span>
      )}
    </div>
  );
}

export default function BetaPage() {
  const [submitted, setSubmitted] = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [serverError, setServerError] = useState('');
  const [form, setForm]     = useState({ nome: '', email: '', whatsapp: '' });
  const [errors, setErrors] = useState({ email: '', whatsapp: '' });
  const [touched, setTouched] = useState({ email: false, whatsapp: false });

  function validateEmail(val = form.email) {
    setErrors(e => ({ ...e, email: val && !isValidEmail(val) ? 'Digite um e-mail válido.' : '' }));
  }
  function validatePhone(val = form.whatsapp) {
    setErrors(e => ({ ...e, whatsapp: val && !isValidPhone(val) ? 'Digite um telefone com DDD (ex: 11 90000-0000).' : '' }));
  }

  const filled = !!(
    form.nome &&
    form.email    && isValidEmail(form.email) &&
    form.whatsapp && isValidPhone(form.whatsapp)
  );

  async function handleSubmit() {
    if (!filled) return;
    setLoading(true);
    setServerError('');
    try {
      const res = await fetch('/api/beta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setServerError(data.error || `Erro ${res.status}. Tente novamente.`);
        return;
      }
      setSubmitted(true);
    } catch {
      setServerError('Falha de rede. Verifique sua conexão e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        .beta-field::placeholder { color: var(--muted-foreground); opacity: 0.5; }
        @media (max-width: 768px) {
          .beta-root { flex-direction: column !important; height: auto !important; overflow: auto !important; }
          .beta-left { padding: 48px 28px !important; border-right: none !important; border-bottom: 1px solid var(--border) !important; }
          .beta-right { padding: 40px 28px 56px !important; }
        }
      `}</style>

      {/* Top accent */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 1, zIndex: 50,
        background: 'linear-gradient(90deg, transparent, var(--primary) 35%, var(--primary) 65%, transparent)', opacity: 0.4 }} />

      <div className="beta-root" style={{
        height: '100svh', overflow: 'hidden',
        background: 'var(--background)',
        display: 'flex', flexDirection: 'row',
      }}>

        {/* ── LEFT ── */}
        <motion.div className="beta-left"
          variants={stagger} initial="hidden" animate="show"
          style={{
            flex: 1, minWidth: 0,
            display: 'flex', flexDirection: 'column', justifyContent: 'center',
            padding: '48px 64px',
            position: 'relative', overflow: 'hidden',
          }}
        >
          {/* Ambient glow */}
          <div style={{ position: 'absolute', top: '-10%', left: '-8%', width: 520, height: 520, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(34,197,94,0.065) 0%, transparent 65%)', pointerEvents: 'none' }} />

          {/* Eyebrow */}
          <motion.div variants={up} style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 28 }}>
            <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)', letterSpacing: '0.04em' }}>
              Grupo fechado · Primeiros usuários
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1 variants={up} style={{
            fontSize: 'clamp(36px, 4vw, 54px)', fontWeight: 700,
            letterSpacing: '-0.03em', lineHeight: 1.1,
            color: 'var(--foreground)', marginBottom: 20,
          }}>
            Seu time fecha mais<br />
            quando sabe como{' '}
            <span style={{ color: 'var(--primary)' }}>melhorar</span>
            <br />a call.
          </motion.h1>

          {/* Description */}
          <motion.p variants={up} style={{
            fontSize: 15, lineHeight: 1.7, color: TEXT2,
            maxWidth: '44ch', marginBottom: 36,
          }}>
            Sales AI analisa cada reunião de vendas e entrega um relatório preciso para cada SDR melhorar. E para você, gestor, enxergar o time inteiro sem precisar ouvir ligação por ligação.
          </motion.p>

          {/* Benefits */}
          <motion.div variants={up}>
            {BENEFITS.map(({ n, title, desc }) => (
              <div key={n} style={{ display: 'flex', gap: 18, padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--primary)', flexShrink: 0, marginTop: 1 }}>{n}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--foreground)', marginBottom: 3 }}>{title}</div>
                  <div style={{ fontSize: 13, color: TEXT2, lineHeight: 1.6 }}>{desc}</div>
                </div>
              </div>
            ))}
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }} />
          </motion.div>
        </motion.div>

        {/* ── RIGHT ── */}
        <div className="beta-right" style={{
          width: 'clamp(320px, 34vw, 460px)', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '48px 40px',
          background: 'var(--background)',
        }}>
          {!submitted ? (
            <motion.div
              variants={stagger} initial="hidden" animate="show"
              style={{
                width: '100%',
                background: 'var(--card)',
                border: '1px solid var(--border)',
                borderRadius: 20,
                padding: '36px 32px',
                display: 'flex', flexDirection: 'column', gap: 28,
                boxShadow: '0 8px 40px rgba(0,0,0,0.35), 0 1px 0 rgba(255,255,255,0.04) inset',
              }}
            >
              {/* Header */}
              <motion.div variants={up} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1.2, color: 'var(--foreground)', margin: 0 }}>
                  Quero ser um<br />dos primeiros
                </h2>
                <p style={{ fontSize: 13, color: TEXT2, lineHeight: 1.6, margin: 0 }}>
                  Preencha abaixo e entraremos em contato em até&nbsp;12&nbsp;horas.
                </p>
              </motion.div>

              {/* Fields */}
              <motion.div variants={up} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field
                  label="Nome" type="text" inputMode="text" autoComplete="name"
                  placeholder="Seu nome completo" value={form.nome}
                  onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                />
                <Field
                  label="E-mail" type="email" inputMode="email" autoComplete="email"
                  placeholder="nome@empresa.com" value={form.email} error={errors.email}
                  onChange={e => {
                    const v = e.target.value;
                    setForm(f => ({ ...f, email: v }));
                    if (touched.email) validateEmail(v);
                  }}
                  onBlur={() => { setTouched(t => ({ ...t, email: true })); validateEmail(); }}
                />
                <Field
                  label="Telefone" type="tel" inputMode="tel" autoComplete="tel"
                  placeholder="(11) 90000-0000" value={form.whatsapp} error={errors.whatsapp}
                  onChange={e => {
                    const v = maskPhone(e.target.value);
                    setForm(f => ({ ...f, whatsapp: v }));
                    if (touched.whatsapp) validatePhone(v);
                  }}
                  onBlur={() => { setTouched(t => ({ ...t, whatsapp: true })); validatePhone(); }}
                />
              </motion.div>

              {/* CTA */}
              <motion.div variants={up} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {serverError && (
                  <p style={{ fontSize: 12, color: 'var(--destructive)', textAlign: 'center', margin: 0 }}>{serverError}</p>
                )}
                <button
                  onClick={handleSubmit}
                  disabled={loading || !filled}
                  style={{
                    width: '100%', fontFamily: 'inherit',
                    background: filled ? 'var(--primary)' : 'var(--muted)',
                    color: filled ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                    border: 'none', borderRadius: 10,
                    padding: '13px 20px', fontSize: 14, fontWeight: 600,
                    letterSpacing: '-0.01em',
                    cursor: filled && !loading ? 'pointer' : 'not-allowed',
                    transition: 'background 0.25s, color 0.25s',
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? 'Enviando...' : 'Garantir minha vaga'}
                </button>
                <p style={{ fontSize: 11, color: 'var(--muted-foreground)', textAlign: 'center', margin: 0 }}>
                  Sem spam. Só o contato para liberar seu acesso.
                </p>
              </motion.div>
            </motion.div>

          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: EASE }}
              style={{
                width: '100%',
                background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 20,
                padding: '40px 32px',
                display: 'flex', flexDirection: 'column', gap: 20,
                boxShadow: '0 8px 40px rgba(0,0,0,0.35)',
              }}
            >
              <div style={{ width: 48, height: 48, borderRadius: '50%',
                background: 'var(--score-elite-subtle)', border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="ti ti-check" style={{ fontSize: 20, color: 'var(--score-elite)' }} />
              </div>
              <div>
                <h3 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--foreground)', marginBottom: 8 }}>
                  Você está dentro.
                </h3>
                <p style={{ fontSize: 14, color: TEXT2, lineHeight: 1.65 }}>
                  Entraremos em contato via WhatsApp nas próximas horas para liberar seu acesso ao grupo beta.
                </p>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '10px 14px', borderRadius: 10, width: 'fit-content',
                background: 'var(--score-elite-subtle)', border: '1px solid var(--border)',
                fontSize: 12, color: 'var(--score-elite)' }}>
                <i className="ti ti-clock" style={{ fontSize: 13 }} />
                Resposta em menos de 12h
              </div>
            </motion.div>
          )}
        </div>

      </div>
    </>
  );
}
