# <Phase ID>: <Phase Name>

- Phase ID: `<stable-id>`
- Phase contract version: `2`
- Plan status: `planned`
- Plan ref: `<roadmap-relative-or-repository-path>`
- Phase revision: `1`
- Owner: `<role-or-owner-ref>`
- Predecessor phase: `none`
- Successor phase: `none`
- Canonical state ref: `<run .collab/memory reference>`
- Realization manifest ref: `<repository-relative phase-realization-manifest/v1 path>`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

State the one outcome this phase owns.

## Entry Gate

List accepted predecessor decisions, governing-contract digests, and required
settlement conditions.

## Inputs And Evidence

List immutable input refs and digests. Keep attempts, heartbeats, workers,
retries, release state, and live decisions in the canonical state ref.

## Owned Scope

List exact paths, behavior, and semantic conflict domain.

## Non-Scope

List tempting adjacent work that this phase must not absorb.

## Allowed Task Kinds

List the only Task kinds this revision permits and the state in which each may
be created.

## Execution Contract

Describe bounded Tasks, ownership, inputs, and allowed task kinds.
Require every attempt Task to carry this phase id, phase revision, and a stable
work or retry fingerprint. Name how worker terminal presence and release state
will be captured before transition.

## Observation

List exact phase/revision bindings, fingerprints, blockers, validation,
integration, worker-resource fields, and mutation checks to capture.

## Completion Contract

Define observable completion independently from worker completion.
Bind structural, semantic, contract, implementation, validation, runtime, and
integration axes independently through the realization manifest. A typed
deferment disposes an item but does not satisfy a `materialized_only` output or
an `accepted` completion axis.

## Stop Conditions

List safety, ownership, drift, evidence, retry, and rejection conditions that
stop or hold execution.

## HITL Conditions

List the conflicts, unsafe operations, exhausted limits, or insufficient
evidence that require a digest-bound human decision.

## Worker Settlement

Define which per-resource states block transition and how external terminals,
explicit retention, other phases, stale metadata, and unknown states differ.

## Validation

Name commands, independent reviewer role, and exact candidate commit/tree
binding.

## Retry And Replan

Define attempt fingerprint, lower local limits if any, and replan/HITL route.

## Blocked External Policy

Name blocker owner, digest, wake condition, and reassessment rule.

## Transition And Successor

Name allowed transition, transition owner, successor activation, and required
transition record.

## Rollback

Describe checkpoint, supersession, and recovery without destructive cleanup.

## Evidence

List durable decision and validation references. Do not paste mutable live
status into this section.

## Outputs

List source artifacts, immutable candidate commit/tree, validation receipts,
runtime evidence, and transition records this phase must produce.
Give every required output one stable ID, location class, satisfaction kind,
digest policy, and checker binding in the realization manifest.
