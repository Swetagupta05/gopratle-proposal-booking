'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

export function ModalDialog({
  open,
  onClose,
  title,
  eyebrow,
  children,
  maxWidth = 'max-w-xl',
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} rounded-lg border border-ivory-300 bg-ivory-50 text-ink-900 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-ivory-300 px-6 py-4">
          <div>
            {eyebrow && (
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-500">
                {eyebrow}
              </p>
            )}
            <h2 id="modal-title" className="mt-0.5 font-serif text-xl font-semibold text-ink-900">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded border border-transparent p-1.5 text-ink-500 transition-colors hover:border-ivory-300 hover:bg-ivory-200 hover:text-ink-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
