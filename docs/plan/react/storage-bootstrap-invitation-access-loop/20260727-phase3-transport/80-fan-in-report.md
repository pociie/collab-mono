# Phase 3 Transport Fan-In Report

## Decision

- Run: `20260727-phase3-transport`
- Date: `2026-07-27`
- Transport slice: **accepted after correction**
- Phase 4 readiness audit: **accepted as a stop-and-routing packet**
- Live Obsidian compatibility: **not claimed**
- Next execution: Team reconciliation and Admin journal may run in parallel
  because their owners and write scopes do not overlap.

## Proven Transport Contract

The accepted Team-internal transport now:

1. accepts exactly Obsidian Local REST API plugin `5.0.2`;
2. declares markdown-patch dialect `2` and fails closed for missing or
   unsupported version information;
3. reads the document-map content-hash revision before reading content;
4. replaces a document root only with conditional PATCH, never conditional
   PUT;
5. forwards the revision as `If-Match` and maps `412` to a non-retried
   conflict;
6. preserves distinct safe error kinds for not-found, unauthorized, conflict,
   read-only, unavailable, invalid response, and unsupported version;
7. permits unconditional DELETE only for its generated sentinel namespace;
8. performs sentinel write, exact readback, permanent delete, repeated cleanup,
   and post-delete absence verification;
9. returns `cleanup_required` when cleanup cannot be proven;
10. keeps credentials, paths, response bodies, and Vault content out of
    diagnostics.

No public export, runtime composition, Workspace client, Admin module, Web
application, environment file, or root configuration changed.

## Coordinator Correction

The initial worker result tested root-PATCH YAML equivalence only for
`collab-teams`. That did not meet the readiness packet's requirement for every
canonical Team envelope.

Correction task `task_6e4e4062e402`, dispatch `ctx_ab20a2b14996`, changed only
the focused test and added typed, representative coverage for:

- `collab-users`;
- `collab-teams`;
- `collab-memberships`;
- `collab-projects`;
- `collab-personal-settings`;
- `collab-work-areas`;
- `collab-agents`.

Each case asserts the exact PATCH method, root target, dialect, operation,
revision, content type, absence of PUT, and YAML parse-semantic equivalence.

## Phase 4 Readiness Decision

The parallel readiness audit confirms that Admin is the sole durable
cross-runtime coordinator, but full Phase 4 remains stopped.

The following gaps must not be hidden by controller sequencing:

- Team lacks an async, restart-safe first user/team/owner/project initializer;
- no accepted Obsidian or Notion directory adapter implements the stable-ID
  directory ports;
- Workspace's current storage test may provision as a side effect and does not
  return bounded reconciliation receipts;
- Admin lacks a durable `prepared`/`committed`/`failed` bootstrap-operation
  journal;
- completion response-loss and session/recovery reissue semantics are not
  frozen;
- Admin must not import Board and create an application dependency cycle.

The smallest safe Phase 4 slice is therefore the Admin-only durable journal
described in `30-phase4-readiness.md`. It does not wire HTTP or call external
services.

## Authorized Parallel Successors

### Lane A: Phase 3 Team reconciliation

May own only the contingent Team paths selected by the readiness packet:

- `team-obsidian.adapter.ts`;
- `team-contracts.ts`;
- the Team directory port only for an explicitly bounded work-area
  collaboration;
- `team-obsidian-provisioning.test.ts`.

It must add strict schema inspection, unknown-version stop, complete canonical
file reconciliation including `agents.collab.yaml`, conditional stable-ID
upserts, bounded per-file receipts, conflict handling, and retry/resume tests.
It must use the accepted transport and must not fall back to ambiguous
`listDirectory`, `fileExists`, or unconditional shared-file PUT.

### Lane B: Phase 4A Admin journal

May own only the Admin security-control files selected by
`30-phase4-readiness.md`. It must add the bounded operation vocabulary,
idempotency binding, revision CAS, partial receipt persistence, restart-safe
resume, and one atomic local commit that:

- marks the operation committed;
- makes bootstrap ready terminal;
- grants independent `storage:manage`;
- disables setup mutation authority;
- appends safe audits.

It must not wire HTTP, issue completion credentials, call Team/Workspace/Board,
or claim an external distributed transaction.

## Residual Risks

- Normal package tests use a fake loopback server; no disposable real plugin or
  Vault characterization was performed.
- The exact-version decision intentionally rejects later plugin versions until
  separately characterized.
- Existing legacy Team and Workspace callers still use unconditional writes.
  Acceptance of this internal transport does not migrate them.
- HTTPS certificate verification remains disabled by the legacy client for
  configured HTTPS endpoints; that pre-existing trust decision remains
  unresolved.
- Notion reconciliation, Workspace-safe provisioning, Board internal transport,
  completion exchange, and production route authorization remain later gates.

## Gate

Phase 3 transport is accepted. Full Phase 3 and full Phase 4 are not complete.
The two authorized successors may execute concurrently, followed by a serial
coordinator fan-in before any external-service composition or HTTP wiring.
