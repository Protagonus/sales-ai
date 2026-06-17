'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronUp, ChevronDown, FileText, Upload, X } from 'lucide-react';
import { DropZone } from '@/components/upload/DropZone';
import { CallContext, CallAnalysis, SalesFramework, FrameworkType } from '@/lib/types';
import { logout } from '@/app/actions/auth';

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface WsConfig {
  workspaceName: string;
  hasProduct:    boolean;
  hasMarket:     boolean;
  hasFramework:  boolean;
  hasIcp:        boolean;
  isManager:     boolean;
  repName?:      string; // SDR/Closer autenticado — pula o step de nome
}

// ─── Constants ──────────────────────────────────────────────────────────────────

const CALL_TYPES    = ['SDR', 'Closer', 'CS', 'Renovação'] as const;
const CALL_TYPE_KEYS = ['A', 'B', 'C', 'D'];

const FRAMEWORK_OPTS: Array<{ label: string; value: FrameworkType | 'none' }> = [
  { label: 'Nenhum',          value: 'none'            },
  { label: 'BANT',            value: 'BANT'            },
  { label: 'SPICED',          value: 'SPICED'          },
  { label: 'SPIN',            value: 'SPIN'            },
  { label: 'MEDDIC',          value: 'MEDDIC'          },
  { label: 'MEDDPICC',        value: 'MEDDPICC'        },
  { label: 'Challenger Sale', value: 'Challenger Sale' },
  { label: 'Solution Selling',value: 'Solution Selling'},
];
const FRAMEWORK_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const LOADING_MSGS = [
  'Processando transcrição...',
  'Analisando call com IA...',
  'Extraindo dados de qualificação...',
  'Finalizando análise...',
];

// ─── Animation ──────────────────────────────────────────────────────────────────

const EASE = [0.25, 0.46, 0.45, 0.94] as const;

const slideVariants = {
  enter: (dir: number) => ({ opacity: 0, y: dir >= 0 ? 72 : -72 }),
  center: { opacity: 1, y: 0, transition: { duration: 0.44, ease: EASE } },
  exit:   (dir: number) => ({ opacity: 0, y: dir >= 0 ? -72 : 72, transition: { duration: 0.32, ease: EASE } }),
};

// ─── Sub-components ──────────────────────────────────────────────────────────────

function KbdHint({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center h-5 px-1.5 rounded border border-muted-foreground/25 bg-muted/60 text-[10px] font-mono text-muted-foreground/60 leading-none">
      {label}
    </span>
  );
}

function StepQuestion({ n, total, question, hint }: { n: number; total: number; question: string; hint?: string }) {
  return (
    <div className="mb-7">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-md bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
          <span className="text-primary text-[11px] font-bold">{n}</span>
        </div>
        <span className="text-xs text-muted-foreground/70">
          {n} de {total} · pressione <KbdHint label="Enter ↵" /> para continuar
        </span>
      </div>
      <h2 className="text-[26px] font-medium text-foreground leading-snug tracking-tight">{question}</h2>
      {hint && <p className="text-sm text-muted-foreground mt-1.5">{hint}</p>}
    </div>
  );
}

function OkBtn({ onClick, disabled, label = 'OK' }: { onClick?: () => void; disabled?: boolean; label?: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={!disabled ? { scale: 1.03 } : {}}
      whileTap={!disabled ? { scale: 0.97 } : {}}
      className="flex items-center gap-2 h-10 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-opacity"
    >
      {label} <KbdHint label="↵" />
    </motion.button>
  );
}

function ChoiceBtn({
  keyLabel, label, selected, onClick, delay = 0,
}: {
  keyLabel: string; label: string; selected: boolean; onClick: () => void; delay?: number;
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
      <span className={`w-7 h-7 rounded-lg border flex items-center justify-center text-[11px] font-bold shrink-0 transition-all duration-150 ${
        selected
          ? 'border-primary bg-primary/20 text-primary'
          : 'border-muted-foreground/25 bg-muted/50 text-muted-foreground'
      }`}>
        {keyLabel}
      </span>
      <span className="text-sm font-medium leading-tight">{label}</span>
    </motion.button>
  );
}

// ─── Framework document upload ────────────────────────────────────────────────

