'use client';

import { useState, useTransition } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react';
import { saveWorkspaceConfig } from '@/app/actions/workspace';
import { FrameworkSection } from '@/components/upload/FrameworkSection';
import { SalesFramework, ICPCriteria } from '@/lib/types';
import { Select } from '@/components/ui/select';
import { REVENUE_OPTIONS } from '@/lib/icp-options';

interface WorkspaceConfigFormProps {
  initial: {
    product:         string;
    market:          string;
    sdrFramework:    SalesFramework;
    closerFramework: SalesFramework;
    icp:             ICPCriteria;
  };
}

const inputClass =
  'w-full h-10 px-3 text-sm text-foreground bg-muted border border-border rounded-md outline-none focus:border-foreground/25 focus:ring-2 focus:ring-foreground/5 transition-all placeholder:text-muted-foreground';
const labelClass = 'text-xs font-medium text-muted-foreground mb-1 block';

function SectionHeader({ label, description }: { label: string; description: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-sm font-semibold text-foreground">{label}</h2>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </div>
  );
}

function ICPFields({ value, onChange }: { value: ICPCriteria; onChange: (v: ICPCriteria) => void }) {
  const [expanded, setExpanded] = useState(Object.values(value).some(Boolean));
  const hasIcp = Object.values(value).some((v) => v && v.length > 0);
  const set = (field: keyof ICPCriteria) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      onChange({ ...value, [field]: e.target.value });

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center justify-between px-4 py-3.5 bg-card hover:bg-muted transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="text-left">
          <p className="text-sm font-medium text-foreground">
            Perfil de ICP
            {hasIcp && <span className="ml-2 text-xs font-normal text-primary">· preenchido</span>}
          </p>
          <p className="text-xs text-muted-foreground">Define o perfil ideal de cliente para o workspace</p>
        </div>
        <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-3 bg-card border-t border-border space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Segmento</label>
                  <input className={inputClass} placeholder="Ex: B2B SaaS" value={value.segment ?? ''} onChange={set('segment')} />
                </div>
                <div>
                  <label className={labelClass}>Faturamento anual</label>
                  <Select
                    value={value.revenue ?? ''}
                    onChange={(v) => onChange({ ...value, revenue: v })}
                    options={REVENUE_OPTIONS}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Cargo do decisor</label>
                  <input className={inputClass} placeholder="Ex: VP Sales" value={value.decisionMaker ?? ''} onChange={set('decisionMaker')} />
                </div>
                <div>
                  <label className={labelClass}>Budget mínimo</label>
                  <input className={inputClass} placeholder="Ex: R$3k/mês" value={value.minBudget ?? ''} onChange={set('minBudget')} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Outros critérios</label>
                <input className={inputClass} placeholder="Outros critérios relevantes" value={value.other ?? ''} onChange={set('other')} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PlaybookTab({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: SalesFramework;
  onChange: (v: SalesFramework) => void;
}) {
  const hasPlaybook = value.type !== 'none';
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <div className="px-4 py-3.5 bg-card border-b border-border flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">
            {label}
            {hasPlaybook && <span className="ml-2 text-xs font-normal text-primary">· configurado</span>}
          </p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="px-4 py-4 bg-card">
        <FrameworkSection value={value} onChange={onChange} />
      </div>
    </div>
  );
}

export function WorkspaceConfigForm({ initial }: WorkspaceConfigFormProps) {
  const [product,         setProduct]         = useState(initial.product);
  const [market,          setMarket]          = useState(initial.market);
  const [sdrFramework,    setSdrFramework]    = useState<SalesFramework>(initial.sdrFramework);
  const [closerFramework, setCloserFramework] = useState<SalesFramework>(initial.closerFramework);
  const [icp,             setIcp]             = useState<ICPCriteria>(initial.icp);
  const [status,          setStatus]          = useState<'idle' | 'ok' | 'error'>('idle');
  const [errorMsg,        setErrorMsg]        = useState('');
  const [pending,         startTransition]    = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('idle');
    const fd = new FormData();
    fd.set('product',          product);
    fd.set('market',           market);
    fd.set('sdr_framework',    JSON.stringify(sdrFramework));
    fd.set('closer_framework', JSON.stringify(closerFramework));
    fd.set('icp',              JSON.stringify(icp));
    startTransition(async () => {
      try {
        await saveWorkspaceConfig(fd);
        setStatus('ok');
        setTimeout(() => setStatus('idle'), 3000);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar.');
        setStatus('error');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">

      {/* Geral */}
      <section>
        <SectionHeader
          label="Geral"
          description="Produto e mercado pré-preenchidos em todas as análises do workspace."
        />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Produto / Serviço</label>
            <input
              className={inputClass}
              placeholder="Ex: Plataforma de automação comercial"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Mercado-alvo</label>
            <input
              className={inputClass}
              placeholder="Ex: PMEs B2B com time de vendas"
              value={market}
              onChange={(e) => setMarket(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Playbooks */}
      <section>
        <SectionHeader
          label="Playbooks por Papel"
          description="Configure o framework ou playbook separadamente para SDRs e Closers. A IA usará o playbook correto de acordo com o tipo de call analisada."
        />
        <div className="space-y-3">
          <PlaybookTab
            label="Playbook SDR"
            description="Aplicado em calls de prospecção e qualificação"
            value={sdrFramework}
            onChange={setSdrFramework}
          />
          <PlaybookTab
            label="Playbook Closer"
            description="Aplicado em calls de fechamento e apresentação"
            value={closerFramework}
            onChange={setCloserFramework}
          />
        </div>
      </section>

      {/* ICP */}
      <section>
        <SectionHeader
          label="Perfil de Cliente Ideal (ICP)"
          description="Critérios de qualificação aplicados automaticamente em todas as análises."
        />
        <ICPFields value={icp} onChange={setIcp} />
      </section>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <AnimatePresence mode="wait">
          {status === 'ok' && (
            <motion.div
              key="ok"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-sm text-green-600"
            >
              <CheckCircle2 className="w-4 h-4" />
              Configuração salva
            </motion.div>
          )}
          {status === 'error' && (
            <motion.div
              key="err"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-sm text-destructive"
            >
              <AlertCircle className="w-4 h-4" />
              {errorMsg}
            </motion.div>
          )}
          {status === 'idle' && <span />}
        </AnimatePresence>

        <button
          type="submit"
          disabled={pending}
          className="h-10 px-6 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50 transition-opacity"
        >
          {pending ? 'Salvando…' : 'Salvar configuração'}
        </button>
      </div>

    </form>
  );
}
