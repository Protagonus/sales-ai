'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CallContext, CallType, ICPCriteria } from '@/lib/types';
import { Select } from '@/components/ui/select';
import { REVENUE_OPTIONS } from '@/lib/icp-options';

interface ContextFormProps {
  value:        CallContext;
  onChange:     (ctx: CallContext) => void;
  hideProduct?: boolean;
  hideMarket?:  boolean;
  hideIcp?:     boolean;
}

const callTypes: CallType[] = ['SDR', 'Closer', 'CS', 'Renovação'];

export function ContextForm({ value, onChange, hideProduct, hideMarket, hideIcp }: ContextFormProps) {
  const [icpExpanded, setIcpExpanded] = useState(false);

  const set = (field: keyof CallContext) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => onChange({ ...value, [field]: e.target.value });

  const setIcp = (field: keyof ICPCriteria) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => onChange({ ...value, icp: { ...value.icp, [field]: e.target.value } });

  const hasIcp = Object.values(value.icp ?? {}).some((v) => v && v.length > 0);

  const inputClass =
    'w-full h-10 px-3 text-sm text-foreground bg-muted border border-border rounded-md outline-none focus:border-foreground/25 focus:ring-2 focus:ring-foreground/5 transition-all placeholder:text-muted-foreground';

  const labelClass = 'text-xs font-medium text-muted-foreground mb-1 block';

  return (
    <div className="space-y-3">

      {/* Basic fields */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Nome do vendedor *</label>
          <input
            className={inputClass}
            placeholder="Ex: João Silva"
            value={value.repName}
            onChange={set('repName')}
          />
        </div>
        <div>
          <label className={labelClass}>Tipo de call *</label>
          <select
            className={inputClass}
            value={value.callType}
            onChange={set('callType')}
          >
            {callTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {(!hideProduct || !hideMarket) && (
        <div className="grid grid-cols-2 gap-3">
          {!hideProduct && (
            <div>
              <label className={labelClass}>Produto/Serviço</label>
              <input
                className={inputClass}
                placeholder="Opcional"
                value={value.product ?? ''}
                onChange={set('product')}
              />
            </div>
          )}
          {!hideMarket && (
            <div>
              <label className={labelClass}>Mercado-alvo</label>
              <input
                className={inputClass}
                placeholder="Opcional"
                value={value.market ?? ''}
                onChange={set('market')}
              />
            </div>
          )}
        </div>
      )}

      {/* ICP — collapsible (oculto se já configurado no workspace) */}
      {!hideIcp && <div className="border border-border rounded-lg overflow-hidden">
        <button
          type="button"
          className="w-full flex items-center justify-between px-4 py-3.5 bg-card hover:bg-muted transition-colors"
          onClick={() => setIcpExpanded((v) => !v)}
        >
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">
              Perfil de ICP
              {hasIcp && (
                <span className="ml-2 text-xs font-normal text-primary">· preenchido</span>
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              Opcional — define o fit ideal do lead
            </p>
          </div>
          <motion.div
            animate={{ rotate: icpExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </motion.div>
        </button>

        <AnimatePresence initial={false}>
          {icpExpanded && (
            <motion.div
              key="icp-body"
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
                    <input
                      className={inputClass}
                      placeholder="Ex: B2B SaaS"
                      value={value.icp?.segment ?? ''}
                      onChange={setIcp('segment')}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Faturamento anual</label>
                    <Select
                      value={value.icp?.revenue ?? ''}
                      onChange={(v) => onChange({ ...value, icp: { ...value.icp, revenue: v } })}
                      options={REVENUE_OPTIONS}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Cargo do decisor</label>
                    <input
                      className={inputClass}
                      placeholder="Ex: VP Sales"
                      value={value.icp?.decisionMaker ?? ''}
                      onChange={setIcp('decisionMaker')}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Budget mínimo</label>
                    <input
                      className={inputClass}
                      placeholder="Ex: R$3k/mês"
                      value={value.icp?.minBudget ?? ''}
                      onChange={setIcp('minBudget')}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Outros critérios</label>
                  <input
                    className={inputClass}
                    placeholder="Outros critérios relevantes"
                    value={value.icp?.other ?? ''}
                    onChange={setIcp('other')}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>}

    </div>
  );
}
