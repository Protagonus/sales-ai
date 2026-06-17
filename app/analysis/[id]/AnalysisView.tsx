'use client';

import { useRouter } from 'next/navigation';
import { CallAnalysis } from '@/lib/types';
import { AnalysisDashboard } from '@/components/dashboard/AnalysisDashboard';

export function AnalysisView({ analysis }: { analysis: CallAnalysis }) {
  const router = useRouter();
  return <AnalysisDashboard analysis={analysis} onBack={() => router.push('/')} />;
}
