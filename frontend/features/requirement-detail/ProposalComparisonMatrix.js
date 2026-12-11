import { ArrowRight, CheckCircle2, Lock, ShieldAlert } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrencyINR } from '@/lib/formatters';

export function ProposalComparisonMatrix({
  proposals,
  guardrails,
  isAdmin,
  lastCancelledQuote,
  onSelectCandidate,
}) {
  const activeProposals = proposals.filter((p) => p.status === 'ACTIVE');
  const unavailableProposals = proposals.filter((p) => p.status !== 'ACTIVE');

  let actionBlockReason = null;
  if (!isAdmin) {
    actionBlockReason =
      'Client Host role cannot execute reassignments. Switch to Admin Ops to assign a replacement.';
  } else if (!guardrails?.canReassign) {
    actionBlockReason = guardrails?.reassignmentBlockedReason;
  }

  return (
    <section aria-labelledby="proposals-heading" className="mb-8">
      <div className="mb-4 flex flex-col gap-2 border-b border-ivory-300 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-ink-500">
            02 / Proposal Comparison & Replacement Pool
          </p>
          <h2
            id="proposals-heading"
            className="mt-1 font-serif text-2xl font-semibold text-ink-900"
          >
            Vendor Quotations & Eligibility Matrix
          </h2>
        </div>
        <div className="font-mono text-xs text-ink-600">
          <span className="font-semibold text-signal-emerald">
            {activeProposals.length} ACTIVE
          </span>{' '}
          · {unavailableProposals.length} LOCKED / UNAVAILABLE
        </div>
      </div>

      {actionBlockReason && (
        <div className="mb-4 flex items-start gap-2.5 rounded-md border border-signal-amber/35 bg-signal-amber-soft px-4 py-3 text-xs text-ink-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-signal-amber" />
          <div>
            <span className="font-semibold text-ink-900">
              Reassignment Locked:{' '}
            </span>
            <span>{actionBlockReason}</span>
          </div>
        </div>
      )}

      {/* Eligible ACTIVE Proposals */}
      <div className="mb-6">
        <h3 className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-signal-emerald">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Eligible Replacement Candidates (ACTIVE)
        </h3>

        {activeProposals.length === 0 ? (
          <div className="rounded-md border border-dashed border-ivory-300 bg-ivory-50 p-6 text-center text-xs text-ink-600">
            No ACTIVE proposals remain for this requirement.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {activeProposals.map((proposal) => {
              const delta =
                typeof lastCancelledQuote === 'number'
                  ? proposal.quoteAmount - lastCancelledQuote
                  : null;
              const canAssignNow = Boolean(isAdmin && guardrails?.canReassign);

              return (
                <div
                  key={proposal._id}
                  className="flex flex-col justify-between rounded-md border border-ivory-300 bg-ivory-50 p-4 transition-colors hover:border-ink-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={proposal.status} />
                        <span className="font-mono text-[10px] text-ink-500">
                          {proposal.professionalId}
                        </span>
                      </div>
                      <h4 className="mt-2 font-serif text-lg font-semibold text-ink-900">
                        {proposal.professionalName}
                      </h4>
                      <p className="text-xs text-ink-600">
                        {proposal.professionalSpecialty}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-base font-semibold tabular-nums text-ink-900">
                        {formatCurrencyINR(proposal.quoteAmount)}
                      </p>
                      {delta !== null && (
                        <p
                          className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                            delta <= 0 ? 'text-signal-emerald' : 'text-signal-amber'
                          }`}
                        >
                          {delta === 0
                            ? 'Parity'
                            : `${delta > 0 ? '+' : ''}${formatCurrencyINR(delta)}`}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-ivory-300 pt-3">
                    <span className="text-[11px] text-signal-emerald">
                      Verified eligible for assignment
                    </span>
                    <button
                      type="button"
                      disabled={!canAssignNow}
                      onClick={() => onSelectCandidate(proposal)}
                      title={actionBlockReason || 'Assign as replacement booking'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        canAssignNow
                          ? 'bg-ink-950 text-ivory-50 hover:bg-signal-emerald'
                          : 'cursor-not-allowed border border-ivory-300 bg-ivory-200 text-ink-500'
                      }`}
                    >
                      Assign Replacement
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unavailable Candidates */}
      {unavailableProposals.length > 0 && (
        <div>
          <h3 className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-500">
            <Lock className="h-3.5 w-3.5" />
            Unavailable / Locked Proposals (Blocked on Backend)
          </h3>

          <div className="divide-y divide-ivory-300 rounded-md border border-ivory-300 bg-ivory-100/80">
            {unavailableProposals.map((proposal) => (
              <div
                key={proposal._id}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={proposal.status} />
                    <span className="font-medium text-ink-900">
                      {proposal.professionalName}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-ink-600">
                      ({formatCurrencyINR(proposal.quoteAmount)})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-600">
                    {proposal.ineligibilityReason}
                    {proposal.statusReason ? ` — ${proposal.statusReason}` : ''}
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 self-start rounded border border-ivory-300 bg-ivory-50 px-2.5 py-1 font-mono text-[11px] text-ink-500 sm:self-center">
                  <Lock className="h-3 w-3" />
                  INELIGIBLE
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
