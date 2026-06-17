'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { DropZone } from '@/components/upload/DropZone';
import { ContextForm } from '@/components/upload/ContextForm';
import { FrameworkSection } from '@/components/upload/FrameworkSection';
import { CallContext, CallAnalysis, SalesFramework } from '@/lib/types';
import { BarChart2, Target, Zap, Database, ArrowRight, Settings, LogOut } from 'lucide-react';
import { logout } from '@/app/actions/auth';

const LOADING_STEPS = [
  'Processando transcrição...',
  'Analisando call com IA...',
  'Extraindo dados de qualificação e CRM...',
  'Finalizando análise...',
];

const FEATURES = [
  { icon: BarChart2, title: 'Score + badge',      desc: 'Elite, Bom, Em Desenvolvimento ou Crítico.' },
  { icon: Target,   title: 'Framework de vendas', desc: 'BANT, SPICED, SPIN, MEDDIC e outros.' },
  { icon: Zap,      title: 'Próximas ações',      desc: 'Recomendações ordenadas por urgência.' },
  { icon: Database, title: 'Dados para CRM',      desc: 'Campos extraídos da conversa.' },
];

const sidebarVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } };
const EASE = [0.25, 0.46, 0.45, 0.94] as [number, number, number, number];
const sidebarItem = { hidden: { opacity: 0, x: -16 }, visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } };
const formVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const formItem     = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };

