import { NextRequest, after } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  // ── Auth via extension token ───────────────────────────────────────────────
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '').trim();

  if (!token) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = createServiceClient();

  const { data: tokenRow } = await service
    .from('extension_tokens')
    .select('user_id, workspace_id, expires_at')
    .eq('token', token)
    .single();

  if (!tokenRow) {
    return Response.json({ error: 'Token inválido' }, { status: 401 });
  }
  if (new Date(tokenRow.expires_at) < new Date()) {
    return Response.json({ error: 'Token expirado — reconecte a extensão' }, { status: 401 });
  }

  // ── Form data ─────────────────────────────────────────────────────────────
  const formData    = await req.formData();
  const audioFile   = formData.get('audio') as File | null;
  const callType    = (formData.get('callType') as string) || 'SDR';
  const repName     = (formData.get('repName')  as string) || 'Rep';

  if (!audioFile || audioFile.size === 0) {
    return Response.json({ error: 'Arquivo de áudio obrigatório' }, { status: 400 });
  }

  // ── Busca config do workspace ─────────────────────────────────────────────
  const { data: wsConfig } = await service
    .from('workspace_config')
    .select('*')
    .eq('workspace_id', tokenRow.workspace_id)
    .maybeSingle();

  // ── Cria registro pendente ────────────────────────────────────────────────
  const { data: row, error: insertErr } = await service
    .from('analyses')
    .insert({
      workspace_id:  tokenRow.workspace_id,
      user_id:       tokenRow.user_id,
      rep_name:      repName,
      call_type:     callType,
      status:        'transcribing',
      overall_score: 0,
      badge:         'Em Desenvolvimento',
      full_result:   {},
    })
    .select('id')
    .single();

  if (insertErr || !row) {
    console.error('[extension/analyze] insert error:', insertErr);
    return Response.json({ error: 'Falha ao criar análise', detail: insertErr?.message }, { status: 500 });
  }

  const analysisId = row.id;

  // after() garante que o Vercel não mata o processo antes do upload/análise terminar
  after(processAudio(audioFile, analysisId, repName, callType, wsConfig).catch((err) =>
    console.error('[extension/analyze bg]', err)
  ));

  return Response.json({ analysisId });
}

async function processAudio(
  audioFile: File,
  analysisId: string,
  repName: string,
  callType: string,
  wsConfig: unknown
) {
  const service = createServiceClient();

  try {
    // ── Transcreve com Whisper ───────────────────────────────────────────────
    // Import dinâmico para não quebrar builds sem OPENAI_API_KEY
    const { default: OpenAI } = await import('openai');
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const transcription = await openai.audio.transcriptions.create({
      file:            audioFile,
      model:           'whisper-1',
      language:        'pt',
      response_format: 'text',
    });

    const transcript = transcription as unknown as string;

    if (!transcript || transcript.trim().length < 50) {
      await service.from('analyses')
        .update({ status: 'error', full_result: { error: 'Áudio muito curto ou sem conteúdo reconhecível para análise.' } })
        .eq('id', analysisId);
      return;
    }

    await service.from('analyses').update({ status: 'analyzing' }).eq('id', analysisId);

    // ── Chama o pipeline interno de análise ──────────────────────────────────
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const res = await fetch(`${appUrl}/api/analyze-internal`, {
      method:  'POST',
      headers: {
        'Content-Type':     'application/json',
        'x-internal-token': process.env.INTERNAL_API_TOKEN!,
      },
      body: JSON.stringify({
        transcript,
        repName,
        callType,
        workspaceConfig: wsConfig,
        analysisId,
      }),
    });

    if (!res.ok) {
      throw new Error(`analyze-internal retornou ${res.status}`);
    }

  } catch (err) {
    console.error('[processAudio]', err);
    await service.from('analyses').update({ status: 'error' }).eq('id', analysisId);
  }
}
