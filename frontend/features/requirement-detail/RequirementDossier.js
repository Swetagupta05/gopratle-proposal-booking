'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { gopratleApi } from '@/lib/api';
import { useRole } from '@/hooks/useRole';
import { StatusBadge } from '@/components/StatusBadge';
import { ToastBanner } from '@/components/ToastBanner';
import { formatEventDate, formatRelativeHours } from '@/lib/formatters';
import { CurrentBookingPanel } from './CurrentBookingPanel';
import { ProposalComparisonMatrix } from './ProposalComparisonMatrix';
import { BookingHistoryTimeline } from './BookingHistoryTimeline';
import { CancelBookingModal } from './CancelBookingModal';
import { ReassignConfirmModal } from './ReassignConfirmModal';

export function RequirementDossier({ requirementId }) {
  const { role, isAdmin } = useRole();

  const [requirement, setRequirement] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [reassignSubmitting, setReassignSubmitting] = useState(false);
  const [reassignError, setReassignError] = useState('');

  const loadDossier = useCallback(async () => {
    setLoading(true);
    try {
      const [requirementResponse, proposalsResponse, historyResponse] = await Promise.all([
        gopratleApi.getRequirement(requirementId, { role }),
        gopratleApi.getProposals(requirementId, { role }),
        gopratleApi.getHistory(requirementId, { role }),
      ]);

      setRequirement(requirementResponse.data.requirement);
      setProposals(proposalsResponse.data.proposals);
      setBookings(historyResponse.data.bookings);
    } catch (err) {
      setNotice({
        type: 'error',
        title: 'Failed to load requirement dossier',
        message: err.message,
      });
    } finally {
      setLoading(false);
    }
  }, [requirementId, role]);

  useEffect(() => {
    loadDossier();
  }, [loadDossier]);

  const handleConfirmCancel = async (reason) => {
    if (!requirement?.activeBooking) return;
    setCancelSubmitting(true);
    setCancelError('');

    try {
      if (isAdmin) {
        const res = await gopratleApi.cancelBooking(requirement.activeBooking._id, {
          reason,
          role,
        });
        setCancelModalOpen(false);
        setNotice({
          type: 'success',
          title: 'Booking Cancelled & Preserved in Ledger',
          message: `${res.data.booking.professionalName} marked CANCELLED. Select an ACTIVE replacement below.`,
        });
      } else {
        await gopratleApi.requestCancellation(requirement.activeBooking._id, {
          reason,
          role,
        });
        setCancelModalOpen(false);
        setNotice({
          type: 'success',
          title: 'Cancellation Request Recorded',
          message:
            'Your request has been logged for Ops Admin review. Direct cancellation requires Admin role.',
        });
      }
      await loadDossier();
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleConfirmReassign = async ({ proposalId, reason }) => {
    setReassignSubmitting(true);
    setReassignError('');

    try {
      const res = await gopratleApi.reassignRequirement(requirementId, {
        proposalId,
        reason,
        role,
      });
      setSelectedCandidate(null);
      setNotice({
        type: 'success',
        title: `Reassignment #${res.data.booking.reassignmentSequence} Confirmed`,
        message: `${res.data.booking.professionalName} is now booked. Prior booking history remains intact.`,
      });
      await loadDossier();
    } catch (err) {
      setReassignError(err.message);
    } finally {
      setReassignSubmitting(false);
    }
  };

  if (loading && !requirement) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-md border border-ivory-300 bg-ivory-50" />
        <div className="h-44 animate-pulse rounded-md border border-ivory-300 bg-ivory-50" />
        <div className="h-64 animate-pulse rounded-md border border-ivory-300 bg-ivory-50" />
      </div>
    );
  }

  if (!requirement) {
    return (
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-700 hover:text-ink-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dispatch Board
        </Link>
        <div className="mt-4">
          <ToastBanner notice={notice} />
        </div>
      </div>
    );
  }

  const eligibleCandidates = proposals.filter((proposal) => proposal.status === 'ACTIVE');
  const lastCancelledBooking = [...bookings]
    .reverse()
    .find((booking) => booking.status === 'CANCELLED');

  return (
    <div>
      {/* Breadcrumb & Refresh */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-ink-600 transition-colors hover:text-ink-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dispatch Board
        </Link>

        <button
          type="button"
          onClick={loadDossier}
          className="inline-flex items-center gap-1.5 rounded-md border border-ivory-300 bg-ivory-50 px-3 py-1.5 text-xs font-medium text-ink-800 hover:border-ink-900"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Dossier
        </button>
      </div>

      {/* Requirement Editorial Header */}
      <header className="mb-8 border-b border-ivory-300 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={requirement.status} size="md" />
          <span className="rounded border border-ivory-300 bg-ivory-50 px-2.5 py-1 font-mono text-xs text-ink-700">
            {requirement.category}
          </span>
          <span className="rounded border border-ivory-300 bg-ivory-50 px-2.5 py-1 font-mono text-xs text-ink-700">
            REASSIGNMENTS: {requirement.reassignmentCount} /{' '}
            {requirement.maxReassignments ?? 2}
          </span>
        </div>

        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
          {requirement.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-600">
          {requirement.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-ink-700">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-signal-coral" />
            {requirement.city}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-signal-coral" />
            {formatEventDate(requirement.eventStartTime)}
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-signal-coral" />
            {formatRelativeHours(requirement.guardrails?.hoursUntilEvent)} (24h cutoff
            enforced)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-signal-emerald" />
            Record Revision v{requirement.version}
          </span>
        </div>
      </header>

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <CurrentBookingPanel
        requirement={requirement}
        isAdmin={isAdmin}
        onOpenCancelModal={() => {
          setCancelError('');
          setCancelModalOpen(true);
        }}
      />

      <ProposalComparisonMatrix
        proposals={proposals}
        guardrails={requirement.guardrails}
        isAdmin={isAdmin}
        lastCancelledQuote={lastCancelledBooking?.quoteAmount}
        onSelectCandidate={(candidate) => {
          setReassignError('');
          setSelectedCandidate(candidate);
        }}
      />

      <BookingHistoryTimeline bookings={bookings} />

      <CancelBookingModal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        booking={requirement.activeBooking}
        eligibleCandidates={eligibleCandidates}
        isAdmin={isAdmin}
        submitting={cancelSubmitting}
        errorMessage={cancelError}
        onConfirmCancel={handleConfirmCancel}
      />

      <ReassignConfirmModal
        open={Boolean(selectedCandidate)}
        onClose={() => setSelectedCandidate(null)}
        candidate={selectedCandidate}
        requirement={requirement}
        lastCancelledBooking={lastCancelledBooking}
        submitting={reassignSubmitting}
        errorMessage={reassignError}
        onConfirmReassign={handleConfirmReassign}
      />
    </div>
  );
}
