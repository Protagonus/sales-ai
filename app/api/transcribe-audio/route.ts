import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { createServerClient } from '@/lib/supabase/server';

const AUDIO_EXTS = ['mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'wav', 'webm', 'ogg', 'flac'];
const MAX_SIZE = 25 * 1024 * 1024; // 25 MB (Whisper API limit)

async function diarize(transcript: string): Promise<string> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 4096,
    temperature: 0,
    system: `Você é um editor de transcrições de calls de vendas B2B. Sua tarefa é identificar os turnos de fala e adicionar labels de speaker.

Regras:
- Esta é uma call de vendas. Os dois papéis são "Vendedor" e "Lead".
- Identifique a troca de falante quando há mudança clara de voz ou sentido conversacional.
- Formato obrigatório — cada turno em uma linha separada:
  Vendedor: texto aqui
  Lead: texto aqui
- Retorne APENAS a transcrição formatada. Zero explicações, zero comentários.
- Preserve o texto original sem alterações — só adicione os labels.`,
    messages: [{ role: 'user', content: transcript }],
  });

  return response.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('')
    .trim();
}

export async function POST(req: NextRequest) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Nenhum arquivo enviado.' }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Arquivo muito grande. Máximo de 25 MB.' }, { status: 413 });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!AUDIO_EXTS.includes(ext)) {
      return NextResponse.json({ error: 'Formato de áudio não suportado.' }, { status: 400 });
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) {
      return NextResponse.json({ error: 'Serviço de transcrição não configurado.' }, { status: 503 });
    }

    const client = new OpenAI({ apiKey: openaiKey });

    const result = await client.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      language: 'pt',
      response_format: 'text',
    });

    const rawText = (typeof result === 'string' ? result : (result as { text: string }).text).trim();

    if (!rawText) {
      return NextResponse.json({ error: 'Não foi possível transcrever o áudio.' }, { status: 422 });
    }

    // Diarize with Claude Haiku — fall back to raw text if it fails
    let text = rawText;
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        text = await diarize(rawText);
      } catch {
        text = rawText;
      }
    }

    return NextResponse.json({ text });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Erro ao transcrever: ${message}` }, { status: 500 });
  }
}
