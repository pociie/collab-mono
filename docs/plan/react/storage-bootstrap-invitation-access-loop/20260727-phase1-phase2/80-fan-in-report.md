# Phase 1 And Phase 2 Fan-In Report

## Decision

- Run ID: `20260727-phase1-phase2`
- Result: `accepted_with_bounded_follow_ups`
- Phase 1 status: accepted first security-control slice
- Phase 2 status: accepted invitation-domain and directory-port slice
- Phase 3 status: full writer stopped; bounded transport-capability slice
  authorized
- Fan-in date: `2026-07-27`

## Execution Matrix

| Lane                                 | Status               | Task                | Dispatch           |
| ------------------------------------ | -------------------- | ------------------- | ------------------ |
| Phase 1 Admin security control plane | completed            | `task_0a5aab5395e8` | `ctx_efc2d127551e` |
| Phase 2 Team invitation domain       | completed            | `task_42863f612164` | `ctx_6598944590d5` |
| Phase 1 fan-in correction            | completed            | `task_50ad056e9f2a` | `ctx_187bf4db8804` |
| Phase 2 fan-in correction            | completed            | `task_04cbae19a6fb` | `ctx_51e3939331ba` |
| Phase 3 Obsidian readiness review    | completed            | `task_0c69aa49b2cf` | `ctx_ef6201699b0c` |
| Synthesis and validation             | coordinator executed | n/a                 | n/a                |

Every dispatch has a matching materialized file set and tracked
`worker_done`. The coordinator inspected the implementations, rejected an
initial Team directory-shape warning and retry weakness, and accepted the
corrected versions only after rerunning the package and architecture checks.

## Accepted Phase 1 Capability

The Admin package now owns a transport-neutral security-control capability:

- bootstrap state and revision CAS;
- one-winner bootstrap claim and short-lived setup session;
- opaque normal session issue, lookup, rotation, expiry, and revocation;
- independent `storage:manage` grants;
- safe audit event vocabulary;
- strict SQLite control persistence with explicit transactional migrations,
  integrity/table/column checks, owner-only local permissions, and fail-closed
  startup;
- AES-256-GCM local secret persistence with versioned external keys, opaque
  references, authenticated reads, tamper rejection, and key rotation reads;
- redacted storage configuration metadata with bounded provider, origin,
  resource identifier, opaque secret reference, and revision CAS;
- secret replacement that preserves the opaque reference, raises its secret
  revision, and leaves neither old nor replacement plaintext in database
  bytes.

The capability remains intentionally unwired. Existing auth routes and cookies
have not changed.

## Accepted Phase 2 Capability

The Team Collaboration package now owns:

- a pure invitation value and lifecycle for `pending`, `redeeming`,
  `redeemed`, `revoked`, and `expired`;
- issue, rotate, revoke, claim, redeem, and stuck-redeeming decisions with
  explicit events and errors;
- owner-invitation rejection and injected seven-day expiry policy;
- storage-neutral inbound application capabilities;
- asynchronous stable-ID user, team, membership, project, and invitation
  directory ports;
- an in-memory idempotent adapter and focused domain/application contract
  tests;
- explicit `./inbound` and `./read-model` exposure without concrete adapter
  exports.

The first review found two defects and required correction:

1. invitation use cases were moved from a non-standard
   `application/invitation` directory to
   `application/use-cases/invitation`;
2. duplicate redemption now returns the terminal record before directory
   mutation, while a failure during a `redeeming` attempt remains safely
   retryable.

Issue intent now compares `createdAt`, and rotation retry identity includes its
actor. The final component shape fitness has no warning.

## Cross-Lane Boundary Review

- Team domain/application imports no Admin, SQLite, crypto, React, NestJS, or
  storage SDK code.
- Admin security domain/application imports no Team, React, NestJS, SDK, or
  concrete SQLite/crypto types.
- Invitation plaintext codes, hashes, and sessions are absent from the Team
  domain.
- Bootstrap/session plaintext tokens are returned only at issue time and only
  digests are stored.
- Storage metadata contains an opaque secret ID rather than a credential.
- No root workspace, TypeScript reference, governance, CI, Web, Board,
  Notion, or Workspace file was changed by these lanes.

## Residual Phase 1/2 Risks

These are not hidden by acceptance:

- Storage secret replacement and audit append use separate adapter
  transactions. Phase 4 must use a durable prepared/committed/failed operation
  and may not claim cross-adapter atomicity from this slice.
- The current redacted configuration represents one selected resource
  identifier. Provider provisioning that discovers multiple Notion databases
  must extend this through a bounded non-secret resource model, not a free-form
  metadata blob.
- Invitation security records, code hashing/pepper, rate limits, and atomic
  public-code claim still belong to the Admin control plane in later
  invitation integration.
- Team directory `upsertInvitation` is idempotent by stable ID but is not yet a
  concrete revision-conditional external write. Phase 3 must provide conflict
  behavior for Obsidian.
- Event publication is not an outbox. Later durable composition must prevent a
  persisted state transition and lost event from being presented as fully
  delivered.
- Existing personal model credentials in project storage remain a required
  separate migration before credential-safety completion can be claimed.

## Phase 3 Gate Decision

The repository-local clients cannot satisfy Phase 3 as written:

- they expose unconditional GET/PUT only;
- they discard response headers;
- they do not negotiate plugin/patch dialect;
- they do not expose DELETE;
- Team initialization can treat malformed reads as absence and hide failed
  writes.

Upstream primary-source evidence for
`coddingtonbear/obsidian-local-rest-api` version `5.0.2` proves a bounded path:

- document maps return a content-hash `version`;
- patch dialect 2 accepts `ifMatch`/`If-Match`;
- mismatch returns `412` without mutation;
- `/vault/{path}` supports DELETE.

This authorizes only the preparatory Team Obsidian transport slice in
`30-phase3-obsidian-readiness.md`. It must pin the proven plugin version and
dialect, prove document-root YAML PATCH equivalence, map conflicts, and prove
sentinel cleanup using a fake loopback transport. Full schema reconciliation
and directory writes remain stopped until that slice passes.

## Accepted Next Action

Create a separate `20260727-phase3-transport` run with one Team outbound-adapter
writer owning only:

- `adapters/outbound/obsidian/obsidian-api-client.ts`;
- a new internal Obsidian Vault transport contract;
- a focused fake-server transport test.

Workspace, Admin composition, schema reconciliation, public exports, runtime
configuration, and live Vault access remain excluded.
