import { LLMAdapter, PartialCallback } from '../index';
import { CallAnalysis, AnalyzeRequest } from '../../types';

export class OpenAIAdapter implements LLMAdapter {
  async analyze(_request: AnalyzeRequest, _onPartial?: PartialCallback): Promise<CallAnalysis> {
    throw new Error('OpenAI adapter not yet implemented. Set LLM_PROVIDER=anthropic in .env.local');
  }
}
