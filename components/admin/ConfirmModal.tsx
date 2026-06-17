'use client';

const OVERLAY: React.CSSProperties = {
  position: 'fixed', inset: 0,
  background: 'rgba(0,0,0,0.7)',
  backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 9999,
};

const MODAL: React.CSSProperties = {
  background: '#1c1c1e',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 16,
  padding: '28px 32px',
  width: '100%',
  maxWidth: 400,
  boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
};

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel?: string;
  confirmDestructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  title, message, confirmLabel = 'Confirmar',
  confirmDestructive = false, loading = false,
  onConfirm, onCancel,
}: ConfirmModalProps) {
  return (
    <div style={OVERLAY} onClick={onCancel}>
      <div style={MODAL} onClick={e => e.stopPropagation()}>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--foreground)', margin: '0 0 10px' }}>
          {title}
        </h3>
        <p style={{ fontSize: 14, color: 'var(--muted-foreground)', margin: '0 0 24px', lineHeight: 1.6 }}>
          {message}
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '8px 16px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)',
              background: 'transparent', color: 'var(--muted-foreground)', fontSize: 13,
              fontWeight: 500, cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: '8px 16px', borderRadius: 8, border: 'none',
              background: confirmDestructive ? '#ef4444' : 'var(--primary)',
              color: '#fff', fontSize: 13, fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Aguarde...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
