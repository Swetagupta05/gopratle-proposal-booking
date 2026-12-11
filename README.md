# GoPratle — Event Operations Command Center
### Proposal-Based Booking & Intelligent Reassignment Platform

A full-stack **MERN + Next.js (App Router, JavaScript)** operations platform built for GoPratle's event marketplace. Clients post event requirements, professionals submit proposals with quotations, and operations administrators manage confirmed bookings, enforced cancellations, and auditable vendor reassignments without ever overwriting historical booking records.

---

## 1. Project Overview & Product Decisions

In an event marketplace, confirmed professionals occasionally cancel before an event. Replacing them naively by overwriting a single `assignedProfessional` field on the requirement destroys legal, financial, and operational history.

### Core Product Decisions
1. **Bookings are immutable historical entities, not status fields**: Every assignment creates a separate `Booking` document (`reassignmentSequence: 0, 1, 2`). Cancelled bookings transition from `CONFIRMED` to `CANCELLED` with `cancellationReason` and `cancelledAt` preserved permanently.
2. **Admin-Only Mutation Authority**: Clients can inspect proposals, view booking history, and submit cancellation *requests* (`POST /api/bookings/:id/request-cancellation`), but **only an Operations Admin** can execute cancellations and reassignments.
3. **Mandatory Cancellation Reason**: Cancellations require a non-empty, meaningful justification (`>= 3` characters), enforced on the backend.
4. **Maximum 2 Reassignments per Requirement**: Prevents unbounded vendor churn and signals high-risk events requiring manual escalation.
5. **24-Hour Pre-Event Cutoff**: Reassignments are prohibited within 24 hours of `eventStartTime` to protect on-site execution reliability.
6. **Strict `ACTIVE`-Only Replacement Pool**: Cancelled, already booked, or previously replaced proposals are permanently locked from future reassignment on that requirement.
7. **Append-Only Audit Trail**: Every booking creation, cancellation, client request, and reassignment writes an immutable `AuditLog` record.

---

## 2. System Architecture

```
+-------------------------------------------------------------------------+
|                    Next.js 15 App Router (Frontend)                     |
|   Command Dashboard   |   Requirement Dossier   |   Audit Ledger        |
|   Role Switcher (`x-role: admin | client`) -> lib/api.js                |
+------------------------------------+------------------------------------+
                                     | REST (JSON over HTTP/HTTPS)
                                     v
+-------------------------------------------------------------------------+
|                     Express.js REST API (Backend)                       |
|   Helmet + CORS + RateLimit -> attachActor -> requireRole -> Validators |
|   Controllers -> Services (requirementService, bookingService)          |
+------------------------------------+------------------------------------+
                                     | Mongoose + Transactions / OCC
                                     v
+-------------------------------------------------------------------------+
|                        MongoDB 8.x / Atlas                              |
|  requirements | proposals | bookings (partial unique index) | audit_logs|
+-------------------------------------------------------------------------+
```

### Why Historical Bookings Are Never Overwritten
Overwriting a single booking field or document loses:
- Which professional originally committed and at what quoted price.
- Why the booking failed (`cancellationReason`) and the exact timestamp (`cancelledAt`).
- Accountability for who cancelled and who approved the replacement (`cancelledByActor`, `assignedByActor`).
- Financial reconciliation, refund disputes, and vendor reliability scoring.

Instead, each reassignment appends a new `Booking` record linked to its predecessor via `previousBookingId`, `replacedProfessionalId`, and `reassignmentSequence`.

---

## 3. Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, JavaScript, Tailwind CSS, Lucide React
- **Backend**: Node.js, Express.js, JavaScript, Mongoose, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB (replica-set transactions in Atlas/production + atomic optimistic fallback on standalone local `mongod`)
- **Testing**: Node.js native test runner (`node --test`) + Supertest against real MongoDB

---

## 4. Database Schema & Relationships

### Collections
1. **`requirements`**
   - `title`, `category`, `city`, `eventStartTime`, `status` (`OPEN`, `BOOKED`, `NEEDS_REASSIGNMENT`, `COMPLETED`, `CANCELLED`), `description`
   - `activeBookingId` (ObjectId ref `Booking`, `null` when awaiting reassignment)
   - `reassignmentCount` (default `0`), `maxReassignments` (default `2`), `version` (optimistic concurrency token)
   - Indexes: `{ status: 1, eventStartTime: 1 }`, `{ city: 1, category: 1 }`, `{ eventStartTime: 1 }`

