'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { DropZone } from '@/components/upload/DropZone';
import { CallContext, CallAnalysis, SalesFramework, FrameworkType } from '@/lib/types';
import { BarChart2, Target, Zap, Database, Clock, ChevronUp, ChevronDown, FileText, X, Upload } from 'lucide-react';

// ─── Constants ─────────────────────────────────────────────────────────────────

const TOTAL_FORM_STEPS = 5;

const CALL_TYPES = ['SDR', 'Closer', 'CS', 'Renovação'] as const;
const CALL_TYPE_KEYS = ['A', 'B', 'C', 'D'];

const FRAMEWORK_OPTS: Array<{ label: string; value: FrameworkType | 'none' }> = [
  { label: 'Nenhum', value: 'none' },
  { label: 'BANT', value: 'BANT' },
  { label: 'SPICED', value: 'SPICED' },
  { label: 'SPIN', value: 'SPIN' },
  { label: 'MEDDIC', value: 'MEDDIC' },
  { label: 'MEDDPICC', value: 'MEDDPICC' },
  { label: 'Challenger Sale', value: 'Challenger Sale' },
  { label: 'Solution Selling', value: 'Solution Selling' },
];
const FRAMEWORK_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

type FwSubStep = 'select' | 'prompt' | 'customize';

interface FwComponent { key: string; label: string; placeholder: string }

const FW_DETAILS: Partial<Record<FrameworkType, FwComponent[]>> = {
  BANT: [
    { key: 'B', label: 'Budget',    placeholder: 'Ex: budget aprovado acima de R$5k/mês' },
    { key: 'A', label: 'Authority', placeholder: 'Ex: confirmar que fala com o decisor final' },
    { key: 'N', label: 'Need',      placeholder: 'Ex: identificar ao menos 2 dores críticas' },
    { key: 'T', label: 'Timeline',  placeholder: 'Ex: decisão em até 30 dias' },
  ],
  SPICED: [
    { key: 'S',  label: 'Situation',      placeholder: 'Ex: entender o contexto atual da operação' },
    { key: 'P',  label: 'Pain',           placeholder: 'Ex: identificar a dor principal de negócio' },
    { key: 'I',  label: 'Impact',         placeholder: 'Ex: quantificar o impacto financeiro do problema' },
    { key: 'CE', label: 'Critical Event', placeholder: 'Ex: prazo ou evento que força a decisão' },
    { key: 'D',  label: 'Decision',       placeholder: 'Ex: mapear quem decide e os critérios de compra' },
  ],
  SPIN: [
    { key: 'S', label: 'Situation',   placeholder: 'Ex: levantar contexto atual do prospect' },
    { key: 'P', label: 'Problem',     placeholder: 'Ex: identificar problemas explícitos e implícitos' },
    { key: 'I', label: 'Implication', placeholder: 'Ex: explorar consequências do problema' },
    { key: 'N', label: 'Need-Payoff', placeholder: 'Ex: fazer o prospect articular o valor da solução' },
  ],
  MEDDIC: [
    { key: 'M',  label: 'Metrics',           placeholder: 'Ex: ROI esperado ou redução de custo' },
    { key: 'E',  label: 'Economic Buyer',    placeholder: 'Ex: quem tem autoridade de compra' },
    { key: 'D1', label: 'Decision Criteria', placeholder: 'Ex: critérios técnicos e de negócio' },
    { key: 'D2', label: 'Decision Process',  placeholder: 'Ex: etapas e aprovações necessárias' },
    { key: 'I',  label: 'Identify Pain',     placeholder: 'Ex: dor crítica que justifica investimento' },
    { key: 'C',  label: 'Champion',          placeholder: 'Ex: quem vai defender a solução internamente' },
  ],
  MEDDPICC: [
    { key: 'M',  label: 'Metrics',           placeholder: 'Ex: ROI esperado ou redução de custo' },
    { key: 'E',  label: 'Economic Buyer',    placeholder: 'Ex: quem tem autoridade de compra' },
    { key: 'D1', label: 'Decision Criteria', placeholder: 'Ex: critérios técnicos e de negócio' },
    { key: 'D2', label: 'Decision Process',  placeholder: 'Ex: etapas e aprovações necessárias' },
    { key: 'P',  label: 'Paper Process',     placeholder: 'Ex: processo de contrato e jurídico' },
    { key: 'I',  label: 'Identify Pain',     placeholder: 'Ex: dor crítica que justifica investimento' },
    { key: 'C1', label: 'Champion',          placeholder: 'Ex: quem vai defender a solução internamente' },
    { key: 'C2', label: 'Competition',       placeholder: 'Ex: concorrentes e como nos diferenciamos' },
  ],
  'Challenger Sale': [
    { key: 'T1', label: 'Teach',        placeholder: 'Ex: insight que o prospect não conhecia sobre seu negócio' },
    { key: 'T2', label: 'Tailor',       placeholder: 'Ex: adaptar mensagem ao perfil do decisor' },
    { key: 'T3', label: 'Take Control', placeholder: 'Ex: conduzir conversa e não recuar em objeções de preço' },
  ],
  'Solution Selling': [
    { key: 'P1', label: 'Pain',    placeholder: 'Ex: descobrir e amplificar dor latente do prospect' },
    { key: 'P2', label: 'Power',   placeholder: 'Ex: conectar-se com quem tem autoridade de decisão' },
    { key: 'V1', label: 'Vision',  placeholder: 'Ex: construir visão compartilhada da solução ideal' },
    { key: 'V2', label: 'Value',   placeholder: 'Ex: quantificar valor específico para este cliente' },
    { key: 'C',  label: 'Control', placeholder: 'Ex: definir próximos passos e manter controle do processo' },
  ],
};

