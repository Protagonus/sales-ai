'use client';

import { motion } from 'framer-motion';

const BG    = '#08080b';
const TEXT  = '#f5f5f7';
const GREEN = '#22c55e';
const GLASS: React.CSSProperties = {
  background:     'rgba(255,255,255,0.04)',
  backdropFilter: 'blur(24px)',
  border:         '1px solid rgba(255,255,255,0.09)',
  boxShadow:      '0 24px 80px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.07)',
};

function AmbientBg() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: -200, left: -150, width: 700, height: 700, background: 'radial-gradient(circle, rgba(34,197,94,0.08) 0%, transparent 55%)', filter: 'blur(80px)' }} />
      <div style={{ position: 'absolute', bottom: -150, right: -100, width: 500, height: 500, background: 'radial-gradient(circle, rgba(34,197,94,0.05) 0%, transparent 55%)', filter: 'blur(80px)' }} />
    </div>
  );
}

export default function PendingPage() {
  return (
    <div style={{ minHeight: '100vh', background: BG, color: TEXT, fontFamily: "'DM Sans',sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px', position: 'relative', overflow: 'hidden' }}>
      <AmbientBg />
      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 420 }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, justifyContent: 'center', marginBottom: 28 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: GREEN, display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700, color: '#fff', boxShadow: '0 0 20px rgba(34,197,94,0.4)' }}>S</div>
          <span style={{ fontSize: 18, fontWeight: 600 }}>Sales AI</span>
        </div>

        <motion.div initial={{ scale: 0.88, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
          style={{ ...GLASS, borderRadius: 20, padding: '40px 28px', textAlign: 'center' }}>

          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 200, damping: 15 }}
            style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(245,158,11,0.12)', border: '1.5px solid rgba(245,158,11,0.35)', display: 'grid', placeItems: 'center', margin: '0 auto 24px', fontSize: 26 }}>
            ⏳
          </motion.div>

          <p style={{ margin: '0 0 8px', fontSize: 21, fontWeight: 700 }}>Cadastro recebido</p>
          <p style={{ margin: '0 0 28px', fontSize: 14, color: 'rgba(255,255,255,0.48)', lineHeight: 1.7 }}>
            Sua solicitação foi enviada com sucesso. Nossa equipe irá revisar os dados e liberar o acesso em breve.<br />
            Você poderá fazer login assim que a conta for aprovada.
          </p>

          <motion.a href="/login" whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
            style={{ display: 'block', padding: '13px', borderRadius: 10, background: GREEN, color: '#fff', fontSize: 15, fontWeight: 600, textDecoration: 'none', boxShadow: '0 0 24px rgba(34,197,94,0.3)' }}>
            Ir para o login →
          </motion.a>
        </motion.div>

        <p style={{ textAlign: 'center', marginTop: 18, fontSize: 11, color: 'rgba(255,255,255,0.18)' }}>
          Sales AI · Análise de performance de vendas
        </p>
      </div>
    </div>
  );
}
