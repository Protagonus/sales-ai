# Sales AI — Estado atual do produto (22/05/2026)

Documento para dar contexto ao projeto Claude.ai de planejamento de produto. Descreve tudo que já foi construído e está funcionando em produção.

---

## Stack

- **Framework:** Next.js 16 (App Router, React 19) com TypeScript
- **Banco:** Supabase (PostgreSQL + Auth)
- **LLM:** Anthropic Claude Haiku 4.5 (duas chamadas paralelas por análise)
- **UI:** Inline styles + Framer Motion (sem CSS framework salvo globals)
- **Fontes:** DM Sans (UI) + IBM Plex Mono
- **Outros:** Recharts (gráficos), lucide-react (ícones), pdf-parse (upload PDF)

---

## Banco de dados (Supabase)

Tabelas relevantes:

| Tabela | O que guarda |
|---|---|
| `workspaces` | id, name |
| `workspace_members` | user_id, workspace_id, role (`sdr` / `manager`) |
| `workspace_config` | product, market, framework_type, framework_name, framework_document, framework_custom (JSON), icp (JSON) |
| `analyses` | id, workspace_id, user_id, call_type, rep_name, overall_score, badge, full_result (JSONB com análise completa), created_at |

---

## Auth e Roles

- Login via Supabase Auth (email/senha)
- Dois papéis: **SDR** (vendedor) e **Manager** (gestor)
- SDR só vê suas próprias análises
- Manager vê todas as análises do workspace
- Middleware redireciona para `/login` se não autenticado

---

## Páginas e rotas

### `/` — Home do SDR
- Exibe saudação com nome do usuário
- Mostra média dos últimos 7 dias com tier e trend (↑↓→)
- **Card destaque** da última call: score grande, tier badge, quote positivo, breakdown SPICED com barras animadas
- **Lista histórico** das análises anteriores: tipo, data, score, tier, trend entre calls
- Botão "Nova análise" → `/new`
- SDRs managers têm ícone de settings no nav

### `/new` — Nova análise
- Formulário de upload (`UploadForm`) com:
  - Nome do rep e tipo de call (SDR / Closer / CS / Renovação)
  - Upload de transcrição (texto colado ou PDF)
  - Seção de framework de vendas (configurável no workspace, pode ser sobreposto por análise)
  - Seção de ICP (critérios de qualificação do lead)
- Ao submeter, chama `/api/analyze` via SSE e exibe progresso em tempo real
- Quando análise completa, redireciona para `/analysis/[id]`

### `/analysis/[id]` — Resultado da análise
Painel completo da análise, com as seguintes seções (componentes separados):

1. **Hero** — nome do rep, tipo de call, data, score geral (0–10), badge (Crítico/Em Desenvolvimento/Bom/Elite), tier, rep grade (A/B/C/D)
2. **OverallScore** — score destacado com cor semântica
3. **SummaryHeader** — resumo da call gerado pela IA
4. **FrameworkAdherence** — componentes do framework escolhido (ex: SPICED com S/P/I/CE/D) com score por letra, feedback, positivos/negativos/melhorias por componente (accordion expansível)
5. **CommunicationSkills** — habilidades de comunicação com score: abertura, qualificação, objeções, escuta, próximo passo, ratio de fala
6. **LeadQualification** — qualificado ou não, score, veredicto e razões com status (positivo/negativo/inconclusivo)
7. **ICPSection** — aderência ao ICP com critérios e evidências
8. **Moments** — momentos-chave da call (positivos e críticos com quote e nota)
9. **TalkRatio** — % de fala do rep vs. prospect
10. **CRMCard** / **CRMUpdates** — insights de CRM extraídos da call (contato, empresa, cargo, etc.)
11. **ConversionOpportunities** — oportunidades de conversão com urgência (high/medium/low)
12. **Recommendations** — recomendações priorizadas por categoria
13. **NextActions** — próximos passos sugeridos

### `/manager` — Dashboard do gestor
- Acesso restrito a `role === 'manager'`
- Dark theme (fundo `#08080b`, glassmorphism)
- **4 KPI cards**: Score Médio da equipe (com count-up animado), Calls Analisadas, SDRs Acima de 8.5, Destaque da Semana
- **Ranking da equipe**: tabela ordenada por score médio com sparkline, tier badge, trend, rank 1/2/3 com ouro/prata/bronze
- **Distribuição de tiers**: donut chart (Recharts) com legenda Elite/Avançado/Em Desenvolvimento
- **Alertas de treinamento**: cards amber para SDRs com gaps específicos (componentes com score < 6)
- Filtro de período: 7d / 30d / Tudo
- Clicar em SDR vai para `/manager/sdr/[id]`

