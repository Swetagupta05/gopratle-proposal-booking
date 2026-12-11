'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { gopratleApi } from '@/lib/api';
import { useRole } from '@/hooks/useRole';
import { ToastBanner } from '@/components/ToastBanner';
import { TelemetryStrip } from './TelemetryStrip';
import { RequirementsRoster } from './RequirementsRoster';

export function CommandDashboard() {
  const { role, isAdmin } = useRole();
  const [data, setData] = useState({ metrics: null, requirements: [] });
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorNotice, setErrorNotice] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setErrorNotice(null);
    try {
      const [requirementsResponse, healthResponse] = await Promise.all([
        gopratleApi.listRequirements({
          role,
          status: statusFilter,
          search: searchQuery.trim() || undefined,
        }),
        gopratleApi.getHealth().catch((healthError) => {
          console.warn('[Dashboard] Health check unavailable:', healthError.message);
          return null;
        }),
      ]);
      setData({
        metrics: requirementsResponse.data.metrics,
        requirements: requirementsResponse.data.requirements,
      });
      if (healthResponse?.data) {
        setHealth(healthResponse.data);
      }
    } catch (err) {
      setErrorNotice({
        type: 'error',
        title: 'Unable to load Operations Dashboard',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  }, [role, statusFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDashboard();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  return (
    <div>
      {/* Editorial Dispatch Header */}
      <div className="mb-8 flex flex-col gap-4 border-b border-ivory-300 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-signal-coral">
              Event Operations Command Center
            </span>
            {health && (
              <span className="inline-flex items-center gap-1.5 rounded border border-ivory-300 bg-ivory-50 px-2 py-0.5 font-mono text-[10px] text-ink-600">
                <span className="h-1.5 w-1.5 rounded-full bg-signal-emerald" />
                API {health.database} ·{' '}
                {health.transactionsSupported ? 'replica-tx' : 'atomic-optimistic'}
              </span>
            )}
          </div>
          <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
            Booking Dispatch & Reassignment Control
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-600">
            Monitor confirmed event crews, handle vendor cancellations safely, and
            reassign requirements from verified active proposals without overwriting
            historical booking records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/audit"
            className="inline-flex items-center gap-2 rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-ink-900 transition-colors hover:border-ink-900"
          >
            Inspect Audit Ledger
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <ToastBanner notice={errorNotice} onDismiss={() => setErrorNotice(null)} />

      <TelemetryStrip metrics={data.metrics} loading={loading && !data.metrics} />

      <RequirementsRoster
        requirements={data.requirements}
        loading={loading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={fetchDashboard}
      />

      {/* 03 / Operational Guardrails Summary */}
      <section aria-labelledby="policy-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2
            id="policy-heading"
            className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500"
          >
            03 / Active Business Guardrails
          </h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-600">
            <ShieldCheck className="h-3.5 w-3.5 text-signal-emerald" />
            Enforced server-side · Current clearance: {isAdmin ? 'ADMIN' : 'CLIENT'}
          </span>
        </div>

        <div className="grid gap-3 rounded-md border border-ivory-300 bg-ivory-50 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
              Authorization Policy
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-900">
              Admin-only cancellation & replacement
            </p>
            <p className="mt-1 text-xs text-ink-600">
              Clients may submit cancellation requests; only Ops Admins mutate
              bookings.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
              Reassignment Cap
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-900">
              Maximum 2 reassignments per event
            </p>
            <p className="mt-1 text-xs text-ink-600">
              Prevents infinite vendor churn; enforced atomically via versioned
              updates.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
              24-Hour Cutoff
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-900">
              Locked within 24h of event start
            </p>
            <p className="mt-1 text-xs text-ink-600">
              Protects on-site reliability by blocking last-minute crew swaps.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-ink-500">
              Immutable Ledger
            </p>
            <p className="mt-1 text-xs font-semibold text-ink-900">
              Separate booking record per assignment
            </p>
            <p className="mt-1 text-xs text-ink-600">
              Cancelled bookings and reasons are never overwritten; ineligible pros
              remain locked.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
