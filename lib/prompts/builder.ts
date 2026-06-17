import { AnalyzeRequest, SalesFramework } from '../types';
import { frameworks } from './sdr';

function buildFrameworkSection(framework?: SalesFramework): string {
  if (!framework || framework.type === 'none') return '';

  if (framework.type === 'document' && framework.document) {
    return `
## Framework / Playbook da Empresa
Avalie esta call seguindo o framework/playbook da empresa descrito abaixo como critério principal de avaliação. Priorize os comportamentos e critérios definidos neste documento ao atribuir scores e feedback.

${framework.document}
`;
  }

  if (framework.type === 'standard' && framework.frameworkType) {
    const fw = frameworks[framework.frameworkType];
    const customLines =
      framework.customization && Object.keys(framework.customization).length > 0
        ? Object.entries(framework.customization)
            .filter(([, v]) => v.trim())
            .map(([k, v]) => `  - ${k}: ${v}`)
            .join('\n')
        : '';

    if (!fw) {
      return `\n## Framework de Vendas: ${framework.frameworkType}\n${customLines ? `\nCritérios customizados pela empresa:\n${customLines}` : ''}\n`;
    }

    const componentsDescription = fw.components
      .map((c) => `${c.letter} — ${c.name}: ${c.description}`)
      .join('\n');

    return `
## Framework: ${fw.name}
${fw.description}

### O que avaliar em cada componente:
${componentsDescription}
${customLines ? `\nCritérios customizados pela empresa:\n${customLines}` : ''}
`;
  }

  return '';
}

export function buildUserPrompt(request: AnalyzeRequest): string {
  const { transcript, context } = request;
  const frameworkSection = buildFrameworkSection(context.framework);

  const icpSection =
    context.icp && Object.values(context.icp).some((v) => v?.trim())
      ? `
## Critérios de ICP da Empresa
Avalie se o lead se encaixa no perfil ideal de cliente com base nos critérios abaixo. Para cada critério preenchido, classifique como positivo, negativo ou inconclusivo com base em evidências da transcrição.

${context.icp.segment ? `- Segmento: ${context.icp.segment}` : ''}
${context.icp.revenue ? `- Faturamento anual: ${context.icp.revenue}` : ''}
${context.icp.decisionMaker ? `- Cargo do decisor: ${context.icp.decisionMaker}` : ''}
${context.icp.minBudget ? `- Budget mínimo: ${context.icp.minBudget}` : ''}
${context.icp.other ? `- Outros: ${context.icp.other}` : ''}
`
      : '';

  return `
## Contexto da Call
- Vendedor: ${context.repName}
- Tipo: ${context.callType}
${context.product ? `- Produto/Serviço: ${context.product}` : ''}
${context.market ? `- Mercado-alvo: ${context.market}` : ''}
${frameworkSection}
${icpSection}
## Transcrição
${transcript}

Analise esta transcrição e retorne o JSON de avaliação conforme as instruções do sistema.
`;
}
