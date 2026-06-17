'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

const STATUS_MESSAGES: Record<string, string> = {
  transcribing: 'Transcrevendo o áudio...',
  analyzing:    'Analisando a call com IA...',
};

const STATUS_STEPS = ['transcribing', 'analyzing', 'done'];

export function AnalysisWaiting({ id, initialStatus }: { id: string; initialStatus: string }) {
  const router  = useRouter();
  const [status,   setStatus]   = useState(initialStatus);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'done' || status === 'error') return;

    const poll = setInterval(async () => {
      try {
        const res = await fetch(`/api/analyses/${id}/status`);
        if (!res.ok) return;
        const data = await res.json();
        setStatus(data.status);
        if (data.status === 'error') {
          setErrorMsg(data.errorMsg ?? null);
          clearInterval(poll);
        }
        if (data.status === 'done') {
          clearInterval(poll);
          router.refresh();
        }
      } catch { /* silent — tenta de novo no próximo tick */ }
    }, 3000);

    return () => clearInterval(poll);
  }, [id, status, router]);

  const stepIdx = STATUS_STEPS.indexOf(status);

  return (
    <div style={{
      minHeight:      '100vh',
      background:     '#F5F5F7',
      display:        'flex',
      flexDirection:  'column',
      alignItems:     'center',
      justifyContent: 'center',
      fontFamily:     'DM Sans, -apple-system, sans-serif',
      padding:        24,
    }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          background:   '#fff',
          border:       '1px solid #E5E5EA',
          borderRadius: 20,
          padding:      '48px 56px',
          textAlign:    'center',
          maxWidth:     400,
          width:        '100%',
          boxShadow:    '0 2px 12px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{
          width:        52,
          height:       52,
          borderRadius: 14,
          background:   '#f0fdf4',
          border:       '1px solid #bbf7d0',
          display:      'grid',
          placeItems:   'center',
          margin:       '0 auto 24px',
          fontSize:     24,
        }}>
          🎙
        </div>

        {status === 'error' ? (
          <>
            <p style={{ fontSize: 18, fontWeight: 600, color: '#dc2626', margin: '0 0 8px' }}>
              Falha no processamento
            </p>
            <p style={{ fontSize: 13, color: '#6E6E73', margin: 0 }}>
              {errorMsg ?? 'Ocorreu um erro ao analisar esta call. Tente enviar novamente.'}
            </p>
            <a href="/new" style={{
              display:      'inline-block',
              marginTop:    20,
              padding:      '8px 20px',
              borderRadius: 8,
              background:   '#22c55e',
              color:        '#fff',
              fontSize:     13,
              fontWeight:   600,
              textDecoration: 'none',
            }}>
              Nova análise
            </a>
          </>
        ) : (
          <>
            {/* Spinner */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              style={{
                width:       36,
                height:      36,
                border:      '3px solid #E5E5EA',
                borderTopColor: '#22c55e',
                borderRadius: '50%',
                margin:      '0 auto 24px',
              }}
            />

            <p style={{ fontSize: 18, fontWeight: 600, color: '#1D1D1F', margin: '0 0 8px' }}>
              {STATUS_MESSAGES[status] || 'Processando...'}
            </p>
            <p style={{ fontSize: 13, color: '#6E6E73', margin: '0 0 28px' }}>
              A análise aparecerá aqui automaticamente.
            </p>

            {/* Progress steps */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {STATUS_STEPS.slice(0, 2).map((step, i) => {
                const done    = i < stepIdx;
                const current = i === stepIdx;
                return (
                  <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width:      8,
                      height:     8,
                      borderRadius: '50%',
                      background: done ? '#22c55e' : current ? '#22c55e' : '#E5E5EA',
                      opacity:    current ? 1 : done ? 0.7 : 0.4,
                    }} />
                    <span style={{
                      fontSize:   11,
                      fontWeight: 500,
                      color:      done || current ? '#1D1D1F' : '#9ca3af',
                    }}>
                      {step === 'transcribing' ? 'Transcrição' : 'Análise IA'}
                    </span>
                    {i < 1 && (
                      <div style={{ width: 20, height: 1, background: done ? '#22c55e' : '#E5E5EA' }} />
                    )}
                  </div>
                );
              })}
            </div>

            <p style={{ fontSize: 11, color: '#C7C7CC', margin: '20px 0 0' }}>
              Você pode fechar esta aba — a análise ficará salva.
            </p>
          </>
        )}
      </motion.div>
    </div>
  );
}
