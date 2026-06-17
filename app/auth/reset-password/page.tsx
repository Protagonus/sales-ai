'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWelcome = searchParams.get('welcome') === '1';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }

    // Limpa o flag must_change_password via endpoint server-side (app_metadata — não editável pelo cliente)
    await fetch('/api/auth/clear-password-flag', { method: 'POST' });
    setLoading(false);

    setSuccess(true);
    setTimeout(() => router.push('/'), 2000);
  };

  return (
    <div style={{
      minHeight:      '100vh',
      background:     '#F5F5F7',
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
      fontFamily:     'DM Sans, -apple-system, sans-serif',
      padding:        24,
    }}>
      <div style={{
        background:   '#fff',
        border:       '1px solid #E5E5EA',
        borderRadius: 16,
        padding:      '40px 48px',
        width:        '100%',
        maxWidth:     380,
        boxShadow:    '0 2px 12px rgba(0,0,0,0.06)',
      }}>
        <div style={{
          width:        40, height: 40, borderRadius: 10,
          background:   '#22c55e', display: 'grid', placeItems: 'center',
          fontSize:     18, fontWeight: 700, color: '#fff', margin: '0 auto 24px',
        }}>S</div>

        <h1 style={{ fontSize: 18, fontWeight: 600, color: '#1D1D1F', margin: '0 0 6px', textAlign: 'center' }}>
          {isWelcome ? 'Crie sua senha pessoal' : 'Nova senha'}
        </h1>
        <p style={{ fontSize: 13, color: '#6E6E73', margin: '0 0 24px', textAlign: 'center', lineHeight: '1.5' }}>
          {isWelcome
            ? 'Sua conta foi criada com uma senha provisória. Defina uma senha pessoal — só você vai saber.'
            : 'Digite e confirme sua nova senha.'}
        </p>

        {success ? (
          <div style={{ textAlign: 'center', color: '#16a34a', fontSize: 14, fontWeight: 500 }}>
            ✓ {isWelcome ? 'Conta configurada!' : 'Senha alterada!'} Redirecionando...
          </div>
        ) : (
          <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="password"
              placeholder={isWelcome ? 'Escolha uma senha' : 'Nova senha'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                padding: '10px 14px', borderRadius: 8, border: '1.5px solid #E5E5EA',
                fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box',
                color: '#1D1D1F', background: '#fff',
              }}
            />
            <input
              type="password"
              placeholder="Confirmar senha"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              style={{
                padding: '10px 14px', borderRadius: 8, border: '1.5px solid #E5E5EA',
                fontSize: 14, outline: 'none', width: '100%', boxSizing: 'border-box',
                color: '#1D1D1F', background: '#fff',
              }}
            />
            {error && (
              <p style={{ fontSize: 13, color: '#dc2626', margin: 0 }}>{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '10px', borderRadius: 8, border: 'none',
                background: '#22c55e', color: '#fff', fontSize: 14,
                fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1, marginTop: 4,
              }}
            >
              {loading ? 'Salvando...' : isWelcome ? 'Definir senha e entrar' : 'Salvar senha'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F5F5F7' }} />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
