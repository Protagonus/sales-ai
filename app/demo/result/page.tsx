'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CallAnalysis } from '@/lib/types';
import { AnalysisDashboard } from '@/components/dashboard/AnalysisDashboard';

function Skeleton() {
  return (
    <div style={{ minHeight: '100vh', background: '#F5F5F7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: '#6E6E73', fontSize: 14 }}>Carregando análise…</p>
    </div>
  );
}

function DemoResultInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const id           = searchParams.get('id');

  const [analysis,  setAnalysis]  = useState<CallAnalysis | null>(null);
  const [notFound,  setNotFound]  = useState(false);

  useEffect(() => {
    if (!id) { setNotFound(true); return; }
    const raw = sessionStorage.getItem(`demo_analysis_${id}`);
    if (!raw) { setNotFound(true); return; }
    try { setAnalysis(JSON.parse(raw)); }
    catch { setNotFound(true); }
  }, [id]);

  if (notFound) {
    return (
      <div style={{ minHeight: '100vh', background: '#F5F5F7', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <p style={{ fontSize: 16, fontWeight: 600, color: '#1D1D1F' }}>Análise não encontrada</p>
        <button
          onClick={() => router.push('/demo')}
          style={{ fontSize: 14, color: '#22c55e', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          Fazer nova análise
        </button>
      </div>
    );
  }

  if (!analysis) return <Skeleton />;

  return <AnalysisDashboard analysis={analysis} onBack={() => router.push('/demo')} />;
}

export default function DemoResultPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <DemoResultInner />
    </Suspense>
  );
}
