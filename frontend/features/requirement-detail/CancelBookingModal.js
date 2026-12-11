'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock } from 'lucide-react';
import { ModalDialog } from '@/components/ModalDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrencyINR } from '@/lib/formatters';

const QUICK_REASONS = [
  'Vendor reported crew scheduling conflict ahead of load-in',
  'Confirmed lead specialist unavailable due to medical emergency',
  'Client requested scope upgrade; vendor declined revised SLA',
];

export function CancelBookingModal({
  open,
  onClose,
  booking,
  eligibleCandidates = [],
  isAdmin,
  submitting,
  errorMessage,
  onConfirmCancel,
}) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (open) {
      setReason('');
      setValidationError('');
    }
  }, [open]);

  if (!booking) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setValidationError('Please enter a meaningful cancellation reason (at least 3 characters).');
      return;
    }
    setValidationError('');
    onConfirmCancel(trimmed);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      eyebrow={isAdmin ? 'Admin Operations Action' : 'Client Host Request'}
      title={isAdmin ? 'Cancel Confirmed Booking' : 'Submit Cancellation Request'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Current Professional Summary */}
        <div className="rounded-md border border-ivory-300 bg-ivory-100 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                Affected Booking #{String(booking.reassignmentSequence).padStart(2, '0')}
              </p>
              <p className="mt-0.5 text-base font-semibold text-ink-900">
                {booking.professionalName}
              </p>
            </div>
            <div className="text-right">
              <StatusBadge status={booking.status} />
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink-900">
                {formatCurrencyINR(booking.quoteAmount)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-ivory-300 pt-2.5 text-xs text-ink-600">
            <Lock className="h-3.5 w-3.5 text-signal-coral" />
            <span>
              Proposal transition:{' '}
              <strong className="font-mono text-ink-900">BOOKED → CANCELLED</strong>{' '}
              (permanently ineligible for this requirement)
            </span>
          </div>
        </div>

        {/* Consequences Breakdown */}
        {isAdmin ? (
          <div className="rounded-md border border-signal-coral/30 bg-signal-coral-soft/60 p-3.5 text-xs text-ink-800">
            <p className="flex items-center gap-1.5 font-semibold text-signal-coral">
              <AlertTriangle className="h-4 w-4" />
              Operational Consequences
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-700">
              <li>
                This booking record is preserved permanently as{' '}
                <span className="font-mono font-semibold">CANCELLED</span> with your reason
                and timestamp.
              </li>
              <li>
                {booking.professionalName} will be locked out from future reassignment on
                this event.
              </li>
              <li>
                The requirement will move to{' '}
                <span className="font-mono font-semibold">NEEDS_REASSIGNMENT</span> so an
                eligible <span className="font-mono font-semibold">ACTIVE</span> proposal
                can be booked.
              </li>
            </ul>
          </div>
        ) : (
          <div className="rounded-md border border-signal-cobalt/25 bg-signal-cobalt-soft p-3.5 text-xs text-ink-800">
            <p className="font-semibold text-signal-cobalt">
              Client Host Policy Notice
            </p>
            <p className="mt-1 text-ink-700">
              Clients cannot directly cancel confirmed bookings or assign replacements.
              Submitting this form records an official cancellation request for an Ops
              Admin to review and execute.
            </p>
          </div>
        )}

        {/* Eligible Replacement Candidates Preview */}
        {isAdmin && (
          <div className="rounded-md border border-ivory-300 bg-ivory-50 p-3.5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                Eligible Replacement Pool ({eligibleCandidates.length} ACTIVE)
              </p>
              <CheckCircle2 className="h-3.5 w-3.5 text-signal-emerald" />
            </div>
            {eligibleCandidates.length === 0 ? (
              <p className="mt-1.5 text-xs text-signal-coral">
                Warning: No ACTIVE backup proposals remain for this requirement.
              </p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {eligibleCandidates.slice(0, 4).map((cand) => (
                  <li
                    key={cand._id}
                    className="flex items-center justify-between text-xs text-ink-800"
                  >
                    <span>{cand.professionalName}</span>
                    <span className="font-mono tabular-nums text-ink-600">
                      {formatCurrencyINR(cand.quoteAmount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Mandatory Reason Field */}
        <div>
          <label
            htmlFor="cancel-reason-input"
            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-700"
          >
            {isAdmin ? 'Mandatory Cancellation Reason *' : 'Cancellation Request Reason *'}
          </label>
          <textarea
            id="cancel-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe why this confirmed booking must be cancelled..."
            className="mt-1.5 w-full rounded-md border border-ivory-300 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-500 focus:border-ink-900 focus:outline-none"
          />

          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className="rounded border border-ivory-300 bg-ivory-100 px-2 py-1 text-[11px] text-ink-600 transition-colors hover:border-ink-600 hover:text-ink-900"
              >
                + {preset.slice(0, 42)}…
              </button>
            ))}
          </div>
        </div>

        {(validationError || errorMessage) && (
          <div className="rounded border border-signal-coral/35 bg-signal-coral-soft px-3 py-2 text-xs text-signal-coral">
            {validationError || errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-ivory-300 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md border border-ivory-300 bg-ivory-50 px-4 py-2 text-xs font-semibold text-ink-700 hover:border-ink-900"
          >
            Keep Booking
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-signal-coral px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-signal-coral/90 disabled:opacity-50"
          >
            {submitting
              ? 'Processing...'
              : isAdmin
                ? 'Confirm Booking Cancellation'
                : 'Submit Cancellation Request'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
