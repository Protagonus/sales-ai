'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { SDRProfile, SDRProfileProps } from '@/components/manager/SDRProfile';

// ── Mock SDRs ──────────────────────────────────────────────────────────────────

const MOCK_SDRS: Record<string, Omit<SDRProfileProps, 'onBack' | 'onAnalysisClick'>> = {
  'sdr-1': {
    sdr: {
      id: 'sdr-1',
      name: 'Lucas Ferreira',
      avatarColor: '#7c3aed',
      callCount: 34,
      firstCallDate: '12 jan',
    },
    stats: {
      avgScore: 9.2,
      tier: 'Elite',
      trend: 'up',
      trendDelta: 0.4,
      bestScore: 9.8,
      worstScore: 8.1,
      callsThisWeek: 6,
    },
    recentAnalyses: [
      { id: 'a1', date: 'hoje',     callType: 'Prospecção',  score: 9.3, tier: 'Elite',            highlight: 'Identificou dor de churn com perfeição e conectou ao impacto financeiro do cliente.' },
      { id: 'a2', date: 'ontem',    callType: 'Follow-up',   score: 9.1, tier: 'Elite',            highlight: 'Reengajou lead frio após 3 semanas com contexto preciso e nova proposta de valor.' },
      { id: 'a3', date: '2d atrás', callType: 'Discovery',   score: 9.2, tier: 'Elite',            highlight: 'Levantou 4 stakeholders ocultos e mapeou o processo de decisão completo.' },
      { id: 'a4', date: '3d atrás', callType: 'Prospecção',  score: 8.9, tier: 'Avançado',         highlight: 'Boa abertura de call, mas perdeu urgência no meio da conversa.' },
      { id: 'a5', date: '4d atrás', callType: 'Discovery',   score: 9.4, tier: 'Elite',            highlight: 'Melhor call do mês — lead avançou direto para proposta.' },
      { id: 'a6', date: '5d atrás', callType: 'Follow-up',   score: 9.0, tier: 'Elite',            highlight: 'Contornou objeção de preço com ROI calculado na hora.' },
    ],
    scoreHistory: [
      { label: '02 jan', score: 8.1 },
      { label: '06 jan', score: 8.5 },
      { label: '10 jan', score: 8.8 },
      { label: '14 jan', score: 8.9 },
      { label: '18 jan', score: 9.0 },
      { label: '22 jan', score: 9.1 },
      { label: '26 jan', score: 9.3 },
      { label: '30 jan', score: 9.0 },
      { label: '03 fev', score: 9.2 },
      { label: '07 fev', score: 9.4 },
      { label: '11 fev', score: 9.1 },
      { label: '15 fev', score: 9.3 },
    ],
  },

  'sdr-2': {
    sdr: {
      id: 'sdr-2',
      name: 'Juliana Costa',
      avatarColor: '#0891b2',
      callCount: 28,
      firstCallDate: '20 jan',
    },
    stats: {
      avgScore: 9.0,
      tier: 'Elite',
      trend: 'stable',
      trendDelta: 0.1,
      bestScore: 9.6,
      worstScore: 8.3,
      callsThisWeek: 5,
    },
    recentAnalyses: [
      { id: 'b1', date: 'hoje',     callType: 'Discovery',  score: 9.1, tier: 'Elite',    highlight: 'Conduziu o SPICED com naturalidade — lead nem percebeu que estava sendo qualificado.' },
      { id: 'b2', date: 'ontem',    callType: 'Prospecção', score: 9.0, tier: 'Elite',    highlight: 'Personalizou a abordagem para o setor de logística com dados do mercado.' },
      { id: 'b3', date: '2d atrás', callType: 'Follow-up',  score: 8.9, tier: 'Avançado', highlight: 'Reativou oportunidade parada há 2 semanas com novo ângulo de dor.' },
      { id: 'b4', date: '4d atrás', callType: 'Discovery',  score: 9.2, tier: 'Elite',    highlight: 'Identificou que o decisor real era o CFO, não o gerente.' },
      { id: 'b5', date: '5d atrás', callType: 'Prospecção', score: 8.8, tier: 'Avançado', highlight: 'Boa abertura e qualificação, mas encerrou sem próximo passo definido.' },
    ],
    scoreHistory: [
      { label: '20 jan', score: 8.3 },
      { label: '24 jan', score: 8.7 },
      { label: '28 jan', score: 8.9 },
      { label: '01 fev', score: 9.0 },
      { label: '05 fev', score: 9.1 },
      { label: '09 fev', score: 8.9 },
      { label: '13 fev', score: 9.2 },
      { label: '17 fev', score: 9.0 },
    ],
  },

  'sdr-3': {
    sdr: {
      id: 'sdr-3',
      name: 'Rafael Mendes',
      avatarColor: '#059669',
      callCount: 22,
      firstCallDate: '05 fev',
    },
    stats: {
      avgScore: 8.7,
      tier: 'Avançado',
      trend: 'up',
      trendDelta: 0.5,
      bestScore: 9.1,
      worstScore: 7.8,
      callsThisWeek: 4,
    },
    recentAnalyses: [
      { id: 'c1', date: 'ontem',    callType: 'Discovery',  score: 8.9, tier: 'Avançado', highlight: 'Evolução clara — conseguiu mapear toda a cadeia de decisão sem parecer invasivo.' },
      { id: 'c2', date: '2d atrás', callType: 'Prospecção', score: 8.7, tier: 'Avançado', highlight: 'Abordagem forte, mas precisa trabalhar melhor o fechamento do próximo passo.' },
      { id: 'c3', date: '3d atrás', callType: 'Follow-up',  score: 8.8, tier: 'Avançado', highlight: 'Reativou lead com e-mail de contexto antes da call — bom preparo.' },
      { id: 'c4', date: '5d atrás', callType: 'Discovery',  score: 8.5, tier: 'Avançado', highlight: 'Qualificação sólida, discovery incompleto no componente de Decisão.' },
    ],
    scoreHistory: [
      { label: '05 fev', score: 7.8 },
      { label: '09 fev', score: 8.0 },
      { label: '13 fev', score: 8.2 },
      { label: '17 fev', score: 8.4 },
      { label: '21 fev', score: 8.5 },
      { label: '25 fev', score: 8.7 },
      { label: '01 mar', score: 8.6 },
      { label: '05 mar', score: 8.9 },
    ],
  },

  'sdr-4': {
    sdr: {
      id: 'sdr-4',
      name: 'Camila Rodrigues',
      avatarColor: '#be185d',
      callCount: 19,
      firstCallDate: '10 fev',
    },
    stats: {
      avgScore: 8.5,
      tier: 'Avançado',
      trend: 'up',
      trendDelta: 0.6,
      bestScore: 9.0,
      worstScore: 7.5,
      callsThisWeek: 4,
    },
    recentAnalyses: [
      { id: 'd1', date: 'ontem',    callType: 'Prospecção', score: 8.7, tier: 'Avançado', highlight: 'Crescimento constante — abordagem muito mais confiante do que há um mês.' },
      { id: 'd2', date: '2d atrás', callType: 'Discovery',  score: 8.5, tier: 'Avançado', highlight: 'Mapeou a dor principal mas não aprofundou o impacto financeiro.' },
      { id: 'd3', date: '3d atrás', callType: 'Follow-up',  score: 8.4, tier: 'Avançado', highlight: 'Boa gestão de objeção de tempo — manteve o lead engajado.' },
      { id: 'd4', date: '5d atrás', callType: 'Prospecção', score: 8.3, tier: 'Avançado', highlight: 'Abertura acima da média, qualificação precisa de mais profundidade.' },
    ],
    scoreHistory: [
      { label: '10 fev', score: 7.5 },
      { label: '14 fev', score: 7.8 },
      { label: '18 fev', score: 8.0 },
      { label: '22 fev', score: 8.2 },
      { label: '26 fev', score: 8.3 },
      { label: '02 mar', score: 8.4 },
      { label: '06 mar', score: 8.5 },
      { label: '10 mar', score: 8.7 },
    ],
  },

  'sdr-5': {
    sdr: {
      id: 'sdr-5',
      name: 'Thiago Almeida',
      avatarColor: '#d97706',
      callCount: 16,
      firstCallDate: '18 fev',
    },
    stats: {
      avgScore: 7.8,
      tier: 'Em Desenvolvimento',
      trend: 'stable',
      trendDelta: 0.1,
      bestScore: 8.4,
      worstScore: 6.9,
      callsThisWeek: 3,
    },
    recentAnalyses: [
      { id: 'e1', date: '2d atrás', callType: 'Discovery',  score: 7.9, tier: 'Em Desenvolvimento', highlight: 'Levantou o problema mas não explorou o impacto — lead ficou sem urgência.' },
      { id: 'e2', date: '3d atrás', callType: 'Prospecção', score: 7.8, tier: 'Em Desenvolvimento', highlight: 'Abordagem travada no script. Precisa de mais naturalidade na qualificação.' },
      { id: 'e3', date: '4d atrás', callType: 'Follow-up',  score: 8.1, tier: 'Avançado',           highlight: 'Melhor call do período — conseguiu criar senso de urgência com prazo de proposta.' },
      { id: 'e4', date: '5d atrás', callType: 'Discovery',  score: 7.5, tier: 'Em Desenvolvimento', highlight: 'Não mapeou quem toma a decisão final — call avançou sem o decisor.' },
    ],
    scoreHistory: [
      { label: '18 fev', score: 6.9 },
      { label: '22 fev', score: 7.2 },
      { label: '26 fev', score: 7.5 },
      { label: '02 mar', score: 7.8 },
      { label: '06 mar', score: 7.6 },
      { label: '10 mar', score: 7.9 },
      { label: '14 mar', score: 7.8 },
    ],
  },

  'sdr-6': {
    sdr: {
      id: 'sdr-6',
      name: 'Beatriz Lima',
      avatarColor: '#dc2626',
      callCount: 11,
      firstCallDate: '01 mar',
    },
    stats: {
      avgScore: 6.9,
      tier: 'Em Desenvolvimento',
      trend: 'down',
      trendDelta: -0.9,
      bestScore: 7.8,
      worstScore: 5.8,
      callsThisWeek: 2,
    },
    recentAnalyses: [
      { id: 'f1', date: '3d atrás', callType: 'Prospecção', score: 6.2, tier: 'Em Desenvolvimento', highlight: 'Dificuldade em manter o lead engajado — call encerrou cedo sem compromisso.' },
      { id: 'f2', date: '4d atrás', callType: 'Discovery',  score: 6.9, tier: 'Em Desenvolvimento', highlight: 'Mapeou a situação, mas não conseguiu aprofundar o impacto ou a urgência.' },
      { id: 'f3', date: '5d atrás', callType: 'Prospecção', score: 7.2, tier: 'Em Desenvolvimento', highlight: 'Abertura acima da média para seu nível, mas perdeu o fio na qualificação.' },
      { id: 'f4', date: '7d atrás', callType: 'Discovery',  score: 7.8, tier: 'Em Desenvolvimento', highlight: 'Melhor call até agora — mais confiante e com bom ritmo de perguntas.' },
    ],
    scoreHistory: [
      { label: '01 mar', score: 7.8 },
      { label: '05 mar', score: 7.5 },
      { label: '09 mar', score: 7.2 },
      { label: '13 mar', score: 6.9 },
      { label: '17 mar', score: 6.5 },
      { label: '21 mar', score: 6.2 },
      { label: '25 mar', score: 6.9 },
    ],
  },
};

