import Anthropic from '@anthropic-ai/sdk';
import { LLMAdapter, PartialCallback } from '../index';
import { CallAnalysis, AnalyzeRequest } from '../../types';
import { buildSystemPrompt } from '../../prompts/system';
import { buildExtractionPrompt } from '../../prompts/extraction';
import { buildUserPrompt } from '../../prompts/builder';
import { v4 as uuid } from 'uuid';

const extractText = (r: Anthropic.Message) =>
  r.content
    .filter((b) => b.type === 'text')
    .map((b) => (b as { type: 'text'; text: string }).text)
    .join('');

const parseJson = (text: string) =>
  JSON.parse(text.replace(/```json|```/g, '').trim());

export class AnthropicAdapter implements LLMAdapter {
  private client: Anthropic;

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }

  async analyze(request: AnalyzeRequest, onPartial?: PartialCallback): Promise<CallAnalysis> {
    const userPrompt = buildUserPrompt(request);
    const systemA = buildSystemPrompt(request.context.callType, request.context.framework);
    const systemB = buildExtractionPrompt(request.context);

    const [parsedA, parsedB] = await Promise.all([
      this.client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 4096,
        temperature: 0,
        system: systemA,
        messages: [{ role: 'user', content: userPrompt }],
      }).then((r) => {
        const parsed = parseJson(extractText(r));
        onPartial?.('structural', parsed);
        return parsed;
      }),
      this.client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1500,
        temperature: 0,
        system: systemB,
        messages: [{ role: 'user', content: userPrompt }],
      }).then((r) => {
        const parsed = parseJson(extractText(r));
        if (parsed.crm_updates && !parsed.crm_insights) {
          parsed.crm_insights = parsed.crm_updates.map((u: { campo: string; valor: string }) => ({
            key: u.campo,
            value: u.valor,
          }));
        }
        onPartial?.('extraction', parsed);
        return parsed;
      }),
    ]);

    const merged = { ...parsedA, ...parsedB };
    const overallScore = calculateOverallScore(merged);

    return {
      ...merged,
      id: uuid(),
      rep_name: request.context.repName,
      call_type: request.context.callType,
      product: request.context.product,
      market: request.context.market,
      transcript: request.transcript,
      analyzed_at: new Date().toISOString(),
      overall_score: overallScore,
      badge: calculateBadge(overallScore),
      rep_grade: calculateRepGrade(overallScore),
    };
  }
}

function calculateOverallScore(parsed: any): number {
  const skills = parsed.communication_skills as Array<{ score: number }>;
  const framework = parsed.framework_adherence as { score: number } | null;

  if (!skills || skills.length === 0) return 0;

  const skillsAvg = (skills.reduce((sum, s) => sum + s.score, 0) / skills.length) * 10;

  if (framework && framework.score != null) {
    return Math.round(framework.score * 0.7 + skillsAvg * 0.3);
  }

  return Math.round(skillsAvg);
}

function calculateBadge(score: number): string {
  if (score >= 80) return 'Elite';
  if (score >= 60) return 'Bom';
  if (score >= 40) return 'Em Desenvolvimento';
  return 'Crítico';
}

function calculateRepGrade(score: number): { letter: string; label: string } {
  if (score >= 80) return { letter: 'A', label: 'Top performer' };
  if (score >= 60) return { letter: 'B', label: 'Bom desempenho' };
  if (score >= 40) return { letter: 'C', label: 'Em desenvolvimento' };
  return { letter: 'D', label: 'Requer atenção' };
}
