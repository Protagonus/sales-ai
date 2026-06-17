'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';

function ConfirmHandler() {
  const router      = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [msg, setMsg]       = useState('');

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    (async () => {
      const token_hash = searchParams.get('token_hash');
      const type       = searchParams.get('type') as 'invite' | 'recovery' | 'email' | 'magiclink' | null;
      const welcome    = searchParams.get('welcome') === '1';

      if (!token_hash || !type) {
        setStatus('error');
        setMsg('Link inválido. Solicite um novo convite ao seu gestor.');
        return;
      }

      const { error } = await supabase.auth.verifyOtp({ token_hash, type });

      if (error) {
        setStatus('error');
        setMsg('Link expirado ou já utilizado. Solicite um novo convite ao seu gestor.');
        return;
      }

      const isOnboarding = type === 'invite' || searchParams.get('onboarding') === '1';
      router.replace(isOnboarding ? '/auth/onboarding' : '/auth/reset-password');
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{
      minHeight: '100vh', background: '#F5F5F7',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'DM Sans, -apple-system, sans-serif', padding: 24,
    }}>
      {status === 'loading' ? (
        <p style={{ color: '#6E6E73', fontSize: 14 }}>Verificando seu acesso…</p>
      ) : (
        <div style={{
          background: '#fff', border: '1px solid #E5E5EA', borderRadius: 16,
          padding: '40px 48px', width: '100%', maxWidth: 380,
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)', textAlign: 'center',
        }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10, background: '#ef4444',
            display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700,
            color: '#fff', margin: '0 auto 20px',
          }}>!</div>
          <p style={{ fontSize: 14, color: '#1D1D1F', fontWeight: 500, margin: '0 0 8px' }}>
            Link inválido
          </p>
          <p style={{ fontSize: 13, color: '#6E6E73', margin: 0 }}>{msg}</p>
        </div>
      )}
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: '#F5F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#6E6E73', fontSize: 14, fontFamily: 'DM Sans, sans-serif' }}>Verificando…</p>
      </div>
    }>
      <ConfirmHandler />
    </Suspense>
  );
}