// ── Inner (needs useSearchParams → must be inside Suspense) ───────────────────

function SDRPreviewInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [currentId, setCurrentId] = useState(searchParams.get('sdr') ?? 'sdr-1');
  const data = MOCK_SDRS[currentId] ?? MOCK_SDRS['sdr-1'];

  return (
    <>
      {/* Selector flutuante para trocar de SDR durante a demo */}
      <div style={{
        position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
        zIndex: 9999, display: 'flex', gap: 8,
        background: 'rgba(8,8,11,0.9)', backdropFilter: 'blur(16px)',
        border: '1px solid rgba(255,255,255,0.1)', borderRadius: 40,
        padding: '8px 14px',
      }}>
        {Object.values(MOCK_SDRS).map((s) => (
          <button
            key={s.sdr.id}
            onClick={() => setCurrentId(s.sdr.id)}
            style={{
              width: 34, height: 34, borderRadius: '50%',
              background: currentId === s.sdr.id ? s.sdr.avatarColor : `${s.sdr.avatarColor}44`,
              border: currentId === s.sdr.id ? `2px solid ${s.sdr.avatarColor}` : '2px solid transparent',
              cursor: 'pointer', fontSize: 11, fontWeight: 700, color: '#fff',
              transition: 'all 0.15s',
            }}
            title={s.sdr.name}
          >
            {s.sdr.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
          </button>
        ))}
      </div>

      <SDRProfile
        {...data}
        onBack={() => router.push('/manager/preview')}
        onAnalysisClick={(id) => alert(`Abrir análise: ${id}`)}
      />
    </>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function SDRPreviewPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#08080b' }} />}>
      <SDRPreviewInner />
    </Suspense>
  );
}
