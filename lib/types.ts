export type CallType = 'SDR' | 'Closer' | 'CS' | 'Renovação';
export type BadgeLevel = 'Crítico' | 'Em Desenvolvimento' | 'Bom' | 'Elite';
export type DimensionStatus = 'critical' | 'developing' | 'good' | 'elite';
export type MomentType = 'positive' | 'critical';
export type Priority = 'high' | 'medium' | 'low';
export type FrameworkType =
  | 'BANT'
  | 'SPICED'
  | 'SPIN'
  | 'MEDDIC'
  | 'MEDDPICC'
  | 'Challenger Sale'
  | 'Solution Selling';

export interface FrameworkCustomization {
  [key: string]: string;
}

export interface SalesFramework {
  type: 'document' | 'standard' | 'none';
  document?: string;
  frameworkType?: FrameworkType;
  customization?: FrameworkCustomization;
}

export interface ICPCriteria {
  segment?: string;
  revenue?: string;
  decisionMaker?: string;
  minBudget?: string;
  other?: string;
}

export interface CallContext {
  repName: string;
  callType: CallType;
  product?: string;
  market?: string;
  framework?: SalesFramework;
  icp?: ICPCriteria;
}

export interface Dimension {
  id: string;
  name: string;
  score: number;
  weight: number;
  feedback: string;
  highlight_quote?: string;
  benchmark?: string;
  status: DimensionStatus;
}

export interface Moment {
  type: MomentType;
  quote: string;
  note: string;
}

export interface Recommendation {
  priority: Priority;
  text: string;
  category: string;
}

export interface TalkRatio {
  rep: number;
  prospect: number;
}

// ── Shared detail block ────────────────────────────────────────────────────────

export interface PerformanceDetail {
  positivos: string[];
  negativos: string[];
  como_melhorar: string[];
}

// ── Framework ──────────────────────────────────────────────────────────────────

export interface FrameworkComponent {
  letter: string;
  name: string;
  score: number;
  feedback: string;
  status?: DimensionStatus;
  informacoes?: string[];
  detalhe?: PerformanceDetail;
}

export interface FrameworkAdherenceItem {
  ponto: string;
  evidencia: string;
  impacto: string;
}

export interface FrameworkAdherence {
  score: number;
  framework_type?: string;
  components?: FrameworkComponent[];
  // Legacy — kept for backwards compat
  acertos?: FrameworkAdherenceItem[];
  erros?: FrameworkAdherenceItem[];
}

// ── Communication skills ───────────────────────────────────────────────────────

export interface CommunicationSkill {
  name: string;
  score: number;
  note: string;
  status: DimensionStatus;
  detalhe?: PerformanceDetail;
}

// ── Rep grade ─────────────────────────────────────────────────────────────────

export interface RepGrade {
  letter: 'A' | 'B' | 'C' | 'D';
  label: string;
}

// ── Lead Qualification ─────────────────────────────────────────────────────────

export interface LeadQualificationReason {
  criterio: string;
  avaliacao: 'positivo' | 'negativo' | 'inconclusivo';
  evidencia: string;
}

export interface LeadQualification {
  qualificado: boolean;
  score_qualificacao: number;
  veredicto: string;
  razoes: LeadQualificationReason[];
}

// ── ICP Fit ────────────────────────────────────────────────────────────────────

export interface ICPCriterion {
  criterio: string;
  valor_prospect: string;
  status: 'positivo' | 'negativo' | 'inconclusivo';
}

export interface ICPFit {
  score: number;
  criterios: ICPCriterion[];
  veredicto: string;
}

// ── CRM ───────────────────────────────────────────────────────────────────────

export interface CRMUpdate {
  campo: string;
  valor: string;
  fonte?: string;
}

export interface CRMInsight {
  key: string;
  value: string;
}

export interface CRMContact {
  name?: string;
  company?: string;
  role?: string;
  team_size?: string;
  email?: string;
}

export interface ConversionOpportunity {
  oportunidade: string;
  como_explorar: string;
  urgencia: 'high' | 'medium' | 'low';
}

// ── Core interfaces ────────────────────────────────────────────────────────────

export interface BestQuote {
  quote: string;
  why: string;
  timestamp?: string;
}

export interface CallAnalysis {
  id: string;
  call_type: CallType;
  rep_name: string;
  product?: string;
  market?: string;
  transcript?: string;
  overall_score: number;
  badge: BadgeLevel;
  summary: string;
  best_quote?: BestQuote;
  dimensions: Dimension[];
  moments: Moment[];
  recommendations: Recommendation[];
  talk_ratio: TalkRatio;
  analyzed_at: string;
  framework_adherence?: FrameworkAdherence | null;
  lead_qualification?: LeadQualification;
  icp_fit?: ICPFit | null;
  communication_skills?: CommunicationSkill[];
  rep_grade?: RepGrade;
  crm_insights?: CRMInsight[];
  crm_contact?: CRMContact;
  crm_updates?: CRMUpdate[]; // Legacy
  conversion_opportunities?: ConversionOpportunity[];
}

export interface WorkspacePlaybooks {
  sdrFramework:    SalesFramework;
  closerFramework: SalesFramework;
}

export interface AnalyzeRequest {
  transcript: string;
  context: CallContext;
}