2. **`proposals`**
   - `requirementId` (ObjectId ref `Requirement`), `professionalId`, `professionalName`, `professionalSpecialty`, `quoteAmount`, `status` (`ACTIVE`, `BOOKED`, `CANCELLED`, `REPLACED`), `statusReason`
   - Indexes: `{ requirementId: 1, status: 1 }`, unique `{ requirementId: 1, professionalId: 1 }`, `{ requirementId: 1, quoteAmount: 1 }`

3. **`bookings`**
   - `requirementId`, `proposalId`, `professionalId`, `professionalName`, `quoteAmount`
   - `status` (`CONFIRMED`, `CANCELLED`), `bookingType` (`INITIAL`, `REASSIGNMENT`), `reassignmentSequence`
   - `previousBookingId`, `replacedProfessionalId`, `replacedProfessionalName`
   - `cancellationReason`, `cancelledAt`, `cancelledByRole`, `cancelledByActor`
   - `cancellationRequestedAt`, `cancellationRequestedReason`, `cancellationRequestedBy`
   - `assignedByRole`, `assignedByActor`
   - **Concurrency Indexes**:
     - Partial unique index on `{ requirementId: 1 }` where `{ status: 'CONFIRMED' }` (prevents two admins from simultaneously confirming two bookings for the same requirement).
     - Unique index on `{ proposalId: 1 }` (prevents a proposal from ever being booked twice).
     - `{ requirementId: 1, reassignmentSequence: 1, createdAt: 1 }`

4. **`audit_logs`**
   - `action` (`BOOKING_CREATED`, `BOOKING_CANCELLED`, `REQUIREMENT_REASSIGNED`, `CANCELLATION_REQUESTED`, `SEED_INITIALIZED`)
   - `requirementId`, `bookingId`, `previousBookingId`, `proposalId`, `actorRole`, `actorId`, `reason`, `details`, `createdAt` (immutable)
   - Mongoose pre-hooks reject `updateOne`, `updateMany`, `findOneAndUpdate`, `deleteOne`, `findOneAndDelete`.

---

## 5. Reassignment Lifecycle

```
[Booking #0 CONFIRMED] (Proposal A: BOOKED)
          |
          |  POST /api/bookings/:id/cancel (Admin + mandatory reason)
          v
[Booking #0 CANCELLED] (Proposal A: CANCELLED, Requirement: NEEDS_REASSIGNMENT)
          |
          |  POST /api/requirements/:id/reassign (Admin + ACTIVE Proposal B)
          |  Checks: activeBookingId == null, count < 2, > 24h before event, Proposal B == ACTIVE
          v
[Booking #1 CONFIRMED] (Booking #0 preserved, Proposal A -> REPLACED, Proposal B -> BOOKED)
```

---

## 6. API Documentation

All operational routes read `x-role: admin | client` (defaults to `client` if omitted) and optional `x-actor`.

| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | DB status, transaction mode, guardrail config |
| `GET` | `/api/requirements` | Client / Admin | Dashboard telemetry + paginated requirements |
| `GET` | `/api/requirements/:id` | Client / Admin | Requirement detail + computed guardrails |
| `GET` | `/api/requirements/:id/proposals` | Client / Admin | Proposals with eligibility flags & reasons |
| `GET` | `/api/requirements/:id/history` | Client / Admin | Chronological booking ledger + scoped audit logs |
| `POST` | `/api/bookings/:id/cancel` | **Admin only** | Cancels confirmed booking (`{ reason }`) |
| `POST` | `/api/bookings/:id/request-cancellation` | Client / Admin | Logs client cancellation request (`{ reason }`) |
| `POST` | `/api/requirements/:id/reassign` | **Admin only** | Assigns ACTIVE proposal (`{ proposalId, reason? }`) |
| `GET` | `/api/admin/audit-logs` | **Admin only** | Paginated system-wide audit logs |

