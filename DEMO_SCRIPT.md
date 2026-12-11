# GoPratle — 4–6 Minute Founder Demo Script

### 1. Product Introduction (0:00–0:30)
- **Problem**: When a confirmed event professional cancels before an event, naively overwriting the assigned vendor on the requirement destroys financial, legal, and reliability history.
- **Solution**: GoPratle treats every booking as an immutable historical ledger entry (`INITIAL` -> `CANCELLED`, followed by `REASSIGNMENT` #1/#2 linked via `previousBookingId`) while enforcing strict backend guardrails.

### 2. Health Endpoint Verification (0:30–0:50)
- Hit `GET http://localhost:5000/api/health` (or show the live `API connected` badge in the dashboard header).
- Highlight the JSON response: database connection status, transaction mode (`standalone-optimistic-fallback` locally vs replica-set transactions in Atlas), and active guardrails (`reassignmentCap: 2`, `cutoffHours: 24`).

### 3. Dashboard & Seeded Requirements (0:50–1:30)
- Open `http://localhost:3000` (Dispatch Board).
- Walk through **01 / Command Telemetry**: 3 requirements, 2 currently booked, 12 active proposals, 1 reassignment already performed, 3 upcoming events, 1 needing attention.
- Show the 3 realistic seeded states in **02 / Event Requirements Roster**:
  1. **Q4 Tech Founders Summit & Expo (Bengaluru)** — normally `BOOKED` (`0 / 2` reassignments).
  2. **Royal Heritage Courtyard Wedding (Udaipur)** — previously cancelled & successfully reassigned (`1 / 2` reassignments).
  3. **Sundowner Indie Music & Culinary Gala (Mumbai)** — `NEEDS_REASSIGNMENT` with 4 active alternatives.

### 4. MongoDB Schema & Historical Booking Model (1:30–2:15)
- Explain the 4 normalized collections: `requirements`, `proposals`, `bookings`, and append-only `audit_logs`.
- Point out why `bookings` is separate from `requirements`:
  - Partial unique index on `{ requirementId: 1 }` where `status: 'CONFIRMED'` prevents two admins from creating conflicting bookings under concurrency.
  - Unique index on `{ proposalId: 1 }` ensures a proposal can never be booked twice.
  - `Booking` records are never overwritten or deleted; `AuditLog` has Mongoose pre-hooks rejecting updates/deletes.

### 5. Reassignment from an ACTIVE Proposal & Ineligible Rejection (2:15–3:15)
- Open **Sundowner Indie Music & Culinary Gala**.
- Point to **Unavailable / Locked Proposals**: *Rhythm Pulse Productions* (`CANCELLED`) is locked with `"Cancelled professional is permanently ineligible for reassignment on this requirement."`
- Click **Assign Replacement** on an `ACTIVE` candidate (e.g., *Tide & Tempo Crew* — note the quote delta badge), confirm, and show:
  - Toast confirmation and updated `Current Booking Panel`.
  - **03 / Immutable Booking History Timeline**: `SEQ #00 (CANCELLED)` preserved alongside `SEQ #01 (CONFIRMED)`.

### 6. Cancellation with Mandatory Reason (3:15–4:00)
- Open **Q4 Tech Founders Summit & Expo** and click **Cancel Confirmed Booking**.
- Try submitting with an empty reason to show the validation guardrail (`400 MISSING_CANCELLATION_REASON` on backend + inline validation in dialog).
- Enter a meaningful reason, confirm cancellation, and show the requirement transition to `NEEDS_REASSIGNMENT` while *Aarav Mehta Studio* remains preserved as `CANCELLED` in the timeline.

### 7. Client/Admin Restrictions & HTTP Guardrails (4:00–4:45)
- Switch the sidebar **Role Switcher** from `Admin` to `Client`.
- Show that direct cancellation and reassignment are disabled, and **Request Cancellation (Client)** records a `CANCELLATION_REQUESTED` request without cancelling the confirmed booking.
- Navigate to **02 · Audit Ledger** (`/audit`) as `Client` to demonstrate real backend **`403 Forbidden`** enforcement, then switch back to `Admin` to inspect the full chronological audit trail.
- Mention the remaining guardrails verified by the 16 automated tests and Postman/Newman run: 24-hour pre-event cutoff (`409`), max 2 reassignments (`409`), and concurrent reassignment protection (`201` vs `409`).

### 8. Production Improvements (4:45–5:30)
- Replace simulated `x-role` header with signed JWT / session-based authentication and scoped admin RBAC.
- Add real-time professional calendar availability locks, `Idempotency-Key` headers for retry safety, Razorpay escrow/refund adjustments on quote deltas, notification webhooks, and WORM audit log archiving.
