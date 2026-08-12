# Phase 20: Checkpoint Router And Fixtures

- Phase ID: `event-supervision-checkpoint-router`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/event-driven-orchestration-supervision/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:execution-supervision`
- Predecessor phase: `event-supervision-policy-binding`
- Successor phase: `event-supervision-validation-delivery`
- Canonical state ref: `.collab/memory/plans/event-driven-orchestration-supervision/phase-20.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Materialize a deterministic report-only checkpoint decision and one bounded
inspection request from normalized orchestration facts.

## Entry Gate

Require accepted Phase 10 bindings, named schema/evaluator owners, privacy
boundary and an explicit separation between runtime discovery and evaluation.

## Inputs And Evidence

Use digest-bound Delivery, assignment, progress, liveness, bounded-activity,
declared-wait, lifecycle and inspector refs from canonical runtime evidence.

## Owned Scope

Own checkpoint and inspection-request schemas, standard-library router, tests,
skill protocol and sanitized startup-stall fixture.

## Non-Scope

Exclude live Orca discovery, message acknowledgement, worker/task mutation,
terminal input, Git mutation, gate resolution and enforcement promotion.

## Allowed Task Kinds

Allow schema implementation, deterministic evaluator implementation, focused
fixture validation and read-only adversarial review.

## Execution Contract

The evaluator consumes one immutable packet, validates exact keys and policy,
and returns one closed decision. It stores nothing and performs no external
effects. Each correction changes a test fingerprint before retry.

## Observation

Capture Delivery state, progress fingerprint/count, both progress clocks,
bounded activity, declared wait, worker identity, lifecycle divergence,
inspector state, decision and input digest.

## Completion Contract

Deliveries route before inspection; timeout alone never activates; one repeated
fingerprint may request one inspector; protected waits suppress it; exhausted
or inspected unchanged fingerprints route to replan/HITL; divergence routes to
lifecycle reconciliation.

## Stop Conditions

Stop for mutable snapshot input, raw sensitive payload, hidden shell effects,
multiple inspectors, unsupported decision vocabulary or schema/evaluator drift.

## HITL Conditions

Require HITL for new runtime authority, policy exception, repeated unchanged
inspector failure or any requested action outside the coordinator envelope.

## Worker Settlement

The recorded startup-stall worker is fenced once and not redispatched. Future
inspector resources follow the same release/retain/fence accounting.

## Validation

Run Python router tests, AJV schema fixtures, existing supervision tests,
intake tests and loop architecture checks on one candidate tree.

## Retry And Replan

At checkpoint two, change strategy through one inspector. At the configured
limit, close equivalent Task creation and route to replan/HITL.

## Blocked External Policy

Missing Node dependencies are environment-owned; install once from the lock,
record toolchain mismatch, and do not treat installation failure as a routing
defect.

## Transition And Successor

After focused validation and resource settlement, record the candidate digest
and activate `event-supervision-validation-delivery`.

## Rollback

Delete additive schemas, router and fixture. No runtime migration is required
because control strength remains report-only.

## Evidence

Keep test receipts and sanitized failure fingerprint. Do not retain raw
transcripts or provider payloads.

## Outputs

Produce validated schemas, router, regression fixture, knowledge update and
candidate commit/tree for Phase 30.