const LOADING_MSGS = [
  'Analisando estrutura da call...',
  'Identificando momentos-chave...',
  'Calculando scores...',
  'Gerando recomendações...',
];

const FEATURES = [
  { icon: BarChart2, label: 'Score + badge' },
  { icon: Target, label: 'Framework de vendas' },
  { icon: Zap, label: 'Próximas ações' },
  { icon: Database, label: 'Dados para CRM' },
];

// ─── Animation ─────────────────────────────────────────────────────────────────

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

const slideVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? 72 : -72,
  }),
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.44, ease: EASE },
  },
  exit: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? -72 : 72,
    transition: { duration: 0.32, ease: EASE },
  }),
};

// ─── Shared sub-components ─────────────────────────────────────────────────────

function KbdHint({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center h-5 px-1.5 rounded border border-muted-foreground/25 bg-muted/60 text-[10px] font-mono text-muted-foreground/60 leading-none">
      {label}
    </span>
  );
}

function StepQuestion({ n, question, hint }: { n: number; question: string; hint?: string }) {
  return (
    <div className="mb-7">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-md bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
          <span className="text-primary text-[11px] font-bold">{n}</span>
        </div>
        <span className="text-xs text-muted-foreground/70">
          pressione <KbdHint label="Enter ↵" /> para continuar
        </span>
      </div>
      <h2 className="text-[26px] font-medium text-foreground leading-snug tracking-tight">{question}</h2>
      {hint && <p className="text-sm text-muted-foreground mt-1.5">{hint}</p>}
    </div>
  );
}

function OkBtn({
  onClick,
  disabled,
  label = 'OK',
}: {
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.03 } : {}}
      whileTap={!disabled ? { scale: 0.97 } : {}}
      className="flex items-center gap-2 h-10 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
    >
      {label}
      <KbdHint label="↵" />
    </motion.button>
  );
}

