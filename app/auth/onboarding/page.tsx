'use client';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';
import { motion, AnimatePresence } from 'framer-motion';

const BG    = '#08080b';
const TEXT  = '#f5f5f7';
const GREEN = '#22c55e';
const RED   = '#ef4444';
const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(24px)',
  border: '1px solid rgba(255,255,255,0.09)',
  boxShadow: '0 24px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function pwStrength(p: string): { score: 0|1|2|3; label: string; color: string } {
  if (!p) return { score: 0, label: '', color: 'transparent' };
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) || /[0-9]/.test(p)) s++;
  if (p.length >= 12 && /[^a-zA-Z0-9]/.test(p)) s++;
  if (s === 0) return { score: 0, label: 'Fraca', color: RED };
  if (s === 1) return { score: 1, label: 'Média', color: '#f59e0b' };
  if (s === 2) return { score: 2, label: 'Boa',   color: '#60a5fa' };
  return              { score: 3, label: 'Forte', color: GREEN };
}

function RoleCard({ value, selected, onSelect }: { value: 'sdr'|'closer'; selected: boolean; onSelect: () => void }) {
  const c = { sdr: { title:'SDR', desc:'Prospecção e qualificação', icon:'🎯' }, closer: { title:'Closer', desc:'Negociação e fechamento', icon:'🤝' } }[value];
  return (
    <motion.button type="button" onClick={onSelect} whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }} style={{
      flex:1, padding:'16px 12px', borderRadius:12, cursor:'pointer', textAlign:'left',
      border: selected ? '1.5px solid rgba(34,197,94,0.5)' : '1.5px solid rgba(255,255,255,0.09)',
      background: selected ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.03)',
      fontFamily:"'DM Sans',sans-serif", transition:'all 0.15s',
    }}>
      <div style={{ fontSize:22, marginBottom:6 }}>{c.icon}</div>
      <p style={{ margin:'0 0 2px', fontSize:15, fontWeight:700, color: selected ? GREEN : TEXT }}>{c.title}</p>
      <p style={{ margin:0, fontSize:12, color:'rgba(255,255,255,0.45)', lineHeight:1.4 }}>{c.desc}</p>
    </motion.button>
  );
}

