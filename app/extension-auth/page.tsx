'use client';

import { useEffect, useState } from 'react';

export default function ExtensionAuthPage() {
  const [status,   setStatus]   = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== 'SALES_AI_AUTH_RESULT') return;
      clearTimeout(timeout);
      window.removeEventListener('message', onMessage);
      if (event.data.success) {
        setStatus('success');
      } else {
        setErrorMsg('Faça login no Sales AI e tente novamente.');
        setStatus('error');
      }
    };

    window.addEventListener('message', onMessage);

    const timeout = setTimeout(() => {
      window.removeEventListener('message', onMessage);
      setErrorMsg('Extensão não respondeu. Recarregue a extensão em chrome://extensions e tente novamente.');
      setStatus('error');
    }, 8000);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  return (
    <div style={{
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      height:         '100vh',
      gap:            16,
      fontFamily:     'DM Sans, -apple-system, sans-serif',
      background:     '#F5F5F7',
    }}>
      <div style={{
        background:   '#fff',
        border:       '1px solid #E5E5EA',
        borderRadius: 16,
        padding:      '40px 48px',
        textAlign:    'center',
        maxWidth:     360,
      }}>
        <div style={{
          width:        48,
          height:       48,
          borderRadius: 14,
          background:   '#22c55e',
          display:      'grid',
          placeItems:   'center',
          margin:       '0 auto 20px',
          fontSize:     22,
          fontWeight:   700,
          color:        '#fff',
        }}>S</div>

        {status === 'loading' && (
          <>
            <div style={{
              width:          24,
              height:         24,
              border:         '3px solid #E5E5EA',
              borderTopColor: '#22c55e',
              borderRadius:   '50%',
              animation:      'spin 0.8s linear infinite',
              margin:         '0 auto 16px',
            }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <p style={{ fontSize: 15, color: '#6E6E73', margin: 0 }}>Conectando extensão...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <p style={{ fontSize: 20, fontWeight: 600, color: '#1D1D1F', margin: '0 0 8px' }}>
              ✓ Extensão conectada!
            </p>
            <p style={{ fontSize: 13, color: '#6E6E73', margin: 0 }}>
              Pode fechar esta aba e começar a gravar suas calls.
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <p style={{ fontSize: 18, fontWeight: 600, color: '#dc2626', margin: '0 0 8px' }}>
              Falha ao conectar
            </p>
            <p style={{ fontSize: 13, color: '#6E6E73', margin: '0 0 16px' }}>
              {errorMsg}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding:      '8px 20px',
                  borderRadius: 8,
                  border:       '1.5px solid #22c55e',
                  background:   'transparent',
                  color:        '#22c55e',
                  fontSize:     13,
                  fontWeight:   600,
                  cursor:       'pointer',
                }}
              >
                Tentar novamente
              </button>
              <a
                href="/login"
                style={{
                  display:        'inline-block',
                  padding:        '8px 20px',
                  borderRadius:   8,
                  background:     '#22c55e',
                  color:          '#fff',
                  fontSize:       13,
                  fontWeight:     600,
                  textDecoration: 'none',
                }}
              >
                Fazer login
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
