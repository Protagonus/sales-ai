'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
}

interface Rect { top: number; left: number; width: number }

export function Select({ value, onChange, options, placeholder = 'Selecione...', className = '' }: SelectProps) {
  const [open, setOpen]       = useState(false);
  const [rect, setRect]       = useState<Rect | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const buttonRef  = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  // Mede a posição do botão de forma síncrona antes do paint
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    setRect({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX, width: r.width });
  }, [open]);

  // Fecha ao clicar fora
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (!buttonRef.current?.contains(t) && !dropdownRef.current?.contains(t)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Recalcula ao rolar/redimensionar enquanto aberto
  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (!buttonRef.current) return;
      const r = buttonRef.current.getBoundingClientRect();
      setRect({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX, width: r.width });
    };
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [open]);

  const portal = typeof window !== 'undefined'
    ? createPortal(
        <AnimatePresence>
          {open && rect && (
            <motion.div
              ref={dropdownRef}
              key="select-dropdown"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              style={{ position: 'absolute', top: rect.top, left: rect.left, width: rect.width, zIndex: 9999 }}
              className="bg-card border border-border rounded-lg shadow-xl shadow-black/30 overflow-hidden"
            >
              {options.map((opt, i) => {
                const isSelected = opt.value === value;
                const isHovered  = hovered === opt.value;
                return (
                  <motion.button
                    key={opt.value}
                    type="button"
                    onMouseEnter={() => setHovered(opt.value)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => { onChange(opt.value); setOpen(false); setHovered(null); }}
                    animate={{
                      backgroundColor: isSelected
                        ? 'rgba(34,197,94,0.12)'
                        : isHovered
                        ? 'rgba(255,255,255,0.07)'
                        : 'rgba(0,0,0,0)',
                      x: isHovered && !isSelected ? 3 : 0,
                    }}
                    transition={{ duration: 0.1 }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm text-left
                      ${isSelected ? 'text-primary font-medium' : 'text-foreground'}
                      ${i !== 0 ? 'border-t border-border/40' : ''}
                    `}
                  >
                    <span className="flex items-center gap-2">
                      <motion.span
                        animate={{ width: isHovered && !isSelected ? 3 : 0, opacity: isHovered && !isSelected ? 1 : 0 }}
                        transition={{ duration: 0.12 }}
                        className="h-3.5 rounded-full bg-primary/60 shrink-0 block"
                      />
                      {opt.label}
                    </span>
                    {isSelected && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
                        <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )
    : null;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full h-10 px-3 flex items-center justify-between gap-2 text-sm bg-muted border rounded-md outline-none transition-all
          ${open ? 'border-foreground/30 ring-2 ring-foreground/5' : 'border-border hover:border-foreground/20'}
        `}
      >
        <span className={selected ? 'text-foreground' : 'text-muted-foreground'}>
          {selected ? selected.label : placeholder}
        </span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2, ease: 'easeOut' }} className="shrink-0">
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
        </motion.div>
      </button>

      {portal}
    </div>
  );
}