function FrameworkUpload({
  value, onChange, disabled,
}: {
  value: SalesFramework;
  onChange: (fw: SalesFramework) => void;
  disabled: boolean;
}) {
  const [fileName, setFileName]       = useState<string | null>(null);
  const [loading, setLoading]         = useState(false);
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
        const res  = await fetch('/api/extract-text', { method: 'POST', body: fd });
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

  const clear = () => { setFileName(null); setUploadError(null); onChange({ type: 'none' }); };

  return (
    <div className={disabled ? 'opacity-35 pointer-events-none' : ''}>
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="fw-loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-3 h-16 px-4 rounded-xl border border-border bg-muted/20">
            <div className="w-5 h-5 rounded-full border-2 border-primary border-b-transparent animate-spin shrink-0" />
            <span className="text-sm text-muted-foreground">Extraindo texto do arquivo...</span>
          </motion.div>
        ) : isActive ? (
          <motion.div key="fw-active" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="flex items-center justify-between h-16 px-4 rounded-xl border border-primary/40 bg-primary/8">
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
            <button type="button" onClick={clear}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ) : (
          <motion.label key="fw-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-4 h-16 px-4 rounded-xl border border-dashed border-border bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20 cursor-pointer transition-all duration-200 group">
            <input type="file" accept=".txt,.pdf" className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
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
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
          className="text-xs text-destructive mt-2 pl-1">
          {uploadError}
        </motion.p>
      )}
    </div>
  );
}

function AnalyzingView() {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % LOADING_MSGS.length), 2200);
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
                  ? { width: 20, backgroundColor: 'var(--primary)' }
                  : i < idx
                  ? { width: 8,  backgroundColor: 'color-mix(in srgb, var(--primary) 40%, transparent)' }
                  : { width: 8,  backgroundColor: 'var(--border)' }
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

// ─── Main ────────────────────────────────────────────────────────────────────────

