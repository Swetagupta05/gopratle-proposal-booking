import { ArrowDownRight, Ban, CheckCircle2, History } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrencyINR, formatTimestamp } from '@/lib/formatters';

export function BookingHistoryTimeline({ bookings }) {
  return (
    <section aria-labelledby="history-heading" className="mb-8">
      <div className="mb-4 flex flex-col gap-1 border-b border-ivory-300 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500">
            03 / Immutable Booking History Timeline
          </p>
          <h2
            id="history-heading"
            className="mt-1 font-serif text-2xl font-semibold text-ink-900"
          >
            Chronological Chain of Custody
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-600">
          <History className="h-3.5 w-3.5" />
          {bookings.length} {bookings.length === 1 ? 'record' : 'records'} preserved
        </span>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-md border border-dashed border-ivory-300 bg-ivory-50 p-6 text-center text-xs text-ink-600">
          No booking records created yet for this requirement.
        </div>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-ivory-300 pl-6">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'CANCELLED';
            const isReassignment = booking.bookingType === 'REASSIGNMENT';

            return (
              <li key={booking._id} className="relative">
                <span
                  className={`absolute -left-[33px] top-4 flex h-4 w-4 items-center justify-center rounded-full border-2 border-ivory-100 ${
                    isCancelled ? 'bg-signal-coral' : 'bg-signal-emerald'
                  }`}
                />

                <div
                  className={`rounded-md border p-5 ${
                    isCancelled
                      ? 'border-signal-coral/30 bg-ivory-50'
                      : 'border-signal-emerald/35 bg-ivory-50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-ink-950 px-2 py-0.5 font-mono text-[11px] font-semibold text-ivory-50">
                          SEQ #{String(booking.reassignmentSequence).padStart(2, '0')}
                        </span>
                        <StatusBadge status={booking.bookingType} />
                        <StatusBadge status={booking.status} />
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-semibold text-ink-900">
                        {booking.professionalName}
                      </h3>
                      <p className="mt-0.5 break-all font-mono text-[11px] text-ink-500">
                        Booking ID: {booking._id} · Created {formatTimestamp(booking.createdAt)} ·
                        Assigned by {booking.assignedByActor} ({booking.assignedByRole})
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-lg font-semibold tabular-nums text-ink-900">
                        {formatCurrencyINR(booking.quoteAmount)}
                      </p>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-600">
                        {isCancelled ? (
                          <>
                            <Ban className="h-3 w-3 text-signal-coral" />
                            Historical Record
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-signal-emerald" />
                            Active Confirmed
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {isReassignment && booking.replacedProfessionalName && (
                    <div className="mt-3 flex items-center gap-2 rounded border border-ivory-300 bg-ivory-100 px-3 py-2 text-xs text-ink-700">
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0 text-signal-amber" />
                      <span className="min-w-0">
                        Replaced <strong>{booking.replacedProfessionalName}</strong>{' '}
                        <span className="break-all font-mono text-[11px] text-ink-500">
                          (Prior Booking ID: {booking.previousBookingId})
                        </span>
                      </span>
                    </div>
                  )}

                  {isCancelled && (
                    <div className="mt-3 rounded border border-signal-coral/25 bg-signal-coral-soft/60 px-3.5 py-2.5 text-xs">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-signal-coral">
                        Cancellation Reason & Timestamp
                      </p>
                      <p className="mt-1 font-medium text-ink-900">
                        &ldquo;{booking.cancellationReason}&rdquo;
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-ink-600">
                        Cancelled at {formatTimestamp(booking.cancelledAt)} by{' '}
                        {booking.cancelledByActor || 'admin'} ({booking.cancelledByRole || 'admin'})
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
