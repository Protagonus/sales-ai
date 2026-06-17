import { NextRequest, NextResponse } from 'next/server';
import { getLLMAdapter } from '@/lib/llm';
import { parseTranscript, validateTranscript } from '@/lib/parser/transcript';
import { AnalyzeRequest } from '@/lib/types';

// Rate limiting in-memory: máx 5 req/hora por IP
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 5;
const WINDOW_MS  = 60 * 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now  = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

// Rota pública — sem auth, sem persistência no banco
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'Limite de análises atingido. Tente novamente em 1 hora.' }, { status: 429 });
  }
  try {
    const body: AnalyzeRequest = await req.json();

    const cleaned = parseTranscript(body.transcript);
    const validation = validateTranscript(cleaned);

    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const adapter = getLLMAdapter();
    const analysis = await adapter.analyze({ ...body, transcript: cleaned });

    return NextResponse.json(analysis);
  } catch (err) {
    console.error('[demo/analyze]', err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Erro ao analisar: ${message}` }, { status: 500 });
  }
}
