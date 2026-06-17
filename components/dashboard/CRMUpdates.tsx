'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check } from 'lucide-react';
import { CRMUpdate } from '@/lib/types';

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="p-1 text-muted-foreground hover:text-foreground transition-colors rounded"
      title="Copiar"
    >
      {copied
        ? <Check className="w-3.5 h-3.5 text-score-good" />
        : <Copy className="w-3.5 h-3.5" />
      }
    </button>
  );
}

export function CRMUpdates({ updates }: { updates: CRMUpdate[] }) {
  if (updates.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-4">
        Atualizações de CRM
      </p>

      <motion.div
        className="bg-card rounded-xl border border-border overflow-hidden"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <div className="divide-y divide-border">
          {updates.map((item, i) => (
            <motion.div
              key={i}
              className="px-5 py-3.5 flex items-start gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, delay: i * 0.05 }}
            >
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground mb-0.5">
                  {item.campo}
                </p>
                <p className="text-[14px] text-foreground font-medium mb-1">{item.valor}</p>
                {item.fonte && (
                  <p className="text-[12px] italic text-muted-foreground truncate">
                    &ldquo;{item.fonte}&rdquo;
                  </p>
                )}
              </div>
              <CopyButton text={item.valor} />
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