function ChoiceBtn({
  keyLabel,
  label,
  selected,
  onClick,
  delay = 0,
}: {
  keyLabel: string;
  label: string;
  selected: boolean;
  onClick: () => void;
  delay?: number;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.28, ease: EASE }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all duration-150 ${
        selected
          ? 'border-primary bg-primary/10 text-foreground'
          : 'border-border bg-muted/20 text-foreground hover:border-muted-foreground/50 hover:bg-muted/40'
      }`}
    >
      <span
        className={`w-7 h-7 rounded-lg border flex items-center justify-center text-[11px] font-bold shrink-0 transition-all duration-150 ${
          selected
            ? 'border-primary bg-primary/20 text-primary'
            : 'border-muted-foreground/25 bg-muted/50 text-muted-foreground'
        }`}
      >
        {keyLabel}
      </span>
      <span className="text-sm font-medium leading-tight">{label}</span>
    </motion.button>
  );
}

// ─── Loading state ─────────────────────────────────────────────────────────────

function AnalyzingView() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % LOADING_MSGS.length), 2500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center gap-7">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-2 border-primary/15" />
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-primary border-b-transparent border-l-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="absolute inset-2.5 rounded-full border-2 border-primary/50 border-t-transparent border-r-transparent"
          animate={{ rotate: -360 }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'linear' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="w-2 h-2 rounded-full bg-primary"
            animate={{ scale: [1, 1.4, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </div>
      <div className="text-center space-y-2">
        <AnimatePresence mode="wait">
          <motion.p
            key={idx}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="text-base font-medium text-foreground"
          >
            {LOADING_MSGS[idx]}
          </motion.p>
        </AnimatePresence>
        <p className="text-sm text-muted-foreground">Análise completa em segundos...</p>
        <div className="flex gap-1.5 justify-center pt-1">
          {LOADING_MSGS.map((_, i) => (
            <motion.div
              key={i}
              animate={
                i === idx
                  ? { width: 20, backgroundColor: 'rgb(var(--primary) / 1)' }
                  : i < idx
                  ? { width: 8, backgroundColor: 'rgb(var(--primary) / 0.4)' }
                  : { width: 8, backgroundColor: 'rgb(var(--border) / 1)' }
              }
              className="h-1 rounded-full"
              transition={{ duration: 0.35 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Framework document upload ─────────────────────────────────────────────────

function FrameworkUpload({
  value,
  onChange,
  disabled,
}: {
  value: SalesFramework;
  onChange: (fw: SalesFramework) => void;
  disabled: boolean;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isActive = value.type === 'document';

  const handleFile = async (file: File) => {
    setUploadError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      setLoading(true);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/extract-text', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) { setUploadError(data.error ?? 'Erro ao extrair PDF.'); return; }
        setFileName(file.name);
        onChange({ type: 'document', document: data.text });
      } catch {
        setUploadError('Erro de conexão ao processar o PDF.');
      } finally {
        setLoading(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFileName(file.name);
        onChange({ type: 'document', document: e.target?.result as string });
      };
      reader.readAsText(file, 'utf-8');
    }
  };

  const clear = () => {
    setFileName(null);
    setUploadError(null);
    onChange({ type: 'none' });
  };

  return (
    <div className={disabled ? 'opacity-35 pointer-events-none' : ''}>
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="fw-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-3 h-16 px-4 rounded-xl border border-border bg-muted/20"
          >
            <div className="w-5 h-5 rounded-full border-2 border-primary border-b-transparent animate-spin shrink-0" />
            <span className="text-sm text-muted-foreground">Extraindo texto do arquivo...</span>
          </motion.div>
        ) : isActive ? (
          <motion.div
            key="fw-active"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="flex items-center justify-between h-16 px-4 rounded-xl border border-primary/40 bg-primary/8"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground leading-tight truncate max-w-[260px]">
                  {fileName ?? 'Documento carregado'}
                </p>
                <p className="text-xs text-primary/70 mt-0.5">Playbook pronto para análise</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clear}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ) : (
          <motion.label
            key="fw-idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-4 h-16 px-4 rounded-xl border border-dashed border-border bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20 cursor-pointer transition-all duration-200 group"
          >
            <input
              type="file"
              accept=".txt,.pdf"
              className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
            />
            <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 flex items-center justify-center shrink-0 group-hover:border-muted-foreground/30 transition-colors">
              <Upload className="w-4 h-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Fazer upload do seu playbook</p>
              <p className="text-xs text-muted-foreground/70 mt-0.5">Aceita .txt e .pdf · clique para selecionar</p>
            </div>
          </motion.label>
        )}
      </AnimatePresence>
      {uploadError && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-destructive mt-2 pl-1"
        >
          {uploadError}
        </motion.p>
      )}
    </div>
  );
}

// ─── Welcome slide ─────────────────────────────────────────────────────────────

function WelcomeSlide({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col items-center text-center max-w-[520px] w-full px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="flex items-center gap-2.5 mb-12"
      >
        <div className="w-8 h-8 rounded-xl bg-primary grid place-items-center text-primary-foreground text-sm font-bold shadow-sm">
          S
        </div>
        <span className="text-base font-medium text-foreground tracking-tight">Sales AI</span>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
        className="text-[38px] font-medium text-foreground tracking-tight leading-[1.18] mb-5"
      >
        Cada call tem uma história.{' '}
        <span className="text-muted-foreground">A IA conta a sua.</span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.16, ease: EASE }}
        className="text-base text-muted-foreground leading-relaxed mb-9 max-w-[400px]"
      >
        Faça upload da transcrição e receba análise completa em segundos — score, framework, próximas ações e dados para CRM.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.24, ease: EASE }}
        className="flex flex-col items-center gap-3 mb-10"
      >
        <motion.button
          type="button"
          onClick={onStart}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="h-14 px-12 rounded-full bg-foreground text-background text-base font-semibold hover:bg-foreground/90 transition-colors"
        >
          Começar
        </motion.button>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Leva cerca de 2 minutos</span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.34, ease: EASE }}
        className="flex flex-wrap justify-center gap-2.5"
      >
        {FEATURES.map((f) => (
          <div
            key={f.label}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-muted/30 text-xs text-muted-foreground"
          >
            <f.icon className="w-3 h-3 text-primary shrink-0" />
            {f.label}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function DemoPage() {
  const router = useRouter();

  // step: 0=welcome, 1=transcript, 2=repName, 3=callType, 4=product, 5=framework, 6=analyzing
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);

  const [transcript, setTranscript] = useState('');
  const [context, setContext] = useState<CallContext>({ repName: '', callType: 'SDR' });
  const [framework, setFramework] = useState<SalesFramework>({ type: 'none' });
  const [error, setError] = useState<string | null>(null);

  // Sub-steps inside step 5 (framework)
  const [fwSubStep, setFwSubStep] = useState<FwSubStep>('select');
  const [fwSubDir, setFwSubDir] = useState(1);

  const go = useCallback(
    (next: number) => {
      setDir(next > step ? 1 : -1);
      setStep(next);
    },
    [step],
  );

  const advance = useCallback(() => go(step + 1), [go, step]);

  const back = useCallback(() => {
    if (step === 5) {
      if (fwSubStep === 'customize') {
        setFwSubDir(-1); setFwSubStep('prompt'); return;
      }
      if (fwSubStep === 'prompt') {
        setFwSubDir(-1); setFwSubStep('select');
        setFramework({ type: 'none' }); return;
      }
    }
    if (step > 0) go(step - 1);
  }, [go, step, fwSubStep]);

  const canAdvance = useCallback(() => {
    if (step === 1) return transcript.length > 0;
    if (step === 2) return context.repName.trim().length > 0;
    return true;
  }, [step, transcript, context.repName]);

  // Trigger analysis when reaching step 6
  useEffect(() => {
    if (step !== 6) return;
    const run = async () => {
      setError(null);
      try {
        const fullContext: CallContext = {
          ...context,
          framework: framework.type !== 'none' ? framework : undefined,
        };
        const res = await fetch('/api/demo/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript, context: fullContext }),
        });
        const data: CallAnalysis | { error: string } = await res.json();
        if (!res.ok) {
          setError((data as { error: string }).error ?? 'Erro ao analisar.');
          go(5);
          return;
        }
        const analysis = data as CallAnalysis;
        sessionStorage.setItem(`demo_analysis_${analysis.id}`, JSON.stringify(analysis));
        router.push(`/demo/result?id=${analysis.id}`);
      } catch {
        setError('Erro de conexão. Tente novamente.');
        go(5);
      }
    };
    run();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Reset framework sub-step when leaving step 5
  useEffect(() => {
    if (step !== 5) { setFwSubStep('select'); setFwSubDir(1); }
  }, [step]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (step === 0) {
        if (e.key === 'Enter') { go(1); }
        return;
      }
      if (step === 6) return;

      const activeTag = (document.activeElement as HTMLElement | null)?.tagName ?? '';
      const inTextarea = activeTag === 'TEXTAREA';

      // Enter to advance (not inside textarea)
      if (e.key === 'Enter' && !e.shiftKey && !inTextarea) {
        e.preventDefault();
        if (canAdvance()) advance();
        return;
      }

      // Keyboard shortcuts for call type step
      if (step === 3) {
        const idx = CALL_TYPE_KEYS.findIndex((k) => k.toLowerCase() === e.key.toLowerCase());
        if (idx >= 0) {
          setContext((c) => ({ ...c, callType: CALL_TYPES[idx] }));
          setTimeout(advance, 340);
        }
      }

      // Keyboard shortcuts for framework step
      if (step === 5 && framework.type !== 'document') {
        if (fwSubStep === 'select') {
          const idx = FRAMEWORK_KEYS.findIndex((k) => k.toLowerCase() === e.key.toLowerCase());
          if (idx >= 0) {
            const opt = FRAMEWORK_OPTS[idx];
            if (opt.value === 'none') {
              setFramework({ type: 'none' });
              setTimeout(advance, 340);
            } else {
              setFramework({ type: 'standard', frameworkType: opt.value as FrameworkType, customization: {} });
              setFwSubDir(1);
              setTimeout(() => setFwSubStep('prompt'), 340);
            }
          }
        } else if (fwSubStep === 'prompt') {
          if (e.key.toLowerCase() === 'a') { e.preventDefault(); advance(); }
          if (e.key.toLowerCase() === 'b') { e.preventDefault(); setFwSubDir(1); setFwSubStep('customize'); }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, fwSubStep, canAdvance, advance]);

  const progress = step === 0 ? 0 : step >= 6 ? 100 : Math.round(((step - 1) / TOTAL_FORM_STEPS) * 100);

  const selectedFwIdx = framework.type === 'document'
    ? -1
    : framework.type === 'none'
    ? -1
    : FRAMEWORK_OPTS.findIndex((o) => o.value === framework.frameworkType);

  return (
    <div className="fixed inset-0 bg-background overflow-hidden">

      {/* Progress bar */}
      <AnimatePresence>
        {step > 0 && (
          <motion.div
            key="progress-bar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-0 left-0 right-0 h-[3px] bg-border z-20"
          >
            <motion.div
              className="h-full bg-primary"
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 22 }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Logo top-left */}
      <AnimatePresence>
        {step > 0 && (
          <motion.div
            key="logo"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="absolute top-5 left-6 z-20 flex items-center gap-2 cursor-pointer"
            onClick={() => go(0)}
          >
            <div className="w-6 h-6 rounded-md bg-primary grid place-items-center text-primary-foreground text-xs font-bold">
              S
            </div>
            <span className="text-sm font-medium text-foreground">Sales AI</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Step counter */}
      <AnimatePresence>
        {step >= 1 && step <= 5 && (
          <motion.p
            key="step-counter"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-[26px] left-1/2 -translate-x-1/2 z-20 text-xs text-muted-foreground pointer-events-none"
          >
            {step} <span className="text-muted-foreground/40">de</span> {TOTAL_FORM_STEPS}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Navigation arrows */}
      <AnimatePresence>
        {step >= 1 && step <= 5 && (
          <motion.div
            key="nav-arrows"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-5 right-6 z-20 flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={back}
              disabled={step === 0}
              className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => { if (canAdvance()) advance(); }}
              disabled={!canAdvance()}
              className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg max-w-sm w-full mx-4"
          >
            <p className="text-sm text-destructive text-center">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Slides ── */}
      <AnimatePresence initial={false} mode="wait" custom={dir}>

        {/* 0: Welcome */}
        {step === 0 && (
          <motion.div
            key="s0-welcome"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center"
          >
            <WelcomeSlide onStart={() => go(1)} />
          </motion.div>
        )}

        {/* 1: Transcript */}
        {step === 1 && (
          <motion.div
            key="s1-transcript"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6 py-16 overflow-y-auto"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={1}
                question="Qual é a transcrição da call?"
                hint="Faça upload de um arquivo ou cole o texto abaixo."
              />
              <div className="space-y-4">
                <DropZone onTranscript={setTranscript} />
                <AnimatePresence>
                  {transcript.length > 0 && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-muted-foreground pl-0.5"
                    >
                      {transcript.length.toLocaleString()} caracteres carregados
                    </motion.p>
                  )}
                </AnimatePresence>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground/60">ou cole o texto</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <textarea
                  className="w-full h-28 px-3 py-2.5 text-sm text-foreground bg-muted/40 border border-border rounded-lg outline-none focus:border-foreground/20 focus:ring-1 focus:ring-foreground/5 resize-none placeholder:text-muted-foreground/45 transition-colors"
                  placeholder="Cole a transcrição da call aqui..."
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                />
              </div>
              <div className="mt-6">
                <OkBtn onClick={advance} disabled={transcript.length === 0} />
              </div>
            </div>
          </motion.div>
        )}

        {/* 2: Rep name */}
        {step === 2 && (
          <motion.div
            key="s2-repname"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion n={2} question="Qual é o nome do vendedor?" />
              <input
                autoFocus
                type="text"
                placeholder="Digite o nome aqui..."
                value={context.repName}
                onChange={(e) => setContext((c) => ({ ...c, repName: e.target.value }))}
                className="w-full bg-transparent border-0 border-b-2 border-border focus:border-primary outline-none text-[22px] text-foreground placeholder:text-muted-foreground/35 pb-2 transition-colors duration-200"
              />
              <div className="mt-7">
                <OkBtn onClick={advance} disabled={!context.repName.trim()} />
              </div>
            </div>
          </motion.div>
        )}

        {/* 3: Call type */}
        {step === 3 && (
          <motion.div
            key="s3-calltype"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion n={3} question="Qual é o tipo da call?" hint="Escolha uma opção — ou use as teclas A, B, C, D." />
              <div className="space-y-2.5">
                {CALL_TYPES.map((ct, i) => (
                  <ChoiceBtn
                    key={ct}
                    keyLabel={CALL_TYPE_KEYS[i]}
                    label={ct}
                    selected={context.callType === ct}
                    delay={i * 0.05}
                    onClick={() => {
                      setContext((c) => ({ ...c, callType: ct }));
                      setTimeout(advance, 340);
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* 4: Product (optional) */}
        {step === 4 && (
          <motion.div
            key="s4-product"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={4}
                question="Qual é o produto ou serviço?"
                hint="Opcional — ajuda a IA a contextualizar melhor a análise."
              />
              <input
                autoFocus
                type="text"
                placeholder="Ex: CRM para times de vendas B2B..."
                value={context.product ?? ''}
                onChange={(e) => setContext((c) => ({ ...c, product: e.target.value }))}
                className="w-full bg-transparent border-0 border-b-2 border-border focus:border-primary outline-none text-[22px] text-foreground placeholder:text-muted-foreground/35 pb-2 transition-colors duration-200"
              />
              <div className="flex items-center gap-4 mt-7">
                <OkBtn onClick={advance} />
                <button
                  type="button"
                  onClick={advance}
                  className="text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors"
                >
                  Pular →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 5: Framework (optional) — three sub-steps inside */}
        {step === 5 && (
          <motion.div
            key="s5-framework"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6 py-16 overflow-y-auto"
          >
            <div className="w-full max-w-xl">
              <AnimatePresence mode="wait" custom={fwSubDir}>

                {/* 5a: Select framework or upload */}
                {fwSubStep === 'select' && (
                  <motion.div
                    key="fw-select"
                    custom={fwSubDir}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <StepQuestion
                      n={5}
                      question="Deseja aplicar um framework de vendas?"
                      hint="Faça upload do seu playbook ou selecione um padrão abaixo."
                    />
                    <FrameworkUpload
                      value={framework}
                      onChange={setFramework}
                      disabled={framework.type === 'standard'}
                    />
                    <div className="flex items-center gap-3 my-5">
                      <div className="flex-1 h-px bg-border" />
                      <span className="text-xs text-muted-foreground/50">ou escolha um framework padrão</span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                    <div className={`grid grid-cols-2 gap-2.5 transition-opacity duration-200 ${framework.type === 'document' ? 'opacity-30 pointer-events-none' : ''}`}>
                      {FRAMEWORK_OPTS.map((opt, i) => (
                        <ChoiceBtn
                          key={opt.value}
                          keyLabel={FRAMEWORK_KEYS[i]}
                          label={opt.label}
                          selected={i === selectedFwIdx}
                          delay={i * 0.04}
                          onClick={() => {
                            if (opt.value === 'none') {
                              setFramework({ type: 'none' });
                              setTimeout(advance, 340);
                            } else {
                              setFramework({ type: 'standard', frameworkType: opt.value as FrameworkType, customization: {} });
                              setFwSubDir(1);
                              setTimeout(() => setFwSubStep('prompt'), 340);
                            }
                          }}
                        />
                      ))}
                    </div>
                    <AnimatePresence>
                      {framework.type === 'document' && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.25, ease: EASE }}
                          className="mt-6"
                        >
                          <OkBtn onClick={advance} label="Analisar com este playbook" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {/* 5b: Prompt — want to customize? */}
                {fwSubStep === 'prompt' && framework.type === 'standard' && (
                  <motion.div
                    key="fw-prompt"
                    custom={fwSubDir}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <StepQuestion
                      n={5}
                      question={`Quer personalizar a análise do ${framework.frameworkType}?`}
                      hint="Você pode detalhar o que espera de cada componente — completamente opcional."
                    />
                    <div className="space-y-2.5">
                      <ChoiceBtn
                        keyLabel="A"
                        label="Não, analisar agora"
                        selected={false}
                        delay={0}
                        onClick={advance}
                      />
                      <ChoiceBtn
                        keyLabel="B"
                        label={`Sim, quero detalhar o ${framework.frameworkType}`}
                        selected={false}
                        delay={0.06}
                        onClick={() => { setFwSubDir(1); setFwSubStep('customize'); }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground/50 mt-4 pl-1">
                      Pressione <KbdHint label="Enter ↵" /> ou <KbdHint label="A" /> para analisar agora
                    </p>
                  </motion.div>
                )}

                {/* 5c: Customize framework components */}
                {fwSubStep === 'customize' && framework.type === 'standard' && (() => {
                  const components = FW_DETAILS[framework.frameworkType as FrameworkType] ?? [];
                  const customization = framework.customization ?? {};
                  const setCustom = (key: string, val: string) =>
                    setFramework({ ...framework, customization: { ...customization, [key]: val } });
                  return (
                    <motion.div
                      key="fw-customize"
                      custom={fwSubDir}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <StepQuestion
                        n={5}
                        question={`Critérios do ${framework.frameworkType}`}
                        hint="Preencha os que quiser — todos são opcionais. Pressione Enter para analisar."
                      />
                      <div className="space-y-3">
                        {components.map((comp, i) => (
                          <motion.div
                            key={comp.key}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05, duration: 0.28, ease: EASE }}
                            className="flex items-start gap-3"
                          >
                            <div className="w-8 h-9 rounded-lg border border-border bg-muted/40 flex items-center justify-center shrink-0 mt-0.5">
                              <span className="text-[10px] font-bold text-muted-foreground">
                                {comp.key.replace(/\d/, '')}
                              </span>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-medium text-muted-foreground mb-1">{comp.label}</p>
                              <input
                                type="text"
                                placeholder={comp.placeholder}
                                value={customization[comp.key] ?? ''}
                                onChange={(e) => setCustom(comp.key, e.target.value)}
                                className="w-full h-9 px-3 text-sm text-foreground bg-muted/30 border border-border rounded-lg outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/10 placeholder:text-muted-foreground/35 transition-colors"
                              />
                            </div>
                          </motion.div>
                        ))}
                      </div>
                      <div className="mt-7">
                        <OkBtn onClick={advance} label="Analisar →" />
                      </div>
                    </motion.div>
                  );
                })()}

              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* 6: Analyzing */}
        {step === 6 && (
          <motion.div
            key="s6-analyzing"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-sm text-center">
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-center gap-2 mb-10"
              >
                <div className="w-6 h-6 rounded-md bg-primary grid place-items-center text-primary-foreground text-xs font-bold">
                  S
                </div>
                <span className="text-sm font-medium text-foreground">Sales AI</span>
              </motion.div>
              <AnalyzingView />
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
