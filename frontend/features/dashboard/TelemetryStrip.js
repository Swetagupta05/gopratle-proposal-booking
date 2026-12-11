import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileStack,
  Layers,
  RefreshCw,
} from 'lucide-react';

export function TelemetryStrip({ metrics, loading }) {
  const cards = [
    {
      key: 'totalRequirements',
      label: 'Total Requirements',
      value: metrics?.totalRequirements ?? 0,
      icon: Layers,
      tone: 'default',
    },
    {
      key: 'currentlyBookedEvents',
      label: 'Currently Booked',
      value: metrics?.currentlyBookedEvents ?? 0,
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      key: 'activeProposals',
      label: 'Active Proposals',
      value: metrics?.activeProposals ?? 0,
      icon: FileStack,
      tone: 'cobalt',
    },
    {
      key: 'reassignmentsPerformed',
      label: 'Reassignments Done',
      value: metrics?.reassignmentsPerformed ?? 0,
      icon: RefreshCw,
      tone: 'amber',
    },
    {
      key: 'upcomingEvents',
      label: 'Upcoming Events',
      value: metrics?.upcomingEvents ?? 0,
      icon: CalendarClock,
      tone: 'default',
    },
    {
      key: 'requirementsNeedingAttention',
      label: 'Needs Attention',
      value: metrics?.requirementsNeedingAttention ?? 0,
      icon: AlertCircle,
      tone:
        (metrics?.requirementsNeedingAttention ?? 0) > 0 ? 'coral' : 'default',
    },
  ];

  const toneClasses = {
    default: 'border-ivory-300 bg-ivory-50 text-ink-900',
    emerald: 'border-signal-emerald/30 bg-ivory-50 text-signal-emerald',
    cobalt: 'border-signal-cobalt/25 bg-ivory-50 text-signal-cobalt',
    amber: 'border-signal-amber/30 bg-ivory-50 text-signal-amber',
    coral: 'border-signal-coral/40 bg-signal-coral-soft/60 text-signal-coral',
  };

  return (
    <section aria-labelledby="telemetry-heading" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between">
        <h2
          id="telemetry-heading"
          className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500"
        >
          01 / Command Telemetry
        </h2>
        <span className="font-mono text-[11px] text-ink-500">
          LIVE DATABASE SNAPSHOT
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className={`rounded-md border p-4 transition-colors ${toneClasses[card.tone]}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-500">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 opacity-80" />
              </div>
              {loading ? (
                <div className="mt-3 h-8 w-14 animate-pulse rounded bg-ivory-200" />
              ) : (
                <p className="mt-2 font-serif text-3xl font-semibold tabular-nums tracking-tight text-ink-900">
                  {String(card.value).padStart(2, '0')}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
