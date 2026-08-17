# Phase 30: Phase Topology And Policy Separation

- Phase ID: `phase-30-phase-topology-and-policy-separation`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `1`
- Owner: `phase-policy-and-topology-owners`
- Predecessor phase: `phase-20-langium-semantic-document-graph`
- Successor phase: `phase-40-unicode-and-model-based-regression`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`

## Purpose

Express legal phase topology through a pure XState adapter while keeping phase,
authority, approval, settlement, and evidence-freshness decisions in
framework-independent domain policies.

## Entry Gate

- Phase 20 graph adapter and transition are accepted and settled;
- current phase protocol/schema/checker revisions are frozen;
- XState version and pure-transition capability are verified;
- framework ownership remains bounded by the Phase 10 contract.

## Inputs And Evidence

- accepted Phase 10/20 candidates and digests;
- phase operation protocol, snapshot and transition schemas, and Python
  reference checker fixtures;
- current pure TypeScript authority/approval policy examples;
- XState transition, guard, graph, and testing primary sources.

## Owned Scope

- provider-neutral phase/authority/approval/settlement/freshness domain values
  and policy interfaces in the selected tool;
- application evaluation use case and outbound ports;
- XState pure topology adapter and parity fixtures;
- focused object-oriented and model-path tests.

## Non-Scope

- actors, invokes, timers, persistence, retries, external effects, worker
  mutation, runtime projection collection, approval UI, policy server, or phase
  activation;
- Langium canonical-source promotion or Unicode checker integration.

## Allowed Task Kinds

- one `domain_policy_writer` followed by one serialized adapter writer;
- read-only domain, architecture, authority, and compatibility validators;
- bounded correction and transition-only tasks within declared limits.

## Execution Contract

Implement domain policies first, the application use case second, and the
XState adapter last. XState guards consume already computed immutable decisions
and never read Git, filesystem, ledger, time, network, or runtime state.
Express identifiers, evidence revisions, and decisions as immutable value
objects where behavior/invariants justify an object. Prefer policy composition
over a shared policy inheritance hierarchy. Use named immutable scenario
builders in tests, real domain values for policy matrices, port fakes for the
application use case, and XState adapter contract/parity tests.

## Observation

Record state/transition coverage, policy decision matrices, Python-reference
parity, framework-import boundaries, actor/action/invoke/timer absence,
generated graph paths, negative cases, validation, and settlement.

## Completion Contract

- every protocol state and allowed transition is represented exactly once;
- disallowed transitions fail closed;
- authority, approval, settlement, and freshness can independently prevent a
  topologically legal transition;
- domain decision tests contain no interaction mocks and prove invalid
  construction, defensive reads, and source/returned collection isolation;
- state-path generators and XState guards consume the domain oracle rather than
  duplicating it;
- XState cannot create an authority or acceptance decision;
- pure transition results match accepted reference fixtures;
- no runtime actor or effect path exists;
- exact candidate passes independent domain/authority review.

## Stop Conditions

Stop on policy semantics hidden in framework actions, framework import leakage,
reference-checker divergence, ambiguous precedence, mutable guard inputs,
runtime reachability, authority amplification, or exhausted retries.

## HITL Conditions

Require HITL for policy precedence changes, protocol transition changes,
removing reference-checker compatibility, enabling actors/effects, or accepting
an unresolved authority/settlement outcome.

## Worker Settlement

Settle all policy, adapter, validation, generated-path, and dependency resources
before transition. An unknown parity or framework-leak result blocks.

## Validation

Run focused domain tests, topology/path tests, reference parity, package
typecheck/build, dependency-direction fitness, root typecheck, `git diff
--check`, and `npm run fitness`. Independent reviewers bind the exact candidate.

## Retry And Replan

One correction per unique policy/topology/parity fingerprint is allowed. A
repeated fingerprint or second rejection requires replan/HITL.

## Blocked External Policy

Record unavailable policy owner, reference fixture, or framework capability
with digest and wake condition. A changed source permits one reassessment.

## Transition And Successor

Complete only from an exact-candidate transition that freezes policy and
adapter ownership and selects Phase 40 revision 1.

## Rollback

Revert the Phase 30 policy/application/adapter slice without changing the
accepted Langium graph boundary or prior evidence.

## Evidence

Evidence includes policy matrices, topology catalog, parity fixtures, generated
paths, import fitness, test receipts, candidate commit/tree, independent review,
transition, and settlement.

## Outputs

- framework-independent policy model and application use case;
- pure XState topology adapter and model-based tests;
- Phase 30 candidate and transition or typed blocker/replan.
