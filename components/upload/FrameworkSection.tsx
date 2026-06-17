'use client';

import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, ChevronDown, X } from 'lucide-react';
import { SalesFramework, FrameworkType } from '@/lib/types';

// ─── Framework definitions ────────────────────────────────────────────────────

interface ComponentDef {
  key: string;
  label: string;
  placeholder: string;
}

const FRAMEWORKS: Record<FrameworkType, { components: ComponentDef[] }> = {
  BANT: {
    components: [
      { key: 'B', label: 'Budget', placeholder: 'Ex: precisa ter budget aprovado acima de R$5k' },
      { key: 'A', label: 'Authority', placeholder: 'Ex: validar se fala com o decisor final' },
      { key: 'N', label: 'Need', placeholder: 'Ex: identificar ao menos 2 dores críticas de negócio' },
      { key: 'T', label: 'Timeline', placeholder: 'Ex: decisão em até 30 dias ou próximo trimestre' },
    ],
  },
  SPICED: {
    components: [
      { key: 'S',  label: 'Situation',      placeholder: 'Ex: entender o contexto atual da operação' },
      { key: 'P',  label: 'Pain',            placeholder: 'Ex: identificar a dor principal que impede crescimento' },
      { key: 'I',  label: 'Impact',          placeholder: 'Ex: quantificar o impacto financeiro do problema' },
      { key: 'CE', label: 'Critical Event',  placeholder: 'Ex: prazo ou evento crítico que força a decisão' },
      { key: 'D',  label: 'Decision',        placeholder: 'Ex: mapear quem decide, critérios e etapas até a compra' },
    ],
  },
  SPIN: {
    components: [
      { key: 'S', label: 'Situation', placeholder: 'Ex: levantar contexto atual do prospect' },
      { key: 'P', label: 'Problem', placeholder: 'Ex: identificar problemas explícitos e implícitos' },
      { key: 'I', label: 'Implication', placeholder: 'Ex: explorar consequências do problema não resolvido' },
      { key: 'N', label: 'Need-Payoff', placeholder: 'Ex: fazer prospect articular o valor da solução' },
    ],
  },
  MEDDIC: {
    components: [
      { key: 'M', label: 'Metrics', placeholder: 'Ex: ROI esperado, redução de custo ou aumento de receita' },
      { key: 'E', label: 'Economic Buyer', placeholder: 'Ex: identificar quem tem autoridade final de compra' },
      { key: 'D1', label: 'Decision Criteria', placeholder: 'Ex: quais critérios técnicos e de negócio guiam a decisão' },
      { key: 'D2', label: 'Decision Process', placeholder: 'Ex: quais etapas e aprovações são necessárias' },
      { key: 'I', label: 'Identify Pain', placeholder: 'Ex: dor crítica que justifica investimento imediato' },
      { key: 'C', label: 'Champion', placeholder: 'Ex: quem internamente vai defender nossa solução' },
    ],
  },
  MEDDPICC: {
    components: [
      { key: 'M', label: 'Metrics', placeholder: 'Ex: ROI esperado, redução de custo ou aumento de receita' },
      { key: 'E', label: 'Economic Buyer', placeholder: 'Ex: identificar quem tem autoridade final de compra' },
      { key: 'D1', label: 'Decision Criteria', placeholder: 'Ex: quais critérios técnicos e de negócio guiam a decisão' },
      { key: 'D2', label: 'Decision Process', placeholder: 'Ex: quais etapas e aprovações são necessárias' },
      { key: 'P', label: 'Paper Process', placeholder: 'Ex: processo de contrato, jurídico e procurement' },
      { key: 'I', label: 'Identify Pain', placeholder: 'Ex: dor crítica que justifica investimento imediato' },
      { key: 'C1', label: 'Champion', placeholder: 'Ex: quem internamente vai defender nossa solução' },
      { key: 'C2', label: 'Competition', placeholder: 'Ex: concorrentes avaliados e como nos diferenciar' },
    ],
  },
  'Challenger Sale': {
    components: [
      { key: 'T1', label: 'Teach', placeholder: 'Ex: ensinar insight que o prospect não conhecia sobre seu negócio' },
      { key: 'T2', label: 'Tailor', placeholder: 'Ex: adaptar mensagem ao perfil e prioridades do decisor' },
      { key: 'T3', label: 'Take Control', placeholder: 'Ex: conduzir conversa e não recuar em objeções de preço' },
    ],
  },
  'Solution Selling': {
    components: [
      { key: 'P1', label: 'Pain', placeholder: 'Ex: descobrir e amplificar dor latente do prospect' },
      { key: 'P2', label: 'Power', placeholder: 'Ex: conectar-se com quem tem autoridade para decidir' },
      { key: 'V1', label: 'Vision', placeholder: 'Ex: construir visão compartilhada da solução ideal' },
      { key: 'V2', label: 'Value', placeholder: 'Ex: quantificar valor específico para este cliente' },
      { key: 'C', label: 'Control', placeholder: 'Ex: definir próximos passos claros e manter controle do processo' },
    ],
  },
};

const FRAMEWORK_OPTIONS: FrameworkType[] = [
  'BANT', 'SPICED', 'SPIN', 'MEDDIC', 'MEDDPICC', 'Challenger Sale', 'Solution Selling',
];

// ─── Props ────────────────────────────────────────────────────────────────────