function StepHeader({ number, label }: { number: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center text-white text-[10px] font-bold flex-none">
        {number}
      </div>
      <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function LoadingState({ stepIndex }: { stepIndex: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center gap-5 py-8"
    >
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
      <div className="text-center space-y-3">
        <AnimatePresence mode="wait">
          <motion.p
            key={stepIndex}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="text-sm font-medium text-foreground"
          >
            {LOADING_STEPS[stepIndex] ?? LOADING_STEPS[LOADING_STEPS.length - 1]}
          </motion.p>
        </AnimatePresence>
        <div className="flex gap-1.5 justify-center">
          {LOADING_STEPS.map((_, i) => (
            <motion.div
              key={i}
              animate={
                i === stepIndex
                  ? { width: 20, backgroundColor: '#22c55e' }
                  : i < stepIndex
                  ? { width: 8,  backgroundColor: '#86efac' }
                  : { width: 8,  backgroundColor: '#e5e7eb' }
              }
              className="h-1 rounded-full"
              transition={{ duration: 0.35 }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Props ─────────────────────────────────────────────────────────────────────

export interface WsConfig {
  workspaceName: string;
  hasProduct:    boolean;
  hasMarket:     boolean;
  hasFramework:  boolean;
  hasIcp:        boolean;
  isManager:     boolean;
}

interface UploadFormProps {
  wsConfig: WsConfig;
}

// ─── Main ──────────────────────────────────────────────────────────────────────

export function UploadForm({ wsConfig }: UploadFormProps) {
  const router = useRouter();
  const [transcript, setTranscript] = useState('');
  const [context,    setContext]    = useState<CallContext>({ repName: '', callType: 'SDR' });
  const [framework,  setFramework]  = useState<SalesFramework>({ type: 'none' });
  const [loading,    setLoading]    = useState(false);
  const [loadStep,   setLoadStep]   = useState(0);
  const [error,      setError]      = useState<string | null>(null);

  const showFrameworkStep = !wsConfig.hasFramework;

  const canSubmit = transcript.length > 0 && context.repName.trim().length > 0 && !loading;
  const progress  = [transcript.length > 0, context.repName.trim().length > 0].filter(Boolean).length / 2;

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);
    setLoadStep(0);
    try {
      const fullContext: CallContext = {
        ...context,
        framework: framework.type !== 'none' ? framework : undefined,
      };
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript, context: fullContext }),
      });

      if (!res.body) throw new Error('Sem resposta do servidor.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let doneAnalysis: CallAnalysis | null = null;
      let partialCount = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });

        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';

        for (const block of parts) {
          let eventType = 'message';
          let dataStr = '';
          for (const line of block.split('\n')) {
            if (line.startsWith('event: ')) eventType = line.slice(7).trim();
            else if (line.startsWith('data: ')) dataStr = line.slice(6);
          }
          if (!dataStr) continue;
          const payload = JSON.parse(dataStr);

          if (eventType === 'error') {
            setError(payload.message ?? 'Erro ao analisar.');
            return;
          }
          if (eventType === 'progress') {
            setLoadStep(1);
          }
          if (eventType === 'extraction' || eventType === 'structural') {
            partialCount += 1;
            setLoadStep(partialCount >= 2 ? 3 : 2);
          }
          if (eventType === 'done') {
            doneAnalysis = payload as CallAnalysis;
            setLoadStep(3);
          }
        }
      }

      if (doneAnalysis) {
        sessionStorage.setItem(`analysis_${doneAnalysis.id}`, JSON.stringify(doneAnalysis));
        router.push(`/analysis/${doneAnalysis.id}`);
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">

      {/* ── Sidebar ── */}
      <aside className="hidden lg:block w-[400px] flex-none border-r border-border sticky top-0 h-screen overflow-hidden relative">
        <motion.div
          className="absolute -top-28 -left-28 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.18) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -bottom-16 -right-16 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.1) 0%, transparent 70%)' }}
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle, #11182711 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />

        <motion.div
          className="relative z-10 flex flex-col h-full px-9 py-10 overflow-y-auto"
          variants={sidebarVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={sidebarItem} className="flex items-center gap-2.5 mb-9">
            <div className="w-7 h-7 rounded-lg bg-primary grid place-items-center text-white text-sm font-bold">S</div>
            <span className="text-sm font-semibold text-foreground tracking-tight">Sales AI</span>
          </motion.div>

          <motion.div variants={sidebarItem} className="mb-6">
            <h2 className="text-[22px] font-medium tracking-tight leading-snug text-foreground mb-2.5">
              Cada call tem uma história.{' '}
              <span className="text-muted-foreground">A IA conta a sua.</span>
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Faça upload da transcrição e receba análise completa em segundos.
            </p>
          </motion.div>

          <div className="space-y-0.5 flex-1">
            {FEATURES.map((f) => (
              <motion.div
                key={f.title}
                variants={sidebarItem}
                whileHover={{ x: 3 }}
                className="flex items-start gap-3 px-2.5 py-2 rounded-lg hover:bg-foreground/5 transition-colors cursor-default group"
              >
                <div className="w-7 h-7 rounded-lg bg-muted grid place-items-center shrink-0 border border-border group-hover:border-primary/25 group-hover:bg-primary/10 transition-all">
                  <f.icon className="w-3 h-3 text-primary" />
                </div>
                <div className="pt-0.5">
                  <p className="text-xs font-semibold text-foreground leading-tight">{f.title}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div variants={sidebarItem} className="flex items-center justify-between mt-5 pt-5 border-t border-border">
            <div className="flex items-center gap-2">
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                animate={{ opacity: [1, 0.35, 1] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <p className="text-xs text-muted-foreground">{wsConfig.workspaceName}</p>
            </div>
            <div className="flex items-center gap-1">
              {wsConfig.isManager && (
                <a
                  href="/settings"
                  className="w-7 h-7 rounded-lg grid place-items-center hover:bg-muted transition-colors"
                  title="Configurações do workspace"
                >
                  <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                </a>
              )}
              <form action={logout}>
                <button
                  type="submit"
                  className="w-7 h-7 rounded-lg grid place-items-center hover:bg-muted transition-colors"
                  title="Sair"
                >
                  <LogOut className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      </aside>

      {/* ── Form ── */}
      <main className="flex-1 overflow-y-auto">
        <div className="min-h-full flex items-start justify-center px-6 py-12">
          <motion.div
            className="w-full max-w-[520px]"
            variants={formVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={formItem} className="flex items-center justify-between mb-8 lg:hidden">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-primary grid place-items-center text-white text-xs font-bold">S</div>
                <span className="text-sm font-semibold text-foreground">Sales AI</span>
              </div>
              <a href="/" className="text-xs text-muted-foreground hover:text-foreground transition-colors">← Voltar</a>
            </motion.div>

            <motion.div variants={formItem} className="mb-9">
              <h1 className="text-[26px] font-semibold text-foreground tracking-tight mb-1">
                Analisar call de vendas
              </h1>
              <p className="text-sm text-muted-foreground mb-5">
                Preencha as etapas abaixo para receber análise completa
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-primary rounded-full"
                    animate={{ width: `${Math.round(progress * 100)}%` }}
                    initial={{ width: '0%' }}
                    transition={{ type: 'spring', stiffness: 160, damping: 26 }}
                  />
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                  {Math.round(progress * 100)}% pronto
                </span>
              </div>
            </motion.div>

            <div className="space-y-8">

              {/* Step 1 — Transcrição */}
              <motion.div variants={formItem}>
                <StepHeader number={1} label="Transcrição" />
                <div className="space-y-4">
                  <DropZone onTranscript={setTranscript} />
                  <AnimatePresence>
                    {transcript.length > 0 && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-xs text-muted-foreground -mt-1 pl-0.5"
                      >
                        {transcript.length.toLocaleString()} caracteres carregados
                      </motion.p>
                    )}
                  </AnimatePresence>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">ou cole o texto</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <textarea
                    className="w-full h-28 px-3 py-2.5 text-sm text-foreground bg-muted border border-border rounded-lg outline-none focus:border-foreground/25 focus:ring-2 focus:ring-foreground/5 transition-all resize-none placeholder:text-muted-foreground"
                    placeholder="Cole a transcrição da call aqui..."
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                  />
                </div>
              </motion.div>

              {/* Step 2 — Contexto */}
              <motion.div variants={formItem}>
                <StepHeader number={2} label="Contexto da call" />
                <ContextForm
                  value={context}
                  onChange={setContext}
                  hideProduct={wsConfig.hasProduct}
                  hideMarket={wsConfig.hasMarket}
                  hideIcp={wsConfig.hasIcp}
                />
              </motion.div>

              {/* Step 3 — Framework (apenas se não configurado no workspace) */}
              {showFrameworkStep && (
                <motion.div variants={formItem}>
                  <StepHeader number={3} label="Framework de vendas" />
                  <FrameworkSection value={framework} onChange={setFramework} />
                </motion.div>
              )}

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="px-4 py-3 bg-destructive/10 border border-destructive/20 rounded-lg"
                  >
                    <p className="text-sm text-destructive">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div variants={formItem}>
                {loading ? (
                  <LoadingState stepIndex={loadStep} />
                ) : (
                  <motion.button
                    onClick={handleAnalyze}
                    disabled={!canSubmit}
                    className="w-full h-12 rounded-xl text-sm font-semibold text-white bg-primary disabled:opacity-30 flex items-center justify-center gap-2 disabled:cursor-not-allowed relative overflow-hidden"
                    animate={
                      canSubmit
                        ? { boxShadow: ['0 2px 12px rgba(34,197,94,0.25)', '0 4px 28px rgba(34,197,94,0.48)', '0 2px 12px rgba(34,197,94,0.25)'] }
                        : { boxShadow: '0 0px 0px rgba(34,197,94,0)' }
                    }
                    transition={canSubmit ? { duration: 2.5, repeat: Infinity, ease: 'easeInOut' } : {}}
                    whileHover={canSubmit ? { scale: 1.015 } : {}}
                    whileTap={canSubmit ? { scale: 0.975 } : {}}
                  >
                    Analisar call
                    <motion.span
                      animate={canSubmit ? { x: [0, 4, 0] } : {}}
                      transition={canSubmit ? { duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.5 } : {}}
                    >
                      <ArrowRight className="w-4 h-4" />
                    </motion.span>
                  </motion.button>
                )}
              </motion.div>

            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
