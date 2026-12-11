'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { gopratleApi } from '@/lib/api';
import { useRole } from '@/hooks/useRole';
import { StatusBadge } from '@/components/StatusBadge';
import { formatTimestamp } from '@/lib/formatters';

const ACTION_FILTERS = [
  'ALL',
  'BOOKING_CREATED',
  'BOOKING_CANCELLED',
  'REQUIREMENT_REASSIGNED',
  'CANCELLATION_REQUESTED',
];

export function AuditLedgerView() {
  const { role, setRole, isAdmin } = useRole();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [actionFilter, setActionFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorState(null);
    try {
      const res = await gopratleApi.getAuditLogs({
        role,
        page,
        limit: 20,
        action: actionFilter,
      });
      setLogs(res.data.logs);
      setPagination(res.data.pagination);
    } catch (err) {
      setLogs([]);
      setErrorState({
        status: err.status,
        code: err.code,
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  }, [role, page, actionFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div>
      <header className="mb-8 flex flex-col gap-4 border-b border-ivory-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-signal-coral">
            04 / Immutable System Audit Ledger
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
            Operational Audit Activity
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-600">
            Append-only log of every booking confirmation, cancellation, client
            request, and reassignment sequence enforced by the backend.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          className="inline-flex items-center gap-1.5 self-start rounded-md border border-ivory-300 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-ink-800 hover:border-ink-900"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync Ledger
        </button>
      </header>

      {/* Action Filters */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ACTION_FILTERS.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => {
                setPage(1);
                setActionFilter(action);
              }}
              className={`rounded-md border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                actionFilter === action
                  ? 'border-ink-950 bg-ink-950 text-ivory-50'
                  : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:border-ink-600'
              }`}
            >
              {action === 'ALL' ? 'All Events' : action.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-ink-600">
          {pagination.total} entries · Page {pagination.page} of {pagination.totalPages}
        </span>
      </div>

      {errorState ? (
        <div className="rounded-md border border-signal-coral/35 bg-signal-coral-soft/60 p-6">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-signal-coral" />
            <div>
              <p className="font-serif text-xl font-semibold text-ink-900">
                {errorState.status === 403
                  ? 'Admin Clearance Required (HTTP 403)'
                  : 'Unable to Retrieve Audit Logs'}
              </p>
              <p className="mt-1 text-sm text-ink-700">{errorState.message}</p>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => setRole('admin')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-ink-950 px-3.5 py-2 text-xs font-semibold text-ivory-50 hover:bg-signal-coral"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Switch to Admin Ops Role
                </button>
              )}
            </div>
          </div>
        </div>
      ) : loading && logs.length === 0 ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-20 animate-pulse rounded-md border border-ivory-300 bg-ivory-50"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-md border border-dashed border-ivory-300 bg-ivory-50 p-10 text-center text-sm text-ink-600">
          No audit log records match the selected filter.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-ivory-300 bg-ivory-50">
          <div className="divide-y divide-ivory-300">
            {logs.map((log) => (
              <div
                key={log._id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={log.action} />
                    <span className="rounded border border-ivory-300 bg-ivory-100 px-2 py-0.5 font-mono text-[10px] uppercase text-ink-700">
                      {log.actorRole} · {log.actorId}
                    </span>
                    {log.requirementId && (
                      <Link
                        href={`/requirements/${log.requirementId._id || log.requirementId}`}
                        className="font-mono text-xs font-semibold text-ink-900 underline decoration-ivory-300 underline-offset-4 hover:text-signal-coral"
                      >
                        {log.requirementId.title ||
                          log.details?.requirementTitle ||
                          'View Requirement'}
                      </Link>
                    )}
                  </div>

                  {log.reason && (
                    <p className="text-sm text-ink-800">{log.reason}</p>
                  )}

                  {log.details && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-ink-600">
                      {log.details.originalProfessionalName && (
                        <span>From: {log.details.originalProfessionalName}</span>
                      )}
                      {log.details.replacementProfessionalName && (
                        <span className="text-signal-emerald">
                          To: {log.details.replacementProfessionalName}
                        </span>
                      )}
                      {log.details.professionalName &&
                        !log.details.replacementProfessionalName && (
                          <span>Pro: {log.details.professionalName}</span>
                        )}
                      {log.details.reassignmentSequence !== undefined && (
                        <span>Seq: #{log.details.reassignmentSequence}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="shrink-0 font-mono text-[11px] tabular-nums text-ink-500 sm:text-right">
                  {formatTimestamp(log.createdAt)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-ivory-300 bg-ivory-50 px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-ivory-300 bg-ivory-50 px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