interface FrameworkSectionProps {
  value: SalesFramework;
  onChange: (fw: SalesFramework) => void;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function DocumentUpload({
  value,
  onChange,
  disabled,
}: {
  value: SalesFramework;
  onChange: (fw: SalesFramework) => void;
  disabled: boolean;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setExtractError(null);
      const ext = file.name.split('.').pop()?.toLowerCase();

      if (ext === 'pdf') {
        setExtracting(true);
        try {
          const fd = new FormData();
          fd.append('file', file);
          const res = await fetch('/api/extract-text', { method: 'POST', body: fd });
          const data = await res.json();
          if (!res.ok) {
            setExtractError(data.error ?? 'Erro ao extrair texto do PDF.');
            return;
          }
          setFileName(file.name);
          onChange({ type: 'document', document: data.text });
        } catch {
          setExtractError('Erro de conexão ao processar o PDF.');
        } finally {
          setExtracting(false);
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setFileName(file.name);
        onChange({ type: 'document', document: text });
      };
      reader.readAsText(file, 'utf-8');
    },
    [onChange]
  );

  const clear = () => {
    setFileName(null);
    onChange({ type: 'none' });
  };

  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Upload do playbook ou documento de metodologia
      </p>
      {extracting ? (
        <div className="flex items-center gap-2.5 px-3 py-2.5 bg-muted border border-border rounded-md">
          <div className="w-4 h-4 rounded-full border-2 border-primary border-b-transparent animate-spin shrink-0" />
          <span className="text-sm text-muted-foreground">Extraindo texto do PDF...</span>
        </div>
      ) : fileName ? (
        <div className="flex items-center justify-between px-3 py-2.5 bg-muted border border-border rounded-md">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm font-medium text-foreground truncate">{fileName}</span>
          </div>
          <button onClick={clear} className="ml-2 text-muted-foreground hover:text-destructive transition-colors shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center h-20 rounded-lg border border-dashed border-border bg-muted hover:border-muted-foreground cursor-pointer transition-colors">
          <input
            type="file"
            accept=".txt,.pdf"
            className="sr-only"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
          <FileText className="w-4 h-4 text-muted-foreground mb-1" />
          <span className="text-xs text-muted-foreground">
            Clique para enviar · .txt · .pdf
          </span>
        </label>
      )}
      {extractError && (
        <p className="text-xs text-destructive mt-1">{extractError}</p>
      )}
    </div>
  );
}

function StandardSelector({
  value,
  onChange,
  disabled,
}: {
  value: SalesFramework;
  onChange: (fw: SalesFramework) => void;
  disabled: boolean;
}) {
  const selected = value.type === 'standard' ? value.frameworkType : undefined;
  const customization = value.type === 'standard' ? (value.customization ?? {}) : {};

  const selectFramework = (fw: FrameworkType) => {
    if (selected === fw) {
      // deselect
      onChange({ type: 'none' });
    } else {
      onChange({ type: 'standard', frameworkType: fw, customization: {} });
    }
  };

  const setCustom = (key: string, val: string) => {
    onChange({
      type: 'standard',
      frameworkType: selected!,
      customization: { ...customization, [key]: val },
    });
  };

  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Selecione um framework padrão
      </p>
      <div className="flex flex-wrap gap-2 mb-3">
        {FRAMEWORK_OPTIONS.map((fw) => (
          <button
            key={fw}
            type="button"
            onClick={() => selectFramework(fw)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all
              ${selected === fw
                ? 'bg-foreground text-background border-foreground'
                : 'bg-card text-muted-foreground border-border hover:border-muted-foreground'
              }`}
          >
            {fw}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            key={selected}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="pt-1 space-y-2">
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-2">
                Critérios por componente <span className="normal-case font-normal">(opcional)</span>
              </p>
              {FRAMEWORKS[selected].components.map((comp) => (
                <div key={comp.key} className="flex items-start gap-2">
                  <span className="w-[88px] shrink-0 text-xs font-medium text-foreground mt-2 leading-none">
                    {comp.key.replace(/\d/, '')} — {comp.label}
                  </span>
                  <input
                    className="flex-1 h-9 px-2.5 text-xs text-foreground bg-muted border border-border rounded-md outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
                    placeholder={comp.placeholder}
                    value={customization[comp.key] ?? ''}
                    onChange={(e) => setCustom(comp.key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FrameworkSection({ value, onChange }: FrameworkSectionProps) {
  const [expanded, setExpanded] = useState(false);

  const hasDocument = value.type === 'document';
  const hasFramework = value.type === 'standard';
  const isActive = hasDocument || hasFramework;

  const handleClear = () => onChange({ type: 'none' });

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center justify-between px-4 py-3.5 bg-card hover:bg-muted transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-2.5">
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">
              Framework de Vendas
              {isActive && (
                <span className="ml-2 text-xs font-normal text-primary">
                  {hasDocument ? '· documento' : `· ${value.frameworkType}`}
                </span>
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              Opcional — ajuda a IA a avaliar segundo seus critérios
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isActive && (
            <span
              className="text-xs text-muted-foreground hover:text-destructive transition-colors px-1"
              onClick={(e) => { e.stopPropagation(); handleClear(); }}
              role="button"
            >
              Limpar
            </span>
          )}
          <motion.div
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </motion.div>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 bg-card border-t border-border space-y-4">
              <DocumentUpload
                value={value}
                onChange={onChange}
                disabled={hasFramework}
              />

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">ou</span>
                <div className="flex-1 h-px bg-border" />
              </div>

              <StandardSelector
                value={value}
                onChange={onChange}
                disabled={hasDocument}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
