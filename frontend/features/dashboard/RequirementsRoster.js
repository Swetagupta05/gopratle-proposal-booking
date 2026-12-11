'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  Calendar,
  MapPin,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import {
  formatCurrencyINR,
  formatEventDate,
  formatRelativeHours,
} from '@/lib/formatters';

const STATUS_TABS = [
  { key: 'ALL', label: 'All Events' },
  { key: 'NEEDS_REASSIGNMENT', label: 'Needs Attention' },
  { key: 'BOOKED', label: 'Booked' },
];

export function RequirementsRoster({
  requirements,
  loading,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onRefresh,
}) {
  return (
    <section aria-labelledby="roster-heading" className="mb-8">
      <div className="mb-4 flex flex-col gap-3 border-b border-ivory-300 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500">
            02 / Event Requirements Roster
          </p>
          <h2 id="roster-heading" className="mt-1 font-serif text-2xl font-semibold text-ink-900">
            Active Event Operations & Assignments
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, city, category..."
              aria-label="Search requirements"
              className="w-56 rounded-md border border-ivory-300 bg-ivory-50 py-1.5 pl-8 pr-3 text-xs text-ink-900 placeholder:text-ink-500 focus:border-ink-900 focus:outline-none"
            />
          </div>

          <div className="flex rounded-md border border-ivory-300 bg-ivory-50 p-0.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => onStatusFilterChange(tab.key)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-ink-950 text-ivory-50'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh requirements"
            className="inline-flex items-center gap-1.5 rounded-md border border-ivory-300 bg-ivory-50 px-2.5 py-1.5 text-xs font-medium text-ink-800 transition-colors hover:border-ink-900 hover:bg-ivory-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {loading && requirements.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-md border border-ivory-300 bg-ivory-50"
            />
          ))}
        </div>
      ) : requirements.length === 0 ? (
        <div className="rounded-md border border-dashed border-ivory-300 bg-ivory-50 p-10 text-center">
          <p className="font-serif text-lg text-ink-900">
            No matching event requirements found
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Try clearing your search filter or switching status tabs.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requirements.map((req) => {
            const activeBooking = req.activeBooking;
            const needsAction = req.status === 'NEEDS_REASSIGNMENT';
            const remainingActive = req.proposalSummary?.active ?? 0;

            return (
              <article
                key={req._id}
                className={`group rounded-md border bg-ivory-50 p-5 transition-colors ${
                  needsAction
                    ? 'border-signal-coral/45 ring-1 ring-signal-coral/15'
                    : 'border-ivory-300 hover:border-ink-600'
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left: Event Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={req.status} />
                      <span className="rounded border border-ivory-300 bg-ivory-100 px-2 py-0.5 font-mono text-[11px] text-ink-600">
                        {req.category}
                      </span>
                      {req.guardrails?.withinCutoff && (
                        <span className="rounded border border-signal-amber/30 bg-signal-amber-soft px-2 py-0.5 font-mono text-[11px] text-signal-amber">
                          24H CUTOFF LOCKED
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/requirements/${req._id}`}
                      className="mt-2.5 block font-serif text-xl font-semibold text-ink-900 transition-colors group-hover:text-signal-coral"
                    >
                      {req.title}
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-ink-500" />
                        {req.city}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-ink-500" />
                        {formatEventDate(req.eventStartTime)}
                        <span className="ml-1 font-mono text-[11px] text-ink-500">
                          ({formatRelativeHours(req.guardrails?.hoursUntilEvent)})
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-ink-500" />
                        {remainingActive} active{' '}
                        {remainingActive === 1 ? 'proposal' : 'proposals'}
                      </span>
                    </div>
                  </div>

                  {/* Right: Operational Metrics & CTA */}
                  <div className="grid grid-cols-2 gap-3 border-t border-ivory-300 pt-3 sm:grid-cols-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                        Booked Professional
                      </p>
                      <p className="mt-1 text-sm font-semibold text-ink-900">
                        {activeBooking ? (
                          activeBooking.professionalName
                        ) : (
                          <span className="text-signal-coral">Unassigned</span>
                        )}
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                        Quotation
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink-900">
                        {activeBooking
                          ? formatCurrencyINR(activeBooking.quoteAmount)
                          : '—'}
                      </p>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
                        Reassignments
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink-900">
                        {req.reassignmentCount} / {req.maxReassignments ?? 2}
                      </p>
                    </div>

                    <div className="flex items-center justify-end">
                      <Link
                        href={`/requirements/${req._id}`}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                          needsAction
                            ? 'bg-signal-coral text-white hover:bg-signal-coral/90'
                            : 'border border-ink-900 bg-ink-950 text-ivory-50 hover:bg-ink-800'
                        }`}
                      >
                        {needsAction ? 'Reassign Now' : 'Open Dossier'}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
