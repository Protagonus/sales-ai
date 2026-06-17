import { CallContext } from '../types';

/**
 * Lightweight extraction prompt — runs in parallel with the main analysis.
 * Covers: summary, best_quote, lead_qualification, icp_fit, crm, conversion_opportunities, talk_ratio.
 */
export function buildExtractionPrompt(context: CallContext): string {
  const hasIcp = !!(context.icp && Object.values(context.icp).some((v) => v?.trim()));

  const icpBlock = hasIcp
    ? `## Critérios de ICP para avaliar
${Object.entries(context.icp!)
  .filter(([, v]) => v?.trim())
  .map(([k, v]) => `- ${k}: ${v}`)
  .join('\n')}

`
    : '';

  return `Você é um analista de vendas. Com base na transcrição da call de vendas a seguir, extraia as informações solicitadas e retorne APENAS JSON válido, sem markdown, sem texto extra.

${icpBlock}Retorne exatamente este objeto JSON:

{
  "summary": "1 frase, máximo 20 palavras descrevendo o resultado da call",
  "best_quote": {
    "quote": "citação literal do PROSPECT — exatamente como aparece na transcrição",
    "why": "1 frase máximo 15 palavras explicando por que é relevante",
    "timestamp": "MM:SS se houver marcadores de tempo na transcrição, caso contrário omitir"
  },
  "lead_qualification": {
    "qualificado": true | false,
    "score_qualificacao": número de 0 a 100,
    "veredicto": "1 frase máximo 15 palavras",
    "razoes": [
      { "criterio": "ex: Autoridade", "avaliacao": "positivo" | "negativo" | "inconclusivo", "evidencia": "máximo 10 palavras" }
    ]
  },
  "icp_fit": ${hasIcp
    ? `{
    "score": número de 0 a 100,
    "criterios": [
      { "criterio": "nome do critério", "valor_prospect": "valor observado", "status": "positivo" | "negativo" | "inconclusivo" }
    ],
    "veredicto": "1 frase máximo 15 palavras"
  }`
    : 'null'},
  "crm_insights": [
    { "key": "Próximo passo",      "value": "máximo 10 palavras" },
    { "key": "Dor principal",      "value": "máximo 10 palavras" },
    { "key": "Prioridade",         "value": "máximo 10 palavras" },
    { "key": "Objeção",            "value": "máximo 10 palavras" },
    { "key": "Interesse",          "value": "máximo 10 palavras" },
    { "key": "Ferramentas atuais", "value": "máximo 10 palavras" }
  ],
  "crm_contact": {
    "name":      "nome do prospect se mencionado",
    "company":   "empresa se mencionada",
    "role":      "cargo se mencionado",
    "team_size": "tamanho do time se mencionado",
    "email":     "email se mencionado"
  },
  "conversion_opportunities": [
    { "oportunidade": "título máximo 8 palavras", "como_explorar": "máximo 2 frases 25 palavras", "urgencia": "high" | "medium" | "low" }
  ],
  "talk_ratio": { "rep": número percentual inteiro, "prospect": número percentual inteiro }
}

Regras:
- lead_qualification.razoes: máximo 3 itens
- conversion_opportunities: máximo 3 itens
- talk_ratio: rep + prospect = 100
- crm_contact: inclua apenas campos explicitamente mencionados na transcrição
- best_quote: deve ser fala do PROSPECT, não do vendedor; cite literalmente`;
}