### HTTP Status Codes
- `200`: Retrieval, cancellation, or cancellation request succeeded
- `201`: Replacement booking created
- `400`: Malformed ObjectId, invalid `x-role`, missing/short cancellation reason
- `403`: Insufficient role permissions (e.g., `client` calling `/cancel`, `/reassign`, or `/admin/audit-logs`)
- `404`: Requirement, booking, or proposal not found
- `409`: Business rule or concurrency conflict (already cancelled, reassignment cap, 24h cutoff, `CANCELLED`/`REPLACED`/`BOOKED` proposal, foreign proposal, concurrent modification)
- `500`: Unexpected server error

A ready-to-import Postman collection is located at:
`backend/postman/GoPratle-Booking-Reassignment.postman_collection.json`

---

## 7. Local Setup & Running

### Prerequisites
- Node.js 20+ (tested on Node v24.13.0)
- MongoDB 7+ or MongoDB Atlas URI

### Environment Variables

**Backend (`backend/.env`)**:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/gopratle
CORS_ORIGIN=http://localhost:3000
REASSIGNMENT_CAP=2
REASSIGNMENT_CUTOFF_HOURS=24
MONGODB_TRANSACTIONS=auto
```

**Frontend (`frontend/.env.local`)**:
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api
```

### Installation, Seeding & Running
```bash
# 1. Backend setup
cd backend
npm install
npm run seed
npm run dev

# 2. Frontend setup (in a new terminal)
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Running Automated Backend Tests & Postman Collection
Automated integration tests use a separate `gopratle_test` database so local seeded data is unaffected:
```bash
cd backend
npm test
```

To execute the Postman collection from the CLI via Newman (while the backend server is running):
```bash
cd backend
npm run seed
npm run postman
```

---

## 8. Deployment Instructions

### Database (MongoDB Atlas)
1. Create an M0/dedicated cluster on MongoDB Atlas (replica set enabled by default, so multi-document MongoDB transactions run automatically with `MONGODB_TRANSACTIONS=auto`).
2. Create a database user and whitelist deployment egress IPs.

### Backend (Render)
1. Create a Web Service pointing to `backend/` (or use `backend/render.yaml`).
2. Build Command: `npm install` | Start Command: `npm start` | Health Check Path: `/api/health`.
3. Set `MONGODB_URI`, `CORS_ORIGIN=https://<your-vercel-domain>.vercel.app`, `MONGODB_TRANSACTIONS=auto`.
4. Run `npm run seed` once via Render Shell to populate initial demo records.

### Frontend (Vercel)
1. Import repository in Vercel with Root Directory set to `frontend`.
2. Set `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com/api`.
3. Deploy and verify `/api/health` badge shows `API connected · replica-tx`.

---

## 9. Known Limitations & Production Roadmap

### Known Assignment Limitations
- **Simulated Authorization (`x-role` header)**: Used per assignment specification for easy Admin/Client testing. It is **not** production authentication because any HTTP client can spoof headers.
- **Standalone Local MongoDB**: Local non-replica MongoDB instances do not support multi-document transactions; `runWithTransaction` detects this in `auto` mode and falls back to atomic `findOneAndUpdate` + optimistic versioning + partial unique indexes + explicit compensation.

### Production Improvements
1. **Authentication & RBAC**: Replace `attachActor` with signed JWT / HTTP-only session verification (e.g., Auth0/Clerk/custom OAuth2) and fine-grained admin permission scopes.
2. **Professional Availability & Calendar Locks**: Query real-time professional calendar availability before listing or confirming a replacement.
3. **Payments & Escrow (Razorpay)**: Handle partial refunds, cancellation penalties, escrow release, and price-delta settlement when replacement quotes differ.
4. **Idempotency Keys**: Require `Idempotency-Key` headers on `POST /cancel` and `POST /reassign` to safely handle mobile/network retries.
5. **Notifications & Booking Expiry**: Emit webhook/WhatsApp/email alerts on cancellation, and auto-expire stale `ACTIVE` proposals.
6. **Observability & WORM Audit Storage**: Ship structured JSON logs to OpenTelemetry/Datadog and stream `AuditLog` events to append-only object storage for compliance.
