'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, CheckCircle2, AlertCircle, Mic } from 'lucide-react';

interface DropZoneProps {
  onTranscript: (text: string) => void;
}

const TEXT_TYPES = ['.txt', '.docx', '.pdf', '.vtt'];
const AUDIO_TYPES = ['.mp3', '.m4a', '.wav', '.webm', '.ogg'];
const AUDIO_EXTS = new Set(['mp3', 'm4a', 'wav', 'webm', 'ogg', 'mp4', 'mpeg', 'mpga', 'flac']);

export function DropZone({ onTranscript }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('Extraindo texto...');
  const [error, setError] = useState<string | null>(null);
  const labelRef = useRef<HTMLLabelElement>(null);
  const [size, setSize] = useState<[number, number]>([500, 192]);

  useEffect(() => {
    const el = labelRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize([Math.round(width), Math.round(height)]);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const readFile = useCallback(
    async (file: File) => {
      setError(null);
      setFileName(null);
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

      if (AUDIO_EXTS.has(ext)) {
        setLoadingMsg('Transcrevendo áudio via Whisper...');
        setLoading(true);
        try {
          const formData = new FormData();
          formData.append('file', file);
          const res = await fetch('/api/transcribe-audio', { method: 'POST', body: formData });
          const data = await res.json();
          if (!res.ok) { setError(data.error ?? 'Erro ao transcrever áudio.'); return; }
          onTranscript(data.text);
          setFileName(file.name);
        } catch {
          setError('Erro de conexão ao transcrever áudio.');
        } finally {
          setLoading(false);
        }
      } else if (ext === 'pdf') {
        setLoadingMsg('Extraindo texto do PDF…');
        setLoading(true);
        try {
          const formData = new FormData();
          formData.append('file', file);
          const res = await fetch('/api/extract-text', { method: 'POST', body: formData });
          const data = await res.json();
          if (!res.ok) { setError(data.error ?? 'Erro ao processar PDF.'); return; }
          onTranscript(data.text);
          setFileName(file.name);
        } catch {
          setError('Erro de conexão ao processar PDF.');
        } finally {
          setLoading(false);
        }
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          onTranscript(e.target?.result as string);
          setFileName(file.name);
        };
        reader.readAsText(file, 'utf-8');
      }
    },
    [onTranscript]
  );

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  }, [readFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
    e.target.value = '';
  }, [readFile]);

  const strokeColor = isDragging ? '#22c55e'
    : fileName ? '#22c55e'
    : error ? '#ef4444'
    : '#d1d5db';

  return (
    <label
      ref={labelRef}
      className={`relative flex flex-col items-center justify-center h-48 rounded-xl cursor-pointer transition-all duration-300 select-none ${
        isDragging ? 'scale-[1.008]' : ''
      }`}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      {/* Background fill */}
      <motion.div
        className="absolute inset-0 rounded-xl"
        animate={{
          backgroundColor: isDragging
            ? 'rgba(34,197,94,0.08)'
            : fileName
            ? 'rgba(34,197,94,0.05)'
            : error
            ? 'rgba(239,68,68,0.05)'
            : 'rgba(255,255,255,0.03)',
        }}
        transition={{ duration: 0.25 }}
      />

      {/* SVG animated dashed border */}
      <svg
        className="absolute inset-0 w-full h-full rounded-xl pointer-events-none"
        viewBox={`0 0 ${size[0]} ${size[1]}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <motion.rect
          x="1" y="1"
          width={size[0] - 2}
          height={size[1] - 2}
          rx="10.5"
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="10 7"
          animate={{
            strokeDashoffset: [0, -51],
            stroke: strokeColor,
          }}
          transition={{
            strokeDashoffset: { duration: 5, repeat: Infinity, ease: 'linear' },
            stroke: { duration: 0.3, ease: 'easeOut' },
          }}
        />
      </svg>

      <input
        type="file"
        accept=".txt,.docx,.pdf,.vtt,.mp3,.m4a,.wav,.webm,.ogg"
        className="sr-only"
        onChange={handleChange}
      />

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex flex-col items-center gap-3 pointer-events-none"
          >
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-primary border-b-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{loadingMsg}</span>
          </motion.div>
        ) : fileName ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="flex flex-col items-center gap-2.5 pointer-events-none"
          >
            <motion.div
              className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.1 }}
            >
              <CheckCircle2 className="w-5 h-5 text-primary" />
            </motion.div>
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">{fileName}</p>
              <p className="text-xs text-primary/70 mt-0.5">Arquivo carregado · clique para substituir</p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3 pointer-events-none"
          >
            <motion.div
              className="w-11 h-11 rounded-full flex items-center justify-center"
              animate={{
                backgroundColor: isDragging ? 'rgba(34,197,94,0.15)' : 'rgba(107,114,128,0.08)',
                scale: isDragging ? 1.12 : 1,
              }}
              transition={{ duration: 0.2 }}
            >
              {error ? (
                <AlertCircle className="w-5 h-5 text-destructive" />
              ) : (
                <motion.div animate={{ y: isDragging ? -2 : 0 }} transition={{ duration: 0.2 }}>
                  <Upload className={`w-5 h-5 transition-colors duration-200 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                </motion.div>
              )}
            </motion.div>
            <div className="text-center space-y-1">
              <motion.span
                className="text-sm font-medium block"
                animate={{ color: isDragging ? '#22c55e' : error ? '#ef4444' : '#6b7280' }}
                transition={{ duration: 0.2 }}
              >
                {isDragging ? 'Solte para carregar' : error ? error : 'Arraste sua transcrição aqui'}
              </motion.span>
              {!error && (
                <span className="text-xs text-muted-foreground/70">ou clique para selecionar</span>
              )}
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <div className="flex gap-1.5 flex-wrap justify-center">
                {TEXT_TYPES.map((type) => (
                  <span
                    key={type}
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background border border-border text-muted-foreground/60"
                  >
                    {type}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <Mic className="w-3 h-3 text-muted-foreground/40" />
                <div className="flex gap-1.5 flex-wrap justify-center">
                  {AUDIO_TYPES.map((type) => (
                    <span
                      key={type}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background border border-border text-muted-foreground/40"
                    >
                      {type}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </label>
  );
}