function Field({ label, error, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <div>
      <label style={{ display:'block', fontSize:12, fontWeight:600, color:'rgba(255,255,255,0.48)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:6 }}>{label}</label>
      <input {...rest}
        onFocus={e => { setFocus(true); rest.onFocus?.(e); }}
        onBlur={e  => { setFocus(false); rest.onBlur?.(e); }}
        style={{ width:'100%', boxSizing:'border-box', padding:'13px 16px', borderRadius:10,
          background:'rgba(255,255,255,0.05)', color:TEXT, fontSize:15, outline:'none',
          fontFamily:"'DM Sans',sans-serif", transition:'border-color 0.15s',
          border: error ? '1.5px solid rgba(239,68,68,0.6)' : focus ? '1.5px solid rgba(34,197,94,0.5)' : '1.5px solid rgba(255,255,255,0.1)',
        }}
      />
      {error && <p style={{ margin:'5px 0 0', fontSize:12, color:RED }}>{error}</p>}
    </div>
  );
}

function AmbientBg() {
  return (
    <div style={{ position:'fixed', inset:0, zIndex:0, pointerEvents:'none' }}>
      <div style={{ position:'absolute', top:-200, left:-150, width:700, height:700, background:'radial-gradient(circle, rgba(34,197,94,0.08) 0%, transparent 55%)', filter:'blur(80px)' }} />
      <div style={{ position:'absolute', bottom:-150, right:-100, width:500, height:500, background:'radial-gradient(circle, rgba(34,197,94,0.05) 0%, transparent 55%)', filter:'blur(80px)' }} />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

function OnboardingForm() {
  const sp        = useSearchParams();
  const tokenHash = sp.get('token_hash') ?? '';
  const tokenType = sp.get('type')       ?? 'invite';

  const supabase = useMemo(() => createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  ), []);

  // Auth state — verifyOtp acontece no mount, na mesma página do form
  type AuthState = 'verifying' | 'ready' | 'used' | 'expired' | 'invalid';
  const [authState, setAuthState] = useState<AuthState>('verifying');
  const [userEmail, setUserEmail] = useState('');

  // Form
  const [step, setStep]         = useState<1|2>(1);
  const [dir,  setDir]          = useState(1);
  const [name, setName]         = useState('');
  const [role, setRole]         = useState<'sdr'|'closer'|null>(null);
  const [nameErr, setNameErr]   = useState('');
  const [roleErr, setRoleErr]   = useState('');
  const [pass, setPass]         = useState('');
  const [conf, setConf]         = useState('');
  const [passErr, setPassErr]   = useState('');
  const [confErr, setConfErr]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [globalErr, setGErr]    = useState('');
  const [done, setDone]         = useState(false);

  const pw = pwStrength(pass);

  useEffect(() => {
    if (!tokenHash) { setAuthState('invalid'); return; }

    supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: tokenType as 'invite' | 'recovery' | 'email' | 'magiclink',
    }).then(({ data, error }) => {
      if (error) {
        // Distingue token usado vs expirado pelo código do erro
        const msg = error.message?.toLowerCase() ?? '';
        if (msg.includes('expired') || msg.includes('invalid') || msg.includes('already')) {
          setAuthState('used');
        } else {
          setAuthState('expired');
        }
        return;
      }
      setUserEmail(data.user?.email ?? '');
      setAuthState('ready');
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goStep2 = () => {
    let ok = true;
    if (!name.trim()) { setNameErr('Digite seu nome.');    ok = false; } else setNameErr('');
    if (!role)        { setRoleErr('Selecione seu papel.'); ok = false; } else setRoleErr('');
    if (!ok) return;
    setDir(1); setStep(2);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let ok = true;
    if (pass.length < 6) { setPassErr('Mínimo 6 caracteres.'); ok = false; } else setPassErr('');
    if (pass !== conf)   { setConfErr('Senhas não coincidem.');  ok = false; } else setConfErr('');
    if (!ok) return;

    setLoading(true); setGErr('');

    // Sessão já estabelecida pelo verifyOtp no mount — usa updateUser diretamente
    const { error: upErr } = await supabase.auth.updateUser({
      password: pass,
      data: { name: name.trim(), full_name: name.trim() },
    });
    if (upErr) { setGErr(upErr.message); setLoading(false); return; }

    // Insere workspace_members no servidor (lê sessão dos cookies)
    const res  = await fetch('/api/auth/complete-onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), role }),
    });
    const data = await res.json() as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setGErr(data.error ?? 'Erro ao salvar. Tente novamente.');
      setLoading(false); return;
    }

    setDone(true);
  };

  const slide = {
    enter:  (d: number) => ({ opacity:0, x: d * 40 }),
    center: { opacity:1, x: 0 },
    exit:   (d: number) => ({ opacity:0, x: d * -40 }),
  };

  // ── Estados especiais ─────────────────────────────────────────────────────

  if (authState === 'verifying') return (
    <div style={{ minHeight:'100vh', background:BG, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <AmbientBg />
      <motion.p animate={{ opacity:[0.3,1,0.3] }} transition={{ duration:1.4, repeat:Infinity }}
        style={{ color:'rgba(255,255,255,0.45)', fontSize:14, fontFamily:"'DM Sans',sans-serif", position:'relative', zIndex:1 }}>
        Verificando convite…
      </motion.p>
    </div>
  );

  if (authState === 'used' || authState === 'expired' || authState === 'invalid') {
    const isUsed = authState === 'used';
    return (
      <div style={{ minHeight:'100vh', background:BG, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'DM Sans',sans-serif", padding:24, position:'relative', overflow:'hidden' }}>
        <AmbientBg />
        <motion.div initial={{ scale:0.88, opacity:0 }} animate={{ scale:1, opacity:1 }}
          style={{ ...GLASS, borderRadius:20, padding:'40px 32px', maxWidth:420, width:'100%', textAlign:'center', position:'relative', zIndex:1 }}>
          <div style={{ fontSize:36, marginBottom:16 }}>{isUsed ? '🔒' : '⏱️'}</div>
          <p style={{ margin:'0 0 10px', fontSize:20, fontWeight:700, color:TEXT }}>
            {isUsed ? 'Link já utilizado' : 'Link inválido ou expirado'}
          </p>
          <p style={{ margin:'0 0 28px', fontSize:14, color:'rgba(255,255,255,0.5)', lineHeight:1.6 }}>
            {isUsed
              ? 'Este convite já foi usado para criar uma conta. Se já se cadastrou, faça login normalmente.'
              : 'Este link de convite expirou ou não é válido. Peça um novo convite ao seu gestor.'}
          </p>
          {isUsed && (
            <motion.a href="/login" whileHover={{ scale:1.01 }} whileTap={{ scale:0.99 }}
              style={{ display:'block', padding:'13px', borderRadius:10, background:GREEN, color:'#fff', fontSize:15, fontWeight:600, textDecoration:'none', boxShadow:'0 0 24px rgba(34,197,94,0.3)' }}>
              Fazer login →
            </motion.a>
          )}
        </motion.div>
      </div>
    );
  }

  if (done) return (
    <div style={{ minHeight:'100vh', background:BG, display:'flex', alignItems:'center', justifyContent:'center', position:'relative', overflow:'hidden' }}>
      <AmbientBg />
      <motion.div initial={{ scale:0.88, opacity:0 }} animate={{ scale:1, opacity:1 }}
        style={{ ...GLASS, borderRadius:20, padding:'40px 32px', maxWidth:440, width:'100%', textAlign:'center', position:'relative', zIndex:1 }}>
        <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ delay:0.15, type:'spring', stiffness:200, damping:15 }}
          style={{ width:60, height:60, borderRadius:'50%', background:'rgba(34,197,94,0.15)', border:'1.5px solid rgba(34,197,94,0.4)', display:'grid', placeItems:'center', margin:'0 auto 20px', fontSize:26 }}>
          ✓
        </motion.div>
        <p style={{ margin:'0 0 8px', fontSize:22, fontWeight:700, color:TEXT }}>Conta criada!</p>
        <p style={{ margin:'0 0 24px', fontSize:14, color:'rgba(255,255,255,0.5)', lineHeight:1.6 }}>
          {userEmail
            ? <>Entre com <strong style={{ color:'rgba(255,255,255,0.8)' }}>{userEmail}</strong> e a senha que você criou.</>
            : 'Entre com seu email e a senha que você acabou de criar.'}
        </p>
        <motion.a href="/login" whileHover={{ scale:1.01 }} whileTap={{ scale:0.99 }}
          style={{ display:'block', padding:'13px', borderRadius:10, background:GREEN, color:'#fff', fontSize:15, fontWeight:600, textDecoration:'none', boxShadow:'0 0 24px rgba(34,197,94,0.3)' }}>
          Fazer login →
        </motion.a>
      </motion.div>
    </div>
  );

  // ── Form ──────────────────────────────────────────────────────────────────

  return (
    <div style={{ minHeight:'100vh', background:BG, color:TEXT, fontFamily:"'DM Sans',sans-serif", display:'flex', alignItems:'center', justifyContent:'center', padding:'24px 16px', position:'relative', overflow:'hidden' }}>
      <AmbientBg />
      <div style={{ position:'relative', zIndex:1, width:'100%', maxWidth:460 }}>

        <div style={{ display:'flex', alignItems:'center', gap:9, justifyContent:'center', marginBottom:28 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:GREEN, display:'grid', placeItems:'center', fontSize:18, fontWeight:700, color:'#fff', boxShadow:'0 0 20px rgba(34,197,94,0.4)' }}>S</div>
          <span style={{ fontSize:18, fontWeight:600 }}>Sales AI</span>
        </div>

        <div style={{ display:'flex', justifyContent:'center', gap:8, marginBottom:20 }}>
          {[1,2].map(s => (
            <motion.div key={s}
              animate={{ width: s===step ? 24 : 8, background: s===step ? GREEN : s<step ? 'rgba(34,197,94,0.4)' : 'rgba(255,255,255,0.15)' }}
              transition={{ duration:0.3 }}
              style={{ height:8, borderRadius:4 }}
            />
          ))}
        </div>

        <div style={{ ...GLASS, borderRadius:20, padding:'32px 28px', overflow:'hidden' }}>
          <AnimatePresence mode="wait" custom={dir}>
            {step === 1 ? (
              <motion.div key="s1" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration:0.24, ease:[0.25,0.1,0.25,1] }}>
                <p style={{ margin:'0 0 4px', fontSize:21, fontWeight:700 }}>Finalize seu cadastro</p>
                {userEmail && (
                  <p style={{ margin:'0 0 18px', fontSize:13, color:'rgba(255,255,255,0.48)' }}>
                    Conta para <span style={{ color:'rgba(255,255,255,0.7)' }}>{userEmail}</span>
                  </p>
                )}
                <div style={{ height:1, background:'rgba(255,255,255,0.07)', marginBottom:20 }} />
                <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
                  <Field label="Seu nome" type="text" placeholder="Como você se chama?" value={name} autoFocus
                    onChange={e => { setName(e.target.value); setNameErr(''); }} error={nameErr} />
                  <div>
                    <label style={{ display:'block', fontSize:12, fontWeight:600, color:'rgba(255,255,255,0.48)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:8 }}>Seu papel</label>
                    <div style={{ display:'flex', gap:10 }}>
                      <RoleCard value="sdr"    selected={role==='sdr'}    onSelect={() => { setRole('sdr');    setRoleErr(''); }} />
                      <RoleCard value="closer" selected={role==='closer'} onSelect={() => { setRole('closer'); setRoleErr(''); }} />
                    </div>
                    {roleErr && <p style={{ margin:'7px 0 0', fontSize:12, color:RED }}>{roleErr}</p>}
                  </div>
                  <motion.button type="button" onClick={goStep2} whileHover={{ scale:1.01 }} whileTap={{ scale:0.99 }}
                    style={{ padding:'13px', borderRadius:10, border:'none', background:GREEN, color:'#fff', fontSize:15, fontWeight:600, cursor:'pointer', fontFamily:"'DM Sans',sans-serif", boxShadow:'0 0 24px rgba(34,197,94,0.3)' }}>
                    Continuar →
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.form key="s2" custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration:0.24, ease:[0.25,0.1,0.25,1] }} onSubmit={submit}>
                <p style={{ margin:'0 0 4px', fontSize:21, fontWeight:700 }}>Crie uma senha</p>
                <p style={{ margin:'0 0 18px', fontSize:13, color:'rgba(255,255,255,0.48)' }}>Para acessar o Sales AI.</p>
                <div style={{ height:1, background:'rgba(255,255,255,0.07)', marginBottom:20 }} />
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div>
                    <Field label="Senha" type="password" placeholder="Mínimo 6 caracteres" value={pass} autoFocus
                      onChange={e => { setPass(e.target.value); setPassErr(''); }} error={passErr} />
                    {pass.length > 0 && (
                      <div style={{ marginTop:8 }}>
                        <div style={{ display:'flex', gap:4, marginBottom:3 }}>
                          {[0,1,2].map(i => <div key={i} style={{ flex:1, height:3, borderRadius:3, transition:'background 0.2s',
                            background: i < pw.score+1 ? pw.color : 'rgba(255,255,255,0.1)' }} />)}
                        </div>
                        <p style={{ margin:0, fontSize:11, color:pw.color }}>{pw.label}</p>
                      </div>
                    )}
                  </div>
                  <Field label="Confirmar senha" type="password" placeholder="Repita a senha" value={conf}
                    onChange={e => { setConf(e.target.value); setConfErr(''); }} error={confErr} />
                  {globalErr && <p style={{ margin:0, fontSize:13, color:RED, lineHeight:1.5 }}>{globalErr}</p>}
                  <motion.button type="submit" disabled={loading} whileHover={{ scale: loading?1:1.01 }} whileTap={{ scale: loading?1:0.99 }}
                    style={{ padding:'13px', borderRadius:10, border:'none', color:'#fff', fontSize:15, fontWeight:600, cursor: loading?'not-allowed':'pointer', fontFamily:"'DM Sans',sans-serif", transition:'background 0.15s',
                      background: loading ? 'rgba(34,197,94,0.5)' : GREEN,
                      boxShadow: loading ? 'none' : '0 0 24px rgba(34,197,94,0.3)',
                    }}>
                    {loading
                      ? <motion.span animate={{ opacity:[1,0.5,1] }} transition={{ duration:0.9, repeat:Infinity }}>Criando conta…</motion.span>
                      : 'Criar conta'}
                  </motion.button>
                  <button type="button" onClick={() => { setDir(-1); setStep(1); }}
                    style={{ background:'none', border:'none', color:'rgba(255,255,255,0.38)', fontSize:13, cursor:'pointer', fontFamily:"'DM Sans',sans-serif", padding:0 }}>
                    ← Voltar
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <p style={{ textAlign:'center', marginTop:18, fontSize:11, color:'rgba(255,255,255,0.18)' }}>Sales AI · Análise de performance de vendas</p>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div style={{ minHeight:'100vh', background:'#08080b' }} />}>
      <OnboardingForm />
    </Suspense>
  );
}
