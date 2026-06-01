# Chronicle • Audit-First Resource Management Engine

**Production-grade demonstration of an immutable, event-sourced resource management platform.**

This is a fully interactive single-page React + TypeScript + Tailwind application that simulates a complete enterprise **Audit-First Resource Management System** built on Event Sourcing + CQRS principles.

## What is Chronicle?

Chronicle treats **every change as an immutable event**. No mutable database rows. The current state of resources, locations, inventory, and approvals is derived by replaying the ordered, tamper-evident event log.

### Key Differentiators
- Immutable audit trail with cryptographic-style chained hashes
- Before/after state visualization on every event
- "As-of" historical queries (simulated)
- Approval workflows and policy enforcement (UI simulation)
- Reconciliation tools, drift detection indicators, and compliance exports
- Real-time derived projections (resources list, metrics, charts)
- Evidence attachment points and reason codes on every action

## Architecture Simulated

- **Command side**: Forms and action buttons validate and emit domain events (ResourceCreated, CheckedOut, MaintenancePerformed, etc.)
- **Event Store**: Append-only log with versioned events, actor identity, correlation IDs, hashes, and metadata
- **Read Models / Projections**: Resources list and dashboard cards are derived from events
- **Audit Explorer**: Full filterable timeline with side-by-side diff viewer
- **Tamper Evidence**: Every event contains a hash and previous hash. "Verify Integrity" performs a chain check

## Tech Stack (Frontend Demo)

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Zustand** for state (simulating event store + projections)
- **Recharts** for analytics
- **Framer Motion** for smooth transitions
- **Sonner** for toast notifications
- **date-fns** for formatting
- **Lucide React** icons

*(In a real implementation this would be paired with ASP.NET Core 9, MediatR, EF Core, PostgreSQL event store, OpenSearch, RabbitMQ, etc.)*

## Major Features Implemented

- **Dashboard**: Live metrics, movement trends, resource pie, risk indicators
- **Resource Catalog**: Searchable table with status, condition, last event
- **Resource Detail Drawer**: Current state, full history, quick actions
- **Audit Trail**: Filterable immutable log with full event context, diffs, metadata, and hash chain
- **Action Wizards**: Check-out, maintenance, adjustment — each creates a new event
- **Location Hierarchy**: Visual capacity tracking
- **Approvals Queue**: Mock elevated permission flows
- **Reports & Analytics**: Shrinkage, overdue, "what changed since last audit"
- **Integrity Verification**: Full chain validation with mock Merkle-like root
- **Dark Enterprise Theme**: Polished, accessible, keyboard friendly

## Getting Started

```bash
# Install dependencies (already done)
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Open [http://localhost:5173](http://localhost:5173)

## Demo Workflows to Try

1. **Explore Dashboard** — Observe live metrics derived from events
2. **Go to Resources** — Click any row to open detail
3. **Perform an Action** — Use the ACT button to trigger events (Check Out, Maintenance, etc.)
4. **View Audit Trail** — See the newly appended event at the top with full context
5. **Open Event Detail** — Inspect before/after, hashes, metadata, and replay option
6. **Verify Chain** — Click VERIFY INTEGRITY in sidebar or footer
7. **Create New Resource** — Use the NEW RESOURCE button
8. **Switch between views** to see reports, locations, and approvals

## Project Structure

```
/src
  App.tsx                 # Main application with all views
  store.ts                # Zustand store simulating event store + projections
  utils/cn.ts             # Tailwind class merging utility
/index.html
/vite.config.ts
```

## Event Sourcing Concepts Demonstrated

- **Immutability**: Events are never changed. Corrections would be compensating events.
- **Idempotency & Versioning**: Each resource tracks its version from the event stream.
- **Replayability**: The resource list can be rebuilt by replaying all events (simulated).
- **Auditability**: Every action records who, what, when, why, before state, after state, device metadata.
- **Tamper Evidence**: Chained hashes. The verification function walks the chain.
- **CQRS**: UI commands update the event log; separate read models power the dashboard and tables.

## Future Enhancements (Real Implementation)

- Real PostgreSQL event store with append-only tables
- .NET 9 CQRS with MediatR + FluentValidation
- OpenSearch for full-text event and resource search
- RabbitMQ for integration events and background projection rebuilds
- React + Next.js 15 frontend with TanStack Query and server components
- Docker Compose with all services (Postgres, Redis, OpenSearch, RabbitMQ)
- Comprehensive test suite (unit, integration, contract)
- Offline support with conflict-free replicated data types for field use
- ABAC + RBAC with policy engine
- Real Merkle trees for daily audit batch verification

## Security & Compliance Posture

- All actions logged with actor, IP simulation, session ID, correlation ID
- Consent tracking could be modeled as events
- Granular permissions (approvals required for high risk actions)
- Exportable audit packages ready for internal or regulatory review

---

**This demo was built as a portfolio-grade demonstration of a sophisticated enterprise system.** 

It showcases how a modern audit-first platform should feel: trustworthy, explainable, observable, and delightful to use even for the most critical operational and compliance workflows.

Clone it. Run it. Extend the store with more event types and domain rules. The foundation is solid.

**Made to illustrate what a true Event-Sourced Resource Management platform looks like in 2026.**

*License: MIT*
