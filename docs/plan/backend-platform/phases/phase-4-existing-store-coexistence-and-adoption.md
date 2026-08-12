# Phase 4: Existing-store Coexistence And Adoption

- Phase ID: `phase-4-existing-store-coexistence-and-adoption`
- Plan status: `planned`
- Plan ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md`
- Phase revision: `1`
- Owner: `backend-storage-adoption-decision-owner`
- Predecessor phase: `phase-3-production-container-and-migration-delivery`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/backend-platform-adoption/phase-4/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Use evidence from the production-capable Reporting pilot to decide, without a
big-bang migration, how each remaining in-memory, Notion, Obsidian, SQLite,
Redis, and Dapr-backed data class should coexist with or adopt PostgreSQL.
Produce executable follow-up handoffs; do not implement multiple bounded
contexts inside this phase.

## Entry Gate

- Phase 3 completed with an accepted platform, migration delivery, operational
  evidence, and no unresolved pilot data integrity issue.
- The current storage baseline is refreshed and each affected module has a
  named owner.
- Provider/data inspection is read-only and authorized; sensitive data is not
  copied into tracked evidence.
- The issue-planning loop and knowledge publication contract are available for
  executable follow-up creation.

## Inputs And Evidence

Use the accepted pilot outcomes and costs, current storage ports/compositions,
provider provisioning/synchronization behavior, SQLite schemas and local-state
semantics, Redis/Dapr adapter contracts, restart/recovery requirements,
production topology, data classification, usage/volume observations, and
owner/product decisions.

## Owned Scope

- Refresh the disposition for every data class in the baseline.
- Classify each as `retain`, `migrate`, `synchronize`, `cache`, `ephemeral`,
  `retire`, or `unresolved`, with authority and rationale.
- Define migration/synchronization prerequisites: identities, direction,
  conflict policy, idempotency, checkpointing, backfill, verification,
  dual-write/read switch, rollback, and data retention.
- Decide whether Admin local control SQLite and Agent Runtime workspace SQLite
  remain local modes or require separate shared-store plans.
- Decide whether Conversation Redis adapters are cache/coordination or durable
  persistence and whether in-memory runtime records need restart durability.
- Create one executable GitHub handoff and individual plan per accepted bounded
  follow-up, with dependencies and stop gates.
- Update durable knowledge and module responsibility documents for accepted
  dispositions.

## Non-Scope

- Implementing Team, Workspace, Admin, Agent Runtime, and Conversation
  migrations in one phase or branch.
- Copying, dual-writing, deleting, or switching live data.
- Replacing Notion or Obsidian merely because PostgreSQL is operational.
- Migrating local SQLite data without security, portability, and ownership
  approval.
- Promoting Redis or Dapr to canonical storage from adapter existence alone.
- Closing follow-up issues because this decision phase completes.

## Allowed Task Kinds

Allow read-only discovery, bounded provider/schema inventory with authorization,
decision and plan authoring, independent domain/security/operations validation,
GitHub issue planning, knowledge publication, one bounded correction per
fingerprint, and transition-only work. Data mutation is forbidden.

## Execution Contract

1. Re-run knowledge discovery and source inventory for each store; bind exact
   page and source revisions.
2. For each data class, name canonical writer, read consumers, durability,
   consistency, availability, locality, sensitivity, retention, recovery, and
   external-edit behavior.
3. Compare retain versus migrate versus synchronize. A technology-consistency
   preference cannot override provider-visible behavior or local-only product
   value.
4. For Notion/Obsidian, define authored-source direction, identity mapping,
   change detection, offline edits, conflict ownership, and provider outage
   behavior before proposing PostgreSQL canonicalization.
5. For SQLite, separate Admin security/control data from Agent Runtime local
   session/work-history data; require distinct decisions and migration plans.
6. For in-memory data, separate intentional ephemeral coordination/test doubles
   from accidental process-restart loss.
7. For Redis/Dapr, define cache rebuild, TTL, delivery/state semantics, and
   failure behavior; do not call them durable without evidence.
8. Route every accepted implementation through its own issue and, when
   multi-phase, its own roadmap plus individual phase contracts.

## Observation

Observe owner decisions, data classifications, source revisions, volumes and
change rates where authorized, restart/outage behavior, identity conflicts,
provider rate limits, migration cost/risk, pilot performance/operational cost,
follow-up dependencies, issue/plan links, knowledge digests, and unresolved
questions.

## Completion Contract

- Every baseline data class has an owner and accepted disposition or a typed
  unresolved blocker.
- Notion/Obsidian, Admin SQLite, Agent Runtime SQLite, Conversation
  in-memory/Redis, Reporting, Dapr, and unit-test doubles are not conflated.
- Every accepted migration/synchronization outcome has one bounded executable
  handoff with authority, dependencies, entry/stop gates, compatibility,
  validation, rollback, and completion evidence.
- Project knowledge and relevant owner docs reflect accepted dispositions and
  preserve unknowns.
- No data or runtime was mutated and independent reviewers accept the exact
  decision candidate.

## Stop Conditions

Stop for unknown canonical writer, missing data owner, inaccessible or unsafe
source, sensitive-data exposure, unresolved identity/conflict semantics,
provider behavior contradiction, absent rollback, combined cross-context scope,
issue duplication, knowledge target drift, or any attempt to infer migration
authority from the Reporting pilot.

## HITL Conditions

Require product/domain owner decisions for authored-source authority and user
workflow changes; security owner decisions for secrets/control data; operations
owner decisions for retention, backup, and availability; and explicit effect
authority for provider queries beyond accepted read-only inventory or any data
mutation.

## Worker Settlement

One decision owner synthesizes. Per-module reviewers remain read-only unless
assigned disjoint draft paths. Before completion, shared knowledge/issue/plan
publication has one settled owner, provider records are re-read, no duplicate
handoff exists, and all phase tasks and temporary evidence resources settle.

## Validation

Run artifact/reference knowledge fitness, link and format checks, issue-planning
contract validation for created handoffs, phase-plan checks for any selected
multi-phase follow-up, module documentation fitness for changed READMEs, and
`npm run fitness` when governance or module contracts change.

## Retry And Replan

Fingerprint by data class, authority question, source/catalog digest, decision
candidate, and rejection reason. A changed source digest permits one
reassessment. Two identical rejections or three total phase rejections require
replan or human resolution rather than more equivalent audits.

## Blocked External Policy

Missing provider access, product decision, data classification, usage evidence,
or owner response is recorded with exact affected data classes, owner, blocker
digest, and wake condition. Unchanged blockers remain visible and create no new
equivalent tasks or issues.

## Transition And Successor

This is the final roadmap phase. A completion transition records all accepted
dispositions and follow-up handoffs, settles resources, and leaves no phase
selected. Each implementation follow-up starts only through its own selected
plan; this transition grants none of them source or effect authority.

## Rollback

Supersede incorrect decisions and follow-up handoffs while preserving their
history and relationships. Reopen discovery when source or product authority
changes. Since this phase performs no data mutation, rollback never deletes or
rewrites provider, SQLite, Redis, Dapr, or PostgreSQL data.

## Evidence

Retain sanitized per-data-class decision records, source/catalog digests,
owner/validator decisions, pilot evidence refs, issue and plan identities,
knowledge publication receipts, exact candidate commit/tree, settlement, and
final transition record.

## Outputs

Produce the accepted coexistence/adoption matrix, separately scoped follow-up
issues and plans, refreshed knowledge and owner documentation, unresolved
blocker register, final validation/settlement evidence, and one roadmap
completion or typed replan/blocked decision.