### `/manager/sdr/[id]` — Perfil do SDR
- Dark theme, igual ao manager
- Stats do SDR: score médio, tier, trend, melhor/pior score, calls na semana
- Gráfico de evolução histórica (AreaChart animado)
- SPICED médio (barras por componente)
- Lista de análises recentes com data, tipo, score, highlight
- Clicar numa análise vai para `/analysis/[id]`

### `/settings` — Configurações do workspace
- Acesso restrito a managers
- Formulário (`WorkspaceConfigForm`) com:
  - Produto e mercado do workspace
  - Framework de vendas: `none`, `standard` (dropdown com BANT/SPICED/SPIN/MEDDIC/MEDDPICC/Challenger Sale/Solution Selling), ou `document` (texto customizado)
  - Customizações do framework por componente
  - ICP: segmento, receita, decisor, budget mínimo, outros critérios
- Salva em `workspace_config` via Server Action

### `/login` — Login
- Formulário simples de email/senha via Supabase Auth

### `/demo` e `/demo/result` — Demo sem auth
- Página pública para demonstração
- Usa `/api/demo/analyze` (sem persistência)

### `/beta` — Acesso beta
- Página de entrada para beta testers (via `/api/beta`)

---

## Pipeline de análise (LLM)

`POST /api/analyze` — streaming SSE com eventos:

1. `progress { step: 'analyzing' }` — inicia análise
2. Duas chamadas **paralelas** ao Claude Haiku 4.5:
   - **Chamada A** (estrutural): avalia framework adherence, communication skills, lead qualification, ICP fit, moments, talk ratio, recommendations — retorna JSON com estrutura principal da análise
   - **Chamada B** (extração): extrai dados para CRM (contato, empresa, cargo), conversion opportunities, next actions — retorna JSON complementar
3. `structural { ... }` — evento SSE com resultado parcial A
4. `extraction { ... }` — evento SSE com resultado parcial B
5. Merge dos dois JSONs + cálculo de score geral + persistência no Supabase
6. `done { ...análise completa }` — evento final

**Cálculo do score geral:**
- Se tem framework: `score = framework.score * 0.7 + avg(communication_skills) * 0.3`
- Sem framework: `score = avg(communication_skills) * 10`

**Score em escala 0–10 na UI (0–100 internamente no LLM):**
- Verde: ≥ 8.0
- Âmbar: 6.0–7.9
- Vermelho: < 6.0

**Tiers:**
- Elite: score ≥ 9.0
- Avançado: score ≥ 8.5
- Em Desenvolvimento: < 8.5

---

## Frameworks de vendas suportados

BANT, SPIN, SPICED, MEDDIC, MEDDPICC, Challenger Sale, Solution Selling.

Cada framework tem componentes com letra, nome e descrição usados no prompt de análise.

---

## Tipos de call suportados

`SDR` | `Closer` | `CS` | `Renovação`

Cada tipo tem dimensões de avaliação específicas (pesos diferentes). SDR foca em qualificação e próximo passo; Closer foca em fechamento.

---

## Configuração do workspace

O workspace pode pré-configurar produto, mercado, framework e ICP. Quando configurado, esses valores sobrepõem o que o SDR preenche na hora da análise — o SDR não precisa repetir contexto toda vez.

---

## O que ainda NÃO existe (lacunas conhecidas)

- Integração real com CRM (Salesforce, HubSpot, Pipedrive) — hoje só extrai dados, não envia
- Integração com VoIP/gravadores de call (Gong, Chorus, Aircall) — transcrição é manual/upload
- Playbook por canal (e-mail vs. telefone vs. WhatsApp)
- Treinamento adaptativo baseado em performance histórica
- Notificações / alertas automáticos para o gestor
- Onboarding guiado para novos SDRs
- Fechamento de loop pós-análise (SDR confirma que aplicou o feedback)

---

## Design

- **SDR (light theme):** fundo `#F5F5F7`, cards brancos com borda `#E5E5EA`, acento verde `#22c55e`
- **Manager (dark theme):** fundo `#08080b`, glassmorphism com `rgba(255,255,255,0.04)`, mesmo verde como accent principal
- Animações via Framer Motion (stagger, fadeUp, count-up nos KPIs)
- Fontes: DM Sans para UI, IBM Plex Mono para valores numéricos/monospace
