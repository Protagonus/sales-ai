import { NextRequest } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { getLLMAdapter } from '@/lib/llm';
import { CallContext, SalesFramework, ICPCriteria } from '@/lib/types';

export async function POST(req: NextRequest) {
  const token = req.headers.get('x-internal-token');
  if (!token || token !== process.env.INTERNAL_API_TOKEN) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const {
    transcript,
    repName,
    callType,
    workspaceConfig,
    analysisId,
  } = await req.json();

  const service = createServiceClient();

  try {
    const isSDR    = callType === 'SDR';
    const isCloser = callType === 'Closer';

    const fwType = isSDR
      ? workspaceConfig?.sdr_framework_type
      : isCloser
        ? workspaceConfig?.closer_framework_type
        : null;
    const fwName = isSDR
      ? workspaceConfig?.sdr_framework_name
      : isCloser
        ? workspaceConfig?.closer_framework_name
        : null;
    const fwDoc = isSDR
      ? workspaceConfig?.sdr_framework_document
      : isCloser
        ? workspaceConfig?.closer_framework_document
        : null;
    const fwCustom = isSDR
      ? workspaceConfig?.sdr_framework_custom
      : isCloser
        ? workspaceConfig?.closer_framework_custom
        : null;

    // Monta contexto igual ao /api/analyze
    const context: CallContext = {
      repName,
      callType,
      ...(workspaceConfig?.product && { product: workspaceConfig.product }),
      ...(workspaceConfig?.market  && { market:  workspaceConfig.market  }),
      ...(fwType && fwType !== 'none' && {
        framework: {
          type:          fwType as 'standard' | 'document',
          frameworkType: fwName   ?? undefined,
          document:      fwDoc    ?? undefined,
          customization: fwCustom ?? undefined,
        } as SalesFramework,
      }),
      ...(workspaceConfig?.icp && { icp: workspaceConfig.icp as ICPCriteria }),
    };

    // Reutiliza exatamente as mesmas duas chamadas paralelas do AnthropicAdapter
    const adapter = getLLMAdapter();
    const analysis = await adapter.analyze({ transcript, context });

    await service
      .from('analyses')
      .update({
        rep_name:      repName,
        call_type:     callType,
        overall_score: analysis.overall_score,
        badge:         analysis.badge,
        full_result:   analysis,
        status:        'done',
      })
      .eq('id', analysisId);

    return Response.json({ success: true });

  } catch (err) {
    console.error('[analyze-internal]', err);
    await service.from('analyses').update({ status: 'error' }).eq('id', analysisId);
    return Response.json({ error: 'Falha na análise' }, { status: 500 });
  }
}
