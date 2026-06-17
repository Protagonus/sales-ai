'use client';

import { CallAnalysis } from '@/lib/types';
import { CloserBriefing } from '@/components/closer/CloserBriefing';

interface Props {
  analysis: CallAnalysis;
  analysisId: string;
}

export function CloserBriefingView({ analysis, analysisId }: Props) {
  return <CloserBriefing analysis={analysis} analysisId={analysisId} />;
}
