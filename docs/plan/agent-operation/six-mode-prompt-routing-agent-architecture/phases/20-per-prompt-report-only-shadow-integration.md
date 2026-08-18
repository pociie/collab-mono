# Phase 20: Per-Prompt Report-Only Shadow Integration

- Phase ID: `phase-20-per-prompt-report-only-shadow-integration`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-prompt-routing-agent-architecture/00-roadmap.md`
- Phase revision: `1`
- Owner: `agent-runtime-and-chat-gateway-routing-owners`
- Predecessor phase: `phase-10-current-state-and-contract-alignment`
- Successor phase: `phase-30-calibration-and-control-promotion-decision`
- Canonical state ref: `.collab/memory/six-mode-prompt-routing-agent-architecture/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`
- Execution hold: `owner-directed; do not select, assign, or mutate runtime source until explicitly released`

## Purpose

Invoke the canonical Agent Runtime six-mode assessment exactly once for every
prompt opening, record full candidate/blocker evidence, and preserve the current
effective route through a fail-open report-only adapter.

## Entry Gate

- Phase 10 completed through an accepted digest-bound transition;
- the owner has explicitly released the runtime-integration hold and a
  transition has selected this exact phase revision;
- routing catalogs, cross-contract corrections, source owner map, and fixture
  corpus are immutable and accepted;
- one isolated writer owns the exact Agent Runtime and Chat Gateway paths;
- package-scoped tests and rollback switch criteria are fixed;
- admission enforcement and external effects remain denied.

## Inputs And Evidence

- accepted Phase 10 routing/reference/metric candidate;
- Agent Runtime operating-shape, purpose/workstream, capability, blocker,
  reassessment, and envelope policies;
- Conversation purpose and legacy route observations;
- Chat Gateway opening readiness, inbound ports, composition, and private
  observation adapter;
- exact all-mode, all-pattern, coordinator-only, mixed, and missing-context
  fixtures.

## Owned Scope

- expose a versioned Agent Runtime inbound assessment use case;
- translate sanitized Conversation/Gateway observations through an
  anti-corruption adapter;
- replace purpose-only mode derivation with the canonical structural assessment
  in the shadow path;
- emit one assessment or typed unavailable record per prompt;
- retain opaque trace joins and project only bounded routing metrics;
- keep the legacy route byte-for-byte effective and rollbackable.

## Non-Scope

- any runtime-source inspection that becomes mutation while the execution hold
  remains active;
- instruction-admission enforcement, mode-driven authority, live worker
  dispatch, source mutation based on the assessment, model/provider routing,
  public telemetry, or control promotion;
- making Conversation depend on Agent Runtime;
- copying prompt content, private reasoning, or high-cardinality identities into
  durable metrics.

## Allowed Task Kinds

- one isolated `runtime_writer` task;
- read-only `domain_boundary_reviewer`, `privacy_reviewer`, and
  `compatibility_reviewer` tasks after an immutable candidate exists;
- one bounded correction per changed failure fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Use a serialized writer pipeline: accepted contract -> Agent Runtime domain and
application port -> Chat Gateway ACL/composition -> private observation adapter
-> package checks -> exact-candidate independent review. Architecture selection
is report-only; no worker pattern is activated by this phase.

## Observation

Record assessment coverage, required-fact coverage, unavailable/reason-code
counts, selected execution mode, nullable architecture pattern, reassessment,
legacy mismatch, privacy, storage/restart behavior, validation, rollback, and
resource settlement. Keep request identity in private traces only.

## Completion Contract

- every supported prompt ingress reaches one versioned assessment seam exactly
  once;
- all required dimensions and six mode candidates are dispositioned;
- incomplete higher-precedence candidates return `require_context` rather than a
  lower-mode guess;
- direct response records `architectureRequired: false` and no invented
  pipeline;
- all six patterns enforce compatibility and activation prerequisites;
- effective legacy routing is unchanged in enabled, disabled, unavailable, and
  throwing-shadow cases;
- observations persist across restart through an owned adapter and expose only
  bounded metrics;
- rollback disables the shadow adapter without data or route migration.

## Stop Conditions

Stop on module-boundary inversion, source-policy duplication, effective-route
drift, hidden blocker fallback, privacy leakage, unbounded identity dimensions,
wrong-tree validation, or lifecycle uncertainty.

## HITL Conditions

Require HITL for a public API change, enforcement request, provider/model policy
change, unresolvable mixed-intent semantics, or compatibility waiver.

## Worker Settlement

Do not transition while any Phase 20 writer, reviewer, Dispatch, terminal,
contribution, validation, or integration projection is pending or unknown.

## Validation

Run Agent Runtime and Chat Gateway package-scoped typechecks/tests first, then
root `npm run typecheck` and `npm run fitness`. Bind parity, privacy, persistence,
and exact-ingress corpus results to one immutable candidate.

## Retry And Replan

Correct only the changed domain, ACL, adapter, fixture, or parity fingerprint.
Two identical rejections close that route; three phase rejections require
replan and HITL.

## Blocked External Policy

Record unavailable adapter capability or acceptance evidence with owner,
failure digest, and wake condition. Keep the effective route unchanged and do
not fabricate evidence.

## Transition And Successor

Select Phase 30 only from accepted report-only runtime evidence, exact candidate
identity, independent review, rollback proof, and complete resource settlement.

## Rollback

Disable the shadow assessment adapter and restore the last accepted report-only
composition. Do not alter the effective legacy route or delete observation
evidence needed for diagnosis.

## Evidence

Evidence includes exact ingress fixtures, assessment records, parity and
privacy results, persistence/restart evidence, bounded metric snapshots,
candidate commit/tree, reviews, and settlement.

## Outputs

- canonical per-prompt report-only assessment path;
- private trace and bounded metric projection;
- parity, rollback, and validation evidence;
- Phase 20 transition or typed blocker/replan record.
