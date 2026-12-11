export function StatusBadge({ status, size = 'sm' }) {
  const styles = {
    BOOKED: 'bg-signal-emerald-soft text-signal-emerald border-signal-emerald/25',
    CONFIRMED: 'bg-signal-emerald-soft text-signal-emerald border-signal-emerald/25',
    ACTIVE: 'bg-signal-cobalt-soft text-signal-cobalt border-signal-cobalt/20',
    NEEDS_REASSIGNMENT: 'bg-signal-coral-soft text-signal-coral border-signal-coral/30',
    CANCELLED: 'bg-signal-coral-soft text-signal-coral border-signal-coral/25',
    REPLACED: 'bg-ivory-200 text-ink-600 border-ivory-300',
    OPEN: 'bg-signal-amber-soft text-signal-amber border-signal-amber/25',
    INITIAL: 'bg-ivory-200 text-ink-800 border-ivory-300',
    REASSIGNMENT: 'bg-signal-amber-soft text-signal-amber border-signal-amber/25',
    BOOKING_CREATED: 'bg-signal-emerald-soft text-signal-emerald border-signal-emerald/25',
    BOOKING_CANCELLED: 'bg-signal-coral-soft text-signal-coral border-signal-coral/25',
    REQUIREMENT_REASSIGNED: 'bg-signal-amber-soft text-signal-amber border-signal-amber/25',
    CANCELLATION_REQUESTED: 'bg-signal-cobalt-soft text-signal-cobalt border-signal-cobalt/25',
  };

  const labels = {
    NEEDS_REASSIGNMENT: 'NEEDS REASSIGNMENT',
    BOOKING_CREATED: 'BOOKING CREATED',
    BOOKING_CANCELLED: 'BOOKING CANCELLED',
    REQUIREMENT_REASSIGNED: 'REASSIGNED',
    CANCELLATION_REQUESTED: 'CANCEL REQUESTED',
  };

  const sizeClass =
    size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-mono font-medium uppercase tracking-wider ${sizeClass} ${
        styles[status] || 'bg-ivory-200 text-ink-600 border-ivory-300'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'BOOKED' || status === 'CONFIRMED' || status === 'BOOKING_CREATED'
            ? 'bg-signal-emerald'
            : status === 'NEEDS_REASSIGNMENT' ||
                status === 'CANCELLED' ||
                status === 'BOOKING_CANCELLED'
              ? 'bg-signal-coral'
              : status === 'ACTIVE' || status === 'CANCELLATION_REQUESTED'
                ? 'bg-signal-cobalt'
                : status === 'REASSIGNMENT' ||
                    status === 'REQUIREMENT_REASSIGNED' ||
                    status === 'OPEN'
                  ? 'bg-signal-amber'
                  : 'bg-ink-500'
        }`}
      />
      {labels[status] || status}
    </span>
  );
}
