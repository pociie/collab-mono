# Phase 20 — Runtime Projection Adapter

- Phase ID: `request-expression-20`
- Plan status: `completed`
- Plan ref: `docs/plan/loop-architecture/request-execution-expression-closure/00-roadmap.md`
- Phase revision: `1`
- Phase contract version: `1`
- Owner: `agent-runtime runtime-preparation owner`
- Predecessor phase: `request-expression-10`
- Successor phase: `request-expression-30`
- Canonical state ref: `.collab/memory/runtime/request-execution-expression-closure/request-expression-20`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Construct the accepted expression behind a no-effect adapter and make it
observable in existing runtime preparation without moving runtime ownership
into Loop Architecture source.

## Entry Gate

Require the validated Phase 10 contract, the named builder producer, the Agent
Runtime preparation consumer, native decision owners, a disable rollback, and
bilateral contract-test readiness.

## Inputs And Evidence

- exact request and Composition bytes and digests;
- selected mode and topology requirement;
- Phase 10 builder and validator; and
- optional Agent Runtime shadow input contract.

## Owned Scope

Own the no-effect shadow adapter, its tests, the optional typed runtime handoff,
and a trace record that cannot be interpreted as execution admission.

## Non-Scope

The adapter does not assign work, admit instructions, grant capability or
permission, activate effects, accept outcomes, settle resources, or install a
mandatory runtime guard.

## Allowed Task Kinds

Anti-corruption mapping, digest binding, typed optional-field integration,
trace projection, compatibility tests, and disable-path validation.

## Execution Contract

`request_execution_expression_shadow_adapter.cjs` is the producer. The
`runtimeExecutionPreparationUseCases` preparation boundary is the consumer.
The handoff is optional, report-only, content-bound, and independently
validated by the same Phase 10 checker.

## Observation

The runtime trace records only status, projection identity, digests, and
findings. It never stores request bodies or elevates `complete_expression` to
an execution permit.

## Completion Contract

The disabled path creates no expression; every six-mode and three-topology
combination reaches a ready report-only shadow; stale and private candidates
fail; the runtime consumer preserves the optional shadow without using it as
execution evidence.

## Stop Conditions

Stop on semantic loss, owner duplication, permission widening, unavailable
rollback, unbounded loading, or private/provider-specific state leakage.

## HITL Conditions

Require a separate decision for mandatory enforcement, provider integration,
external publication, or any effect-bearing consumer behavior.

## Worker Settlement

The integration owner owns all source writes. Runtime and architecture
analyses are read-only contributions and settle before generated inventories.

## Validation

Run the shadow-adapter suite, the Agent Runtime typecheck, preparation-material
tests, trace tests, and Phase 10 expression tests.

## Retry And Replan

Repair the earliest failing producer or consumer owner. Do not bypass a stale
binding or repeat an unchanged failure beyond the retry limit.

## Blocked External Policy

No external runtime is required. An absent consumer, unknown rollback, or
unbound request/Composition revision blocks adoption but not report-only review.

## Transition And Successor

Transition to Phase 30 only with a tested no-effect adapter and optional
consumer whose disable path preserves prior behavior.

## Rollback

Disable or omit the optional shadow input. Existing runtime preparation then
uses its prior behavior without data migration or compensating effects.

## Evidence

- `artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/request_execution_expression_shadow_adapter.cjs`
- `apps/components/core-domain/agent-runtime/domain/runtime-preparation/request-execution-expression-shadow.ts`
- `apps/components/core-domain/agent-runtime/domain/trace/runtime-preparation-trace.ts`

## Outputs

One tested no-effect producer, one optional runtime consumer contract, and one
trace surface with explicit rollback and no authority effect.
