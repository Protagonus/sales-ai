export const sdrDimensions = `
1. abertura_rapport (peso 0.10) — Qualidade da abertura, geração de confiança nos primeiros 60 segundos
2. qualificacao (peso 0.25) — Profundidade da qualificação: identificação de necessidade, orçamento, autoridade e urgência. Identificação de pelo menos 2 dores específicas.
3. ratio_fala (peso 0.15) — Calculado automaticamente. Ideal: 43% rep / 57% prospect
4. tratamento_objecoes (peso 0.20) — Técnica e efetividade no manejo de objeções. Uso de ACR (Acknowledge, Clarify, Reframe)
5. proximo_passo (peso 0.20) — Qualidade do fechamento para o próximo passo. Próximo passo com data e hora específica = máxima nota
6. energia_escuta (peso 0.10) — Presença ativa, perguntas de follow-up, demonstração de escuta genuína
`;

interface FrameworkComponentDef {
  letter: string;
  name: string;
  description: string;
}

interface FrameworkDef {
  name: string;
  description: string;
  components: FrameworkComponentDef[];
}

export const frameworks: Record<string, FrameworkDef> = {

  BANT: {
    name: 'BANT',
    description: 'Framework de qualificação focado em identificar se o prospect tem condições concretas de comprar agora.',
    components: [
      { letter: 'B', name: 'Budget', description: 'O prospect tem orçamento disponível ou capacidade de aprovar investimento? O SDR deve explorar faixa de valor, quem aprova e se há processo orçamentário formal.' },
      { letter: 'A', name: 'Authority', description: 'O prospect é o decisor final ou influenciador? O SDR deve mapear quem aprova a compra, quem influencia e se há comitê de decisão.' },
      { letter: 'N', name: 'Need', description: 'O prospect tem uma necessidade real e clara? O SDR deve identificar dores específicas, quantificar impacto e entender o que acontece se o problema não for resolvido.' },
      { letter: 'T', name: 'Timeline', description: 'O prospect tem urgência ou prazo definido? O SDR deve identificar eventos críticos, datas importantes e o que está acelerando ou freando a decisão.' },
    ],
  },

  SPIN: {
    name: 'SPIN',
    description: 'Framework de discovery focado em fazer perguntas que levam o prospect a reconhecer e verbalizar suas próprias necessidades.',
    components: [
      { letter: 'S', name: 'Situation', description: 'O SDR deve entender o contexto atual do prospect: ferramentas usadas, processos, estrutura do time, volume de trabalho. Perguntas de situação constroem contexto.' },
      { letter: 'P', name: 'Problem', description: 'O SDR deve identificar problemas, dificuldades e insatisfações com a situação atual. O prospect precisa verbalizar o problema com suas próprias palavras.' },
      { letter: 'I', name: 'Implication', description: 'O SDR deve explorar as consequências dos problemas: o que acontece se não resolver? Qual o impacto em receita, time, crescimento? Perguntas de implicação criam urgência.' },
      { letter: 'N', name: 'Need-Payoff', description: 'O SDR deve fazer o prospect verbalizar o valor da solução: como seria diferente com o problema resolvido? Qual seria o impacto positivo? O prospect deve vender a solução para si mesmo.' },
    ],
  },

  SPICED: {
    name: 'SPICED',
    description: 'Framework moderno de discovery e qualificação que equilibra contexto, dor, impacto e processo de decisão.',
    components: [
      { letter: 'S', name: 'Situation', description: 'O SDR deve mapear o contexto atual: setor, estrutura, ferramentas, processos e momento da empresa. Base para personalizar toda a conversa.' },
      { letter: 'P', name: 'Pain', description: 'O SDR deve identificar a dor central — o problema que mais incomoda e que tem impacto direto no negócio. Deve ser verbalizado pelo prospect, não assumido pelo SDR.' },
      { letter: 'I', name: 'Impact', description: 'O SDR deve quantificar o impacto da dor: em receita, tempo, produtividade ou risco. Sem impacto quantificado, a urgência é fraca.' },
      { letter: 'CE', name: 'Critical Event', description: 'O SDR deve identificar o evento crítico que cria urgência real: renovação de contrato, meta de trimestre, novo produto, mudança regulatória. Sem critical event, não há prazo para decidir.' },
      { letter: 'D', name: 'Decision', description: 'O SDR deve mapear o processo de decisão: quem decide, quem influencia, quais critérios, qual o prazo esperado e quais passos até a compra.' },
    ],
  },

  MEDDIC: {
    name: 'MEDDIC',
    description: 'Framework enterprise de qualificação rigorosa focado em oportunidades complexas com múltiplos stakeholders.',
    components: [
      { letter: 'M', name: 'Metrics', description: 'O SDR deve quantificar o impacto esperado com números concretos: ROI, redução de custo, aumento de receita, ganho de tempo. Sem métricas, a justificativa de compra é fraca.' },
      { letter: 'E', name: 'Economic Buyer', description: 'O SDR deve identificar e chegar até quem controla o orçamento e tem poder de dizer sim. Pode ser diferente do contato principal.' },
      { letter: 'D', name: 'Decision Criteria', description: 'O SDR deve entender os critérios que serão usados para avaliar e escolher a solução: preço, integração, suporte, referências, funcionalidades.' },
      { letter: 'D', name: 'Decision Process', description: 'O SDR deve mapear as etapas formais do processo de compra: quem avalia, quem aprova, quais documentos são necessários, qual o prazo típico.' },
      { letter: 'I', name: 'Identify Pain', description: 'O SDR deve conectar a dor do prospect ao impacto no negócio de forma específica. A dor precisa ser forte o suficiente para justificar mudança.' },
      { letter: 'C', name: 'Champion', description: 'O SDR deve identificar e cultivar o campeão interno: alguém que acredita na solução e vai defender a compra internamente quando o SDR não estiver presente.' },
    ],
  },

  MEDDPICC: {
    name: 'MEDDPICC',
    description: 'Versão expandida do MEDDIC com foco em processo de papelada e análise competitiva. Usado em vendas enterprise complexas.',
    components: [
      { letter: 'M', name: 'Metrics', description: 'Quantificar o impacto esperado com números concretos: ROI, redução de custo, aumento de receita. Sem métricas, a justificativa de compra é fraca.' },
      { letter: 'E', name: 'Economic Buyer', description: 'Identificar e chegar até quem controla o orçamento e tem poder final de decisão. Pode ser diferente do contato principal.' },
      { letter: 'D', name: 'Decision Criteria', description: 'Entender os critérios usados para avaliar e escolher a solução: preço, integração, suporte, referências, funcionalidades.' },
      { letter: 'D', name: 'Decision Process', description: 'Mapear as etapas formais do processo de compra: aprovações necessárias, documentos, stakeholders e prazo típico.' },
      { letter: 'P', name: 'Paper Process', description: 'O SDR deve entender o processo burocrático pós-decisão: NDA, SOW, contratos, procurement, compliance. Em enterprise, paper process pode levar meses.' },
      { letter: 'I', name: 'Identify Pain', description: 'Conectar a dor do prospect ao impacto no negócio de forma específica e quantificada.' },
      { letter: 'C', name: 'Champion', description: 'Identificar e cultivar o campeão interno que vai defender a compra quando o SDR não estiver presente.' },
      { letter: 'C', name: 'Competition', description: 'O SDR deve mapear quais concorrentes estão sendo avaliados, qual o posicionamento deles e qual a percepção do prospect sobre as alternativas.' },
    ],
  },

  'Challenger Sale': {
    name: 'Challenger Sale',
    description: 'Metodologia que posiciona o vendedor como especialista que desafia o status quo do prospect, ensinando algo novo antes de vender.',
    components: [
      { letter: 'T', name: 'Teach', description: 'O SDR deve trazer um insight que o prospect não tinha — algo sobre o mercado, concorrência ou custo oculto do problema atual. O objetivo é mudar a perspectiva do prospect antes de falar do produto.' },
      { letter: 'T', name: 'Tailor', description: 'O SDR deve adaptar a mensagem ao perfil específico do interlocutor: CEO pensa em risco e crescimento, operacional pensa em eficiência e facilidade. A mesma solução tem diferentes ângulos de valor.' },
      { letter: 'T', name: 'Take Control', description: 'O SDR deve conduzir a conversa com confiança, definir próximos passos proativamente e não ceder em pontos estratégicos sem contrapartida. Vendedor passivo perde autoridade.' },
    ],
  },

  'Solution Selling': {
    name: 'Solution Selling',
    description: 'Metodologia focada em entender profundamente o problema do prospect antes de apresentar qualquer solução, garantindo que a proposta seja percebida como específica para aquele contexto.',
    components: [
      { letter: 'P', name: 'Pain', description: 'O SDR deve identificar a dor principal com profundidade: o que está causando o problema, há quanto tempo existe, o que já foi tentado para resolver.' },
      { letter: 'P', name: 'Power', description: 'O SDR deve identificar e chegar ao decisor real, entendendo o poder de compra e quem pode dizer sim sem precisar de aprovação adicional.' },
      { letter: 'V', name: 'Vision', description: 'O SDR deve construir com o prospect uma visão clara de como seria a situação com o problema resolvido. O prospect precisa conseguir imaginar o sucesso.' },
      { letter: 'V', name: 'Value', description: 'O SDR deve quantificar o valor da solução em termos financeiros ou estratégicos relevantes para aquele prospect específico.' },
      { letter: 'C', name: 'Control', description: 'O SDR deve manter controle do processo de venda: definir próximos passos claros, confirmar comprometimentos e garantir que o prospect está avançando.' },
    ],
  },

};
