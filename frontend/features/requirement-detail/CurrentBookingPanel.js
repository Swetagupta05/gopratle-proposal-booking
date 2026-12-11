import { AlertTriangle, Ban, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrencyINR, formatTimestamp } from '@/lib/formatters';

export function CurrentBookingPanel({
  requirement,
  isAdmin,
  onOpenCancelModal,
}) {
  const activeBooking = requirement.activeBooking;
  const guardrails = requirement.guardrails;

  return (
    <section
      aria-labelledby="current-booking-heading"
      className="mb-8 rounded-md border border-ivory-300 bg-ivory-50 p-6"
    >
      <div className="flex flex-col gap-4 border-b border-ivory-300 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500">
            01 / Current Booking Panel
          </p>
          <h2
            id="current-booking-heading"
            className="mt-1 font-serif text-2xl font-semibold text-ink-900"
          >
            {activeBooking ? 'Confirmed Vendor Assignment' : 'No Active Vendor Assigned'}
          </h2>
        </div>

        {activeBooking && (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={activeBooking.status} size="md" />
            <span className="rounded border border-ivory-300 bg-ivory-100 px-2.5 py-1 font-mono text-xs text-ink-700">
              SEQ #{String(activeBooking.reassignmentSequence).padStart(2, '0')} ·{' '}
              {activeBooking.bookingType}
            </span>
          </div>
        )}
      </div>

      {activeBooking ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                  Assigned Professional
                </p>
                <p className="mt-1 font-serif text-xl font-semibold text-ink-900">
                  {activeBooking.professionalName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-500">
                  ID: {activeBooking.professionalId}
                </p>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                  Confirmed Quotation
                </p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-ink-900">
                  {formatCurrencyINR(activeBooking.quoteAmount)}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-500">
                  Assigned by {activeBooking.assignedByActor} ({activeBooking.assignedByRole})
                </p>
              </div>

              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                  Booking Record ID
                </p>
                <p className="mt-1 break-all font-mono text-xs text-ink-800">
                  {activeBooking._id}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-500">
                  {formatTimestamp(activeBooking.createdAt)}
                </p>
              </div>
            </div>

            {activeBooking.cancellationRequestedAt && (
              <div className="mt-4 rounded-md border border-signal-amber/35 bg-signal-amber-soft px-4 py-3 text-xs text-ink-800">
                <p className="font-semibold text-signal-amber">
                  Client Cancellation Request Pending Admin Review
                </p>
                <p className="mt-1">
                  &ldquo;{activeBooking.cancellationRequestedReason}&rdquo; — requested by{' '}
                  <span className="font-mono">{activeBooking.cancellationRequestedBy}</span>{' '}
                  at {formatTimestamp(activeBooking.cancellationRequestedAt)}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-md border border-ivory-300 bg-ivory-100 p-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                Cancellation Control
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-600">
                {isAdmin
                  ? 'Only an Ops Admin can cancel this confirmed booking to unlock replacement selection.'
                  : 'As Client Host, you may submit a cancellation request. Direct cancellation requires Admin Ops clearance.'}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenCancelModal}
              className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition-colors ${
                isAdmin
                  ? 'bg-signal-coral text-white hover:bg-signal-coral/90'
                  : 'border border-ink-900 bg-ivory-50 text-ink-900 hover:bg-ivory-200'
              }`}
            >
              {isAdmin ? (
                <>
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Confirmed Booking
                </>
              ) : (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Request Cancellation (Client)
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-4 rounded-md border border-signal-coral/35 bg-signal-coral-soft/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-signal-coral" />
            <div>
              <p className="font-semibold text-ink-900">
                Awaiting Replacement Professional
              </p>
              <p className="mt-1 text-xs text-ink-700">
                {guardrails?.canReassign
                  ? isAdmin
                    ? 'Select an eligible ACTIVE proposal below to issue a replacement booking.'
                    : 'Switch role to Admin Ops in the sidebar to assign an eligible replacement.'
                  : guardrails?.reassignmentBlockedReason}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 font-mono text-xs text-ink-700">
            <span className="inline-flex items-center gap-1 rounded border border-ivory-300 bg-ivory-50 px-2.5 py-1.5">
              <Clock className="h-3.5 w-3.5 text-ink-500" />
              {guardrails?.withinCutoff
                ? 'Blocked (<24h)'
                : `${guardrails?.remainingReassignments ?? 0} slots left`}
            </span>
            {guardrails?.canReassign && (
              <span className="inline-flex items-center gap-1 rounded border border-signal-emerald/30 bg-signal-emerald-soft px-2.5 py-1.5 text-signal-emerald">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Ready to Reassign
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
