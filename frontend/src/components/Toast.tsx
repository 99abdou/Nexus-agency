import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function showToast(message: string, type: 'success' | 'error' = 'success') {
  window.dispatchEvent(
    new CustomEvent('nx-toast', {
      detail: { message, type },
    }),
  );
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ message: string; type: 'success' | 'error' }>).detail;
      if (!detail?.message) return;
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, type: detail.type || 'success', message: detail.message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    };
    window.addEventListener('nx-toast', handler);
    return () => window.removeEventListener('nx-toast', handler);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      style={{
        position: 'fixed',
        bottom: '1.25rem',
        right: '1.25rem',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.6rem',
        maxWidth: '380px',
        width: 'calc(100vw - 2.5rem)',
      }}
    >
      {toasts.map((t) => {
        const isErr = t.type === 'error';
        return (
          <div
            key={t.id}
            role="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              background: isErr ? '#fef2f2' : '#0f1c36',
              color: isErr ? '#991b1b' : '#ffffff',
              border: isErr ? '1px solid #fecaca' : '1px solid rgba(249, 168, 24, 0.45)',
              boxShadow: '0 14px 30px -8px rgba(15, 23, 42, 0.35)',
              fontSize: '0.875rem',
              fontWeight: 550,
            }}
          >
            {isErr ? (
              <AlertCircle size={18} color="#dc2626" style={{ flexShrink: 0 }} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={18} color="#f9a818" style={{ flexShrink: 0 }} aria-hidden="true" />
            )}
            <span style={{ flex: 1 }}>{t.message}</span>
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                opacity: 0.7,
                cursor: 'pointer',
                padding: '0.15rem',
                display: 'inline-flex',
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
