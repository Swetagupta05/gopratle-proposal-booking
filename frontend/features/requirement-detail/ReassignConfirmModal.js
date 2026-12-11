'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrencyINR } from '@/lib/formatters';

export function ReassignConfirmModal({
  open,
  onClose,
  candidate,
  requirement,
  lastCancelledBooking,
  submitting,
  errorMessage,
  onConfirmReassign,
}) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open]);

  if (!candidate || !requirement) return null;

  const nextSequence = (requirement.reassignmentCount ?? 0) + 1;
  const quoteDelta = lastCancelledBooking
    ? candidate.quoteAmount - lastCancelledBooking.quoteAmount
    : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirmReassign({
      proposalId: candidate._id,
      reason: reason.trim() || undefined,
    });
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      eyebrow={`Reassignment Sequence #${String(nextSequence).padStart(2, '0')}`}
      title="Confirm Replacement Professional"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-md border border-ivory-300 bg-ivory-100 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                Selected ACTIVE Candidate
              </p>
              <p className="mt-0.5 font-serif text-xl font-semibold text-ink-900">
                {candidate.professionalName}
              </p>
              <p className="text-xs text-ink-600">{candidate.professionalSpecialty}</p>
            </div>
            <div className="text-right">
              <StatusBadge status={candidate.status} />
              <p className="mt-1.5 font-mono text-base font-semibold tabular-nums text-ink-900">
                {formatCurrencyINR(candidate.quoteAmount)}
              </p>
              {quoteDelta !== null && (
                <p
                  className={`font-mono text-[11px] tabular-nums ${
                    quoteDelta <= 0 ? 'text-signal-emerald' : 'text-signal-amber'
                  }`}
                >
                  {quoteDelta === 0
                    ? 'Same quote as prior booking'
                    : `${quoteDelta > 0 ? '+' : ''}${formatCurrencyINR(quoteDelta)} vs cancelled`}
                </p>
              )}
            </div>
          </div>
        </div>

        {lastCancelledBooking && (
          <div className="flex items-center gap-3 rounded-md border border-ivory-300 bg-ivory-50 px-4 py-3 text-xs">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                Prior Cancelled Booking (#{String(lastCancelledBooking.reassignmentSequence).padStart(2, '0')})
              </p>
              <p className="truncate font-medium text-ink-700">
                {lastCancelledBooking.professionalName} (Preserved as CANCELLED)
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-signal-amber" />
            <div className="min-w-0 flex-1 text-right">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                New Booking (#{String(nextSequence).padStart(2, '0')})
              </p>
              <p className="truncate font-semibold text-signal-emerald">
                {candidate.professionalName}
              </p>
            </div>
          </div>
        )}

        <div className="rounded-md border border-signal-emerald/30 bg-signal-emerald-soft/70 p-3.5 text-xs text-ink-800">
          <p className="flex items-center gap-1.5 font-semibold text-signal-emerald">
            <ShieldCheck className="h-4 w-4" />
            Immutable Ledger Guarantee
          </p>
          <p className="mt-1 text-ink-700">
            A brand-new booking document will be created for{' '}
            <strong>{candidate.professionalName}</strong>. All historical bookings,
            cancellation reasons, and timestamps remain untouched. Remaining
            reassignments after this action:{' '}
            <span className="font-mono font-semibold">
              {Math.max(0, (requirement.maxReassignments ?? 2) - nextSequence)}
            </span>
            .
          </p>
        </div>

        <div>
          <label
            htmlFor="reassign-note-input"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-700"
          >
            Operational Assignment Note (Optional)
          </label>
          <input
            id="reassign-note-input"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Verified crew availability and site logistics SLA"
            className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 focus:border-ink-900 focus:outline-none"
          />
        </div>

        {errorMessage && (
          <div className="rounded border border-signal-coral/35 bg-signal-coral-soft px-3 py-2 text-xs text-signal-coral">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-ivory-300 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md border border-ivory-300 bg-ivory-50 px-4 py-2 text-xs font-semibold text-ink-700 hover:border-ink-900"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-signal-emerald px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-signal-emerald/90 disabled:opacity-50"
          >
            {submitting ? 'Confirming...' : 'Confirm Replacement Booking'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
