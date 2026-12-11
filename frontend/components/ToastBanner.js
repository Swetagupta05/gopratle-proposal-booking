'use client';

import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export function ToastBanner({ notice, onDismiss }) {
  if (!notice) return null;

  const isError = notice.type === 'error';

  return (
    <div
      role="status"
      className={`mb-6 flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
        isError
          ? 'border-signal-coral/35 bg-signal-coral-soft text-signal-coral'
          : 'border-signal-emerald/35 bg-signal-emerald-soft text-signal-emerald'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isError ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div>
          <p className="font-medium text-ink-900">{notice.title}</p>
          {notice.message && (
            <p className="mt-0.5 text-xs text-ink-700">{notice.message}</p>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded p-1 text-ink-500 hover:bg-ivory-200 hover:text-ink-900"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
