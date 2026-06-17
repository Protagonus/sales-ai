import { CallAnalysis, AnalyzeRequest } from '../types';
import { AnthropicAdapter } from './adapters/anthropic';
import { OpenAIAdapter } from './adapters/openai';

export type PartialCallback = (event: string, data: unknown) => void;

export interface LLMAdapter {
  analyze(request: AnalyzeRequest, onPartial?: PartialCallback): Promise<CallAnalysis>;
}

export function getLLMAdapter(): LLMAdapter {
  const provider = process.env.LLM_PROVIDER ?? 'anthropic';
  if (provider === 'anthropic') return new AnthropicAdapter();
  if (provider === 'openai') return new OpenAIAdapter();
  throw new Error(`Provider desconhecido: ${provider}`);
}
