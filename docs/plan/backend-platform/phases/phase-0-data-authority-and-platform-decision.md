# Phase 0: Data Authority And Platform Decision

- Phase ID: `phase-0-data-authority-and-platform-decision`
- Plan status: `completed`
- Plan ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md`
- Phase revision: `1`
- Owner: `backend-platform-architecture-owner`
- Predecessor phase: `none`
- Successor phase: `phase-1-reporting-postgresql-pilot`
- Canonical state ref: `.collab/memory/backend-platform-adoption/phase-0/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Convert the observed storage inventory and proposed stack into accepted,
bounded architecture decisions before dependencies, schemas, or runtime code
change. Select or reject Reporting as the pilot and freeze the compatibility,
ownership, version, migration, and delivery constraints that Phase 1 must obey.

## Entry Gate

- The roadmap and all phase documents pass documentation validation and a full
  readiness review selects this exact phase revision.
- The backend persistence baseline is refreshed against the selected Git base.
- One architecture decision owner and the owners of Reporting, Team,
  Workspace, Admin, Agent Runtime, Conversation, infrastructure, and deployment
  can review decisions that affect them.
- The worktree preflight proves one writer for the selected decision paths.

## Inputs And Evidence

- `knowledge:system:backend-persistence-baseline` at a refreshed revision.
- `knowledge:architecture:nestjs-prisma-postgresql-platform` with current
  official vendor sources.
- Current module boundary map, package READMEs, repository ports, composition
  bindings, manifests, lockfile, CI, deployment, and infrastructure inventory.
- Data classification, current deployment topology, expected replica count,
  recovery objectives, and known Notion/Obsidian/SQLite usage supplied by the
  responsible owners.

## Owned Scope

- ADR for service-owned versus shared Prisma schema/client topology.
- ADR for the first pilot and its exact data authority.
- NestJS major-version disposition for the pilot: retain current major or
  perform a separately approved upgrade.
- Compatible Prisma, `@prisma/adapter-pg`, `pg`, `@nestjs/config`, Zod,
  Testcontainers, PostgreSQL image, and Docker/Compose baselines.
- Configuration key ownership, secret boundary, pool budget, health/readiness,
  migration delivery, backup, and rollback ownership.
- Per-data-class disposition: `retain`, `pilot`, `migrate-later`,
  `synchronize-later`, or `unresolved`.
- Phase 1 public-contract and behavioral compatibility matrix.

## Non-Scope

- Installing dependencies or generating Prisma Client.
- Adding a Prisma schema or migration.
- Connecting to, introspecting, copying, or mutating live databases or provider
  data.
- Upgrading NestJS as an incidental part of planning.
- Selecting PostgreSQL for Team, Workspace, Admin, Agent Runtime, or
  Conversation solely because Reporting is accepted as a pilot.
- Changing root workspaces, TypeScript references, CI, Compose, or deployment.

## Allowed Task Kinds

Allow read-only inventory, architecture decision drafting, owner review,
independent decision validation, one bounded correction per distinct rejection
fingerprint, and a transition-only task after acceptance. Source implementation
and external data mutation are forbidden.

## Execution Contract

1. Refresh the storage and dependency inventory from the frozen base.
2. Classify each store by data class, canonical writer, durability, sharing,
   security, consistency, recovery, and provider-edit semantics.
3. Evaluate at least service-owned schemas, a shared platform package with
   service-owned schemas, and a global schema. Record why the accepted option
   preserves bounded contexts.
4. Evaluate Reporting and at least one counter-candidate against change size,
   port maturity, restart loss, migration complexity, and provider coupling.
5. Select compatible dependency and PostgreSQL image majors with a reproducible
   installation/typecheck spike that does not enter the delivery branch unless
   explicitly accepted as phase evidence.
6. Define Phase 1's exact schema, repository/event-journal boundary, pool,
   configuration, failure, migration, test, and rollback contracts.
7. Obtain distinct owner and independent architecture validation receipts.

## Observation

Observe exact base and tree, package dependency constraints, framework/compiler
compatibility, port and public-surface shapes, current data authorities,
deployment replica assumptions, pool budget, migration ownership, reviewer
decisions, unresolved alternatives, and changed source digests.

## Completion Contract

- Accepted ADRs name schema topology, pilot, data authority, dependency/image
  baselines, migration ownership, and production delivery ownership.
- The data-authority matrix covers every store listed in the baseline and leaves
  unresolved entries visibly blocked rather than silently defaulted.
- Reporting is accepted or replaced by a named pilot with an updated Phase 1
  contract.
- Phase 1 has an exact write set, compatibility matrix, focused validations,
  rollback boundary, and no unresolved decision that changes its design.
- Independent validation binds the candidate documents to the exact commit and
  tree.

## Stop Conditions

Stop on unknown canonical writer, conflicting owner decisions, inability to
separate domain/application from Prisma, required public API breakage without
approval, incompatible selected dependency majors, absent pool/migration/backup
owner, uncertain sensitive-data boundary, or selected-base drift.

## HITL Conditions

Require human or authorized architecture-owner decision for source-of-truth
selection, global versus service schema topology, public contract changes,
NestJS major upgrade, live data access, security-control storage changes,
production migration authority, destructive recovery, or acceptance of an
unresolved data-loss risk.

## Worker Settlement

All research and validation work is read-only or owns disjoint draft paths.
Before transition, every phase-owned task is terminal, draft ownership is
released, the integration worktree is clean after the candidate commit, and no
unresolved writer claims the ADR, roadmap, phase, or knowledge paths.

## Validation

Run the knowledge and reference fitness checks, format check for touched
documents, plan readiness analyzer, and phase document checker after the
roadmap is promoted to a supported active state with this phase selected.
Verify all local links and re-run dependency searches against the frozen base.

## Retry And Replan

A correction fingerprint is the ADR/claim/compatibility assertion plus selected
source digest. Retry only the rejected decision and its dependent validations.
Two occurrences of the same rejected fingerprint or three total rejections
supersede this revision and require a revised decision model or roadmap.

## Blocked External Policy

Record missing owner input, deployment topology, data classification, or
version-compatibility evidence with an owner, immutable blocker digest, and wake
condition. An unchanged blocker creates no new research or review task.

## Transition And Successor

The transition owner may select Phase 1 only after accepted decision receipts,
exact candidate validation, integration settlement, and a digest-bound
transition record. The transition record binds the selected pilot and Phase 1
revision; a passing format check or reviewer comment alone does not advance the
roadmap.

## Rollback

Supersede rejected ADRs and preserve the evidence and alternatives. Do not
discard commits or rewrite decision history. If the pilot or topology changes,
revise Phase 1 and rerun readiness before selecting it.

## Evidence

Retain sanitized ADRs, source inventory digest, owner decisions, compatibility
spike output, validation receipt, exact candidate commit/tree, worktree
settlement, and transition record outside mutable plan prose where required.

## Outputs

Produce accepted ADRs, a data-authority matrix, dependency/image compatibility
baseline, pilot compatibility contract, exact Phase 1 write set, validation
receipt, and either a completion transition or a typed blocked/replan decision.

The accepted outputs are consolidated in the
[Phase 0 decision summary](../phase-0-decision-summary.md). Mutable acceptance,
settlement, and transition evidence remains under the canonical state ref.
