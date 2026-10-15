# Phase 30 — Candidate Coverage And Prompt Guidance

- Phase ID: `multi-agent-prompting-30-coverage-guidance`
- Plan status: `completed`
- Plan ref: `docs/plan/loop-architecture/multi-agent-prompting-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-multi-agent-prompting-owner`
- Predecessor phase: `multi-agent-prompting-20-selection`
- Successor phase: `multi-agent-prompting-40-validation`
- Canonical state ref: `.collab/memory/loop-multi-agent-prompting/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`
- Authority effect: `none`

## Purpose

Close known default-candidate reference gaps and teach requesters and runtime
prompt adapters how to supply facts for every Workflow Pattern without naming a
pattern as an instruction.

## Entry Gate

Phase 20 decisions expose exact Pattern and Swarm binding semantics, and all
candidate descriptors can be read without source mutation.

## Inputs And Evidence

Default Composition injections, topology Component defaults, six Workflow
Pattern descriptors, native Architecture/Swarm refs, and the authoring guide.

## Owned Scope

Candidate snapshot closure policy/checker/tests and architecture documentation
for multi-agent request and per-role runtime prompt envelopes.

## Non-Scope

Inventing a Supervisor Swarm, changing native roles, or activating runtime
members.

## Allowed Task Kinds

- `candidate_reference_closure`
- `coverage_policy`
- `authoring_guidance`
- `reference_example`

## Execution Contract

- every injected Swarm's exact `agentArchitectureRef` is injected in the same
  candidate snapshot;
- the existing hierarchical Architecture–Swarm pair is visible to the default
  Composition;
- patterns with no exact Swarm binding are declared explicit coverage holds;
- examples include requester facts and per-role envelopes with objective,
  bounded scope, inputs, output contract, validation, handoff, stop, recovery,
  settlement, and final-response ownership;
- examples remain synthetic and reference-only.

## Observation

Observe six-pattern injection, Architecture coverage, Swarm bindings, exact
Architecture refs, explicit holds, and local documentation links.

## Completion Contract

The hierarchical pair is injected in both candidate lists, every Swarm ref is
closed, Supervisor is the sole declared exact-Swarm hold, and the guide covers
all six patterns plus role envelopes.

## Stop Conditions

Do not create a Swarm without native role, agreement, lifecycle, and validation
owners.

## HITL Conditions

Require an owner decision to add a new reusable Architecture/Swarm or widen its
authority or lifecycle.

## Worker Settlement

One objective owner writes the phase; there are no delegated workers.

## Validation

Run candidate coverage schema/checker/tests, input contract checks, scoped link
checks, and prompt-evaluation mutation tests.

## Retry And Replan

Correct one changed candidate or documentation fingerprint. Do not hide an
unchanged native coverage gap.

## Blocked External Policy

Record a missing native pair in `expectedExplicitSwarmHoldPatternIds`; never
substitute another Pattern.

## Transition And Successor

Hand off exact changed paths and focused receipts to Phase 40.

## Rollback

Roll back snapshot
and documentation changes together if closure checks cannot distinguish a gap
from a valid Architecture-only route.

## Evidence

Candidate coverage report, reference-suite receipt, and link receipt.

## Outputs

Closed default candidate snapshot, explicit Supervisor hold, and expanded
multi-agent prompt guidance.