export function NewAnalysisForm({ wsConfig }: { wsConfig: WsConfig }) {
  const router = useRouter();

  // SDR/Closer com nome na conta pula o step de nome
  const skipRepName = !!wsConfig.repName;

  // Calcula quais steps vão aparecer
  // Sempre: 1=transcript, (2=repName se não pular), 3=callType
  // Condicionais: product (se !hasProduct), framework (se !hasFramework)
  const steps = ['transcript'];
  if (!skipRepName) steps.push('repName');
  steps.push('callType');
  if (!wsConfig.hasProduct) steps.push('product');
  if (!wsConfig.hasFramework) steps.push('framework');
  const TOTAL = steps.length;

  const [stepIdx, setStepIdx] = useState(0); // índice em `steps`
  const [dir, setDir]         = useState(1);

  const [transcript, setTranscript] = useState('');
  const [context, setContext]       = useState<CallContext>({
    repName:  wsConfig.repName ?? '',
    callType: 'SDR',
  });
  const [framework, setFramework]   = useState<SalesFramework>({ type: 'none' });
  const [analyzing, setAnalyzing]   = useState(false);
  const [error, setError]           = useState<string | null>(null);

  const currentStep = steps[stepIdx];
  const stepN       = stepIdx + 1; // número visível (1-based)

  const go = useCallback((next: number) => {
    setDir(next > stepIdx ? 1 : -1);
    setStepIdx(next);
  }, [stepIdx]);

  const advance = useCallback(() => {
    if (stepIdx < TOTAL - 1) {
      go(stepIdx + 1);
    } else {
      // último step → analisar
      runAnalysis();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, TOTAL]);

  const back = useCallback(() => {
    if (stepIdx > 0) go(stepIdx - 1);
    else router.push('/');
  }, [stepIdx, go, router]);

  const canAdvance = useCallback(() => {
    if (currentStep === 'transcript') return transcript.length > 0;
    if (currentStep === 'repName')    return context.repName.trim().length > 0;
    return true;
  }, [currentStep, transcript, context.repName]);

  // Keyboard shortcuts
  useEffect(() => {
    if (analyzing) return;
    const handler = (e: KeyboardEvent) => {
      const inTextarea = (document.activeElement as HTMLElement | null)?.tagName === 'TEXTAREA';

      if (e.key === 'Enter' && !e.shiftKey && !inTextarea) {
        e.preventDefault();
        if (canAdvance()) advance();
        return;
      }

      if (currentStep === 'callType') {
        const idx = CALL_TYPE_KEYS.findIndex(k => k.toLowerCase() === e.key.toLowerCase());
        if (idx >= 0) {
          setContext(c => ({ ...c, callType: CALL_TYPES[idx] }));
          setTimeout(advance, 340);
        }
      }

      if (currentStep === 'framework') {
        const idx = FRAMEWORK_KEYS.findIndex(k => k.toLowerCase() === e.key.toLowerCase());
        if (idx >= 0) {
          const opt = FRAMEWORK_OPTS[idx];
          if (opt.value === 'none') {
            setFramework({ type: 'none' });
            setTimeout(advance, 340);
          } else {
            setFramework({ type: 'standard', frameworkType: opt.value as FrameworkType, customization: {} });
            setTimeout(advance, 340);
          }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [analyzing, canAdvance, advance, currentStep]);

  async function runAnalysis() {
    setAnalyzing(true);
    setError(null);
    try {
      const fullContext: CallContext = {
        ...context,
        framework: framework.type !== 'none' ? framework : undefined,
      };
      const res = await fetch('/api/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ transcript, context: fullContext }),
      });

      if (!res.body) throw new Error('Sem resposta do servidor.');

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let doneAnalysis: CallAnalysis | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';
        for (const block of parts) {
          let eventType = 'message';
          let dataStr   = '';
          for (const line of block.split('\n')) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            else if (line.startsWith('data: ')) dataStr = line.slice(6);
          }
          if (!dataStr) continue;
          const payload = JSON.parse(dataStr);
          if (eventType === 'error') { setError(payload.message ?? 'Erro ao analisar.'); setAnalyzing(false); return; }
          if (eventType === 'done')  { doneAnalysis = payload as CallAnalysis; }
        }
      }

      if (doneAnalysis) {
        sessionStorage.setItem(`analysis_${doneAnalysis.id}`, JSON.stringify(doneAnalysis));
        router.push(`/analysis/${doneAnalysis.id}`);
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
      setAnalyzing(false);
    }
  }

  const progress = analyzing ? 100 : Math.round((stepIdx / TOTAL) * 100);

  return (
    <div className="fixed inset-0 bg-background overflow-hidden">

      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-border z-20">
        <motion.div
          className="h-full bg-primary"
          animate={{ width: `${progress}%` }}
          transition={{ type: 'spring', stiffness: 90, damping: 22 }}
        />
      </div>

      {/* Navbar */}
      <nav className="absolute top-0 left-0 right-0 h-14 flex items-center px-6 z-20 mt-[3px]">
        <button
          onClick={back}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors bg-transparent border-none cursor-pointer"
        >
          <ArrowLeft size={14} />
          {stepIdx === 0 ? 'Início' : 'Voltar'}
        </button>

        <div className="flex-1 flex justify-center">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary grid place-items-center text-primary-foreground text-xs font-bold">S</div>
            <span className="text-sm font-medium text-foreground">Sales AI</span>
            <span className="text-sm text-muted-foreground">· {wsConfig.workspaceName}</span>
          </div>
        </div>

        <button
          onClick={async () => { await logout(); }}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors bg-transparent border-none cursor-pointer"
        >
          Sair
        </button>
      </nav>

      {/* Step counter */}
      {!analyzing && (
        <p className="absolute bottom-[26px] left-1/2 -translate-x-1/2 z-20 text-xs text-muted-foreground pointer-events-none">
          {stepN} <span className="text-muted-foreground/40">de</span> {TOTAL}
        </p>
      )}

      {/* Navigation arrows */}
      {!analyzing && (
        <div className="absolute bottom-5 right-6 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={back}
            className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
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
        </div>
      )}

      {/* Error toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg max-w-sm w-full"
          >
            <p className="text-sm text-destructive text-center">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Slides ── */}
      <AnimatePresence initial={false} mode="wait" custom={dir}>

        {/* Analyzing */}
        {analyzing && (
          <motion.div
            key="analyzing"
            custom={1}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-sm text-center">
              <AnalyzingView />
            </div>
          </motion.div>
        )}

        {/* 1 — Transcript */}
        {!analyzing && currentStep === 'transcript' && (
          <motion.div
            key="transcript"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6 py-20 overflow-y-auto"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={stepN} total={TOTAL}
                question="Qual é a transcrição da call?"
                hint="Faça upload de um arquivo ou cole o texto abaixo."
              />
              <div className="space-y-4">
                <DropZone onTranscript={setTranscript} />
                <AnimatePresence>
                  {transcript.length > 0 && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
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
                  onChange={e => setTranscript(e.target.value)}
                />
              </div>
              <div className="mt-6">
                <OkBtn onClick={advance} disabled={transcript.length === 0} />
              </div>
            </div>
          </motion.div>
        )}

        {/* 2 — Rep name */}
        {!analyzing && currentStep === 'repName' && (
          <motion.div
            key="repName"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion n={stepN} total={TOTAL} question="Qual é o nome do vendedor?" />
              <input
                autoFocus
                type="text"
                placeholder="Digite o nome aqui..."
                value={context.repName}
                onChange={e => setContext(c => ({ ...c, repName: e.target.value }))}
                className="w-full bg-transparent border-0 border-b-2 border-border focus:border-primary outline-none text-[22px] text-foreground placeholder:text-muted-foreground/35 pb-2 transition-colors duration-200"
              />
              <div className="mt-7">
                <OkBtn onClick={advance} disabled={!context.repName.trim()} />
              </div>
            </div>
          </motion.div>
        )}

        {/* 3 — Call type */}
        {!analyzing && currentStep === 'callType' && (
          <motion.div
            key="callType"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={stepN} total={TOTAL}
                question="Qual é o tipo da call?"
                hint="Escolha uma opção — ou use as teclas A, B, C, D."
              />
              <div className="space-y-2.5">
                {CALL_TYPES.map((ct, i) => (
                  <ChoiceBtn
                    key={ct}
                    keyLabel={CALL_TYPE_KEYS[i]}
                    label={ct}
                    selected={context.callType === ct}
                    delay={i * 0.05}
                    onClick={() => {
                      setContext(c => ({ ...c, callType: ct }));
                      setTimeout(advance, 340);
                    }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* 4 — Product (condicional) */}
        {!analyzing && currentStep === 'product' && (
          <motion.div
            key="product"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={stepN} total={TOTAL}
                question="Qual é o produto ou serviço?"
                hint="Opcional — ajuda a IA a contextualizar melhor a análise."
              />
              <input
                autoFocus
                type="text"
                placeholder="Ex: CRM para times de vendas B2B..."
                value={context.product ?? ''}
                onChange={e => setContext(c => ({ ...c, product: e.target.value }))}
                className="w-full bg-transparent border-0 border-b-2 border-border focus:border-primary outline-none text-[22px] text-foreground placeholder:text-muted-foreground/35 pb-2 transition-colors duration-200"
              />
              <div className="flex items-center gap-4 mt-7">
                <OkBtn onClick={advance} />
                <button type="button" onClick={advance} className="text-sm text-muted-foreground/60 hover:text-muted-foreground transition-colors">
                  Pular →
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 5 — Framework (condicional) */}
        {!analyzing && currentStep === 'framework' && (
          <motion.div
            key="framework"
            custom={dir}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-6 py-20 overflow-y-auto"
          >
            <div className="w-full max-w-xl">
              <StepQuestion
                n={stepN} total={TOTAL}
                question="Deseja aplicar um framework de vendas?"
                hint="Faça upload do seu playbook ou escolha um framework padrão abaixo."
              />

              {/* Upload de documento próprio */}
              <FrameworkUpload
                value={framework}
                onChange={setFramework}
                disabled={framework.type === 'standard'}
              />

              <div className={`transition-opacity duration-200 ${framework.type === 'document' ? 'opacity-30 pointer-events-none' : ''}`}>
                <div className="flex items-center gap-3 my-5">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground/50">ou escolha um framework padrão</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {FRAMEWORK_OPTS.map((opt, i) => (
                    <ChoiceBtn
                      key={opt.value}
                      keyLabel={FRAMEWORK_KEYS[i]}
                      label={opt.label}
                      selected={
                        opt.value === 'none'
                          ? framework.type === 'none'
                          : framework.type === 'standard' && framework.frameworkType === opt.value
                      }
                      delay={i * 0.04}
                      onClick={() => {
                        if (opt.value === 'none') {
                          setFramework({ type: 'none' });
                        } else {
                          setFramework({ type: 'standard', frameworkType: opt.value as FrameworkType, customization: {} });
                        }
                        setTimeout(advance, 340);
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Botão de confirmar quando upload de documento */}
              <AnimatePresence>
                {framework.type === 'document' && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25, ease: EASE }}
                    className="mt-6"
                  >
                    <OkBtn onClick={advance} label="Analisar com este playbook" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
