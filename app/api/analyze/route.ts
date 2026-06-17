import { NextRequest } from 'next/server';
import { getLLMAdapter } from '@/lib/llm';
import { parseTranscript, validateTranscript } from '@/lib/parser/transcript';
import { AnalyzeRequest } from '@/lib/types';
import { createServerClient, createServiceClient } from '@/lib/supabase/server';

const enc = new TextEncoder();

function sseEvent(event: string, data: unknown): Uint8Array {
  return enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function POST(req: NextRequest) {
  const stream = new ReadableStream({
    async start(ctrl) {
      const emit = (event: string, data: unknown) => ctrl.enqueue(sseEvent(event, data));

      try {
        // ── Auth + body ───────────────────────────────────────────────────────
        const supabase = await createServerClient();
        const service = createServiceClient();

        const [{ data: { user } }, body] = await Promise.all([
          supabase.auth.getUser(),
          req.json() as Promise<AnalyzeRequest>,
        ]);

        if (!user) {
          emit('error', { message: 'Não autorizado.', status: 401 });
          ctrl.close();
          return;
        }

        // ── Workspace membership ──────────────────────────────────────────────
        const { data: member } = await service
          .from('workspace_members')
          .select('workspace_id')
          .eq('user_id', user.id)
          .single();

        if (!member) {
          emit('error', { message: 'Usuário sem workspace.', status: 403 });
          ctrl.close();
          return;
        }

        // ── Workspace ativo ───────────────────────────────────────────────────
        const { data: workspace } = await service
          .from('workspaces')
          .select('status')
          .eq('id', member.workspace_id)
          .single();

        if (workspace?.status === 'suspended') {
          emit('error', { message: 'Workspace suspenso. Contate o administrador.', status: 403 });
          ctrl.close();
          return;
        }

        // ── Workspace config + transcript parsing ─────────────────────────────
        const [{ data: wsConfig }, cleaned] = await Promise.all([
          service.from('workspace_config').select('*').eq('workspace_id', member.workspace_id).maybeSingle(),
          Promise.resolve(parseTranscript(body.transcript)),
        ]);

        const validation = validateTranscript(cleaned);
        if (!validation.valid) {
          emit('error', { message: validation.error, status: 400 });
          ctrl.close();
          return;
        }

        const callType = body.context.callType;
        const isSDR    = callType === 'SDR';
        const isCloser = callType === 'Closer';

        const fwType = isSDR
          ? wsConfig?.sdr_framework_type
          : isCloser
            ? wsConfig?.closer_framework_type
            : null;
        const fwName = isSDR
          ? wsConfig?.sdr_framework_name
          : isCloser
            ? wsConfig?.closer_framework_name
            : null;
        const fwDoc = isSDR
          ? wsConfig?.sdr_framework_document
          : isCloser
            ? wsConfig?.closer_framework_document
            : null;
        const fwCustom = isSDR
          ? wsConfig?.sdr_framework_custom
          : isCloser
            ? wsConfig?.closer_framework_custom
            : null;

        const mergedContext = {
          ...body.context,
          ...(wsConfig?.product && { product: wsConfig.product }),
          ...(wsConfig?.market  && { market:  wsConfig.market  }),
          ...(fwType && fwType !== 'none' && {
            framework: {
              type:          fwType as 'standard' | 'document',
              frameworkType: fwName   ?? undefined,
              document:      fwDoc    ?? undefined,
              customization: fwCustom ?? undefined,
            },
          }),
          ...(wsConfig?.icp && { icp: wsConfig.icp }),
        };

        // ── LLM analysis (streams partial events) ────────────────────────────
        emit('progress', { step: 'analyzing' });

        const adapter = getLLMAdapter();
        const analysis = await adapter.analyze(
          { ...body, transcript: cleaned, context: mergedContext },
          (event, data) => emit(event, data),
        );

        // ── Persist ───────────────────────────────────────────────────────────
        await service.from('analyses').insert({
          id:            analysis.id,
          workspace_id:  member.workspace_id,
          user_id:       user.id,
          call_type:     body.context.callType ?? analysis.call_type,
          rep_name:      analysis.rep_name,
          overall_score: analysis.overall_score,
          badge:         analysis.badge,
          full_result:   analysis,
        });

        emit('done', analysis);

      } catch (err) {
        console.error('[analyze]', err);
        const message = err instanceof Error ? err.message : String(err);
        emit('error', { message: `Erro ao analisar a transcrição: ${message}`, status: 500 });
      }

      ctrl.close();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache',
      'X-Accel-Buffering': 'no',
    },
  });
}
