'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserClient } from '@supabase/ssr';

// Lida com TODOS os fluxos do Supabase:
// 1. PKCE      → ?code=xxx
// 2. Token hash → ?token_hash=xxx&type=xxx  (emails de recovery/invite modernos)
// 3. Hash frag  → #access_token=xxx&type=xxx (gerado pelo generateLink admin)
//
// Route handlers server-side não conseguem ler o hash fragment (#) porque ele
// nunca é enviado ao servidor. Por isso essa página é client-side.

function CallbackHandler() {
  const router      = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    (async () => {
      const code       = searchParams.get('code');
      const token_hash = searchParams.get('token_hash');
      const typeParam  = searchParams.get('type');
      const isInvite   = searchParams.get('invite') === '1';

      // Parse hash fragment (implicit flow — usado por generateLink)
      const hash       = window.location.hash.slice(1);
      const hashParams = new URLSearchParams(hash);
      const typeHash   = hashParams.get('type');

      const type = typeParam ?? typeHash;

      if (code) {
        // PKCE flow (OAuth, magic link com PKCE)
        await supabase.auth.exchangeCodeForSession(code);
      } else if (token_hash && typeParam) {
        // Token hash nos query params (emails de recovery/invite recentes)
        await supabase.auth.verifyOtp({
          token_hash,
          type: typeParam as 'invite' | 'recovery' | 'email' | 'magiclink',
        });
      } else if (hash) {
        // Hash fragment — getSession() detecta e processa automaticamente
        // (detectSessionInUrl: true é o padrão do createBrowserClient)
        await supabase.auth.getSession();
      }

      const isOnboarding = type === 'invite' || searchParams.get('onboarding') === '1' || isInvite;

      if (type === 'invite' || (type === 'recovery' && isOnboarding)) {
        router.replace('/auth/onboarding');
      } else if (type === 'recovery') {
        router.replace('/auth/reset-password');
      } else {
        router.replace('/');
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div style={{ minHeight: '100vh', background: '#08080b' }} />;
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#08080b' }} />}>
      <CallbackHandler />
    </Suspense>
  );
}
