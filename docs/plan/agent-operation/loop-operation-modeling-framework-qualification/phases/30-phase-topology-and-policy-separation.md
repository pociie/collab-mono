# Phase 30: Phase Topology And Policy Separation

- Phase ID: `phase-30-phase-topology-and-policy-separation`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `2`
- Owner: `phase-policy-and-topology-owners`
- Predecessor phase: `phase-20-langium-semantic-document-graph`
- Successor phase: `phase-40-unicode-and-model-based-regression`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `2`

## Purpose

Express legal phase topology through a pure XState adapter while keeping phase,
authority, approval, settlement, and evidence-freshness decisions in
framework-independent domain policies.

## Entry Gate

- Phase 20 graph adapter and transition are accepted and settled;
- the user-approved 2026-08-18 replan supersedes revision 1 after two rejected
  candidate fingerprints;
- current phase protocol/schema/checker revisions are frozen;
- XState version and pure-transition capability are verified;
- framework ownership remains bounded by the Phase 10 contract.

## Inputs And Evidence

- accepted Phase 10/20 candidates and digests;
- phase operation protocol, snapshot and transition schemas, and Python
  reference checker fixtures;
- current pure TypeScript authority/approval policy examples;
- revision 1 rejection evidence for provider result substitution and in-place
  admission mutation;
- XState transition, guard, graph, and testing primary sources.

## Owned Scope

- provider-neutral phase/authority/approval/settlement/freshness domain values
  and policy interfaces in the selected tool;
- application evaluation use case and outbound ports;
- a minimal immutable topology-evaluation request that exposes no gate evidence
  objects to a provider;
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

Revision 2 preserves the accepted domain policies and topology, then narrows the
application-to-provider trust boundary. The use case retains trusted candidate
and decision primitives that are never passed to the provider. The outbound
port receives a separate deeply immutable request containing only the candidate,
`topologicallyAllowed`, and `policyAllowed`; it receives no authority, approval,
settlement, freshness, failure, or evidence object. The use case validates every
provider result against the retained primitives and returns a fresh admission
snapshot. XState guards consume only the minimal immutable request and never
read Git, filesystem, ledger, time, network, or runtime state.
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
- a provider cannot mutate candidate identity, policy admission, failures, gate
  decisions, or returned snapshots in place;
- provider input is deeply frozen, excludes gate evidence, and is distinct from
  both the trusted validation values and the returned admission snapshot;
- post-call validation derives expected transition and state only from retained
  pre-call primitives;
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

The 2026-08-18 user instruction approves revision 2's bounded trust-boundary
replan. Require a new HITL for policy precedence changes, protocol transition changes,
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

Revision 1 is terminal and superseded; its candidate fingerprints remain
rejected evidence. Revision 2 permits one implementation candidate and one
correction only for a new fingerprint. A repeated revision 2 fingerprint or a
second revision 2 rejection requires another replan/HITL.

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

## Revision History

- Revision 1 established the provider-neutral policies and pure XState
  topology. Candidate 1 was rejected for incomplete result binding and fixture
  self-consistency; correction 1 was rejected because the provider could mutate
  the shared admission snapshot in place.
- Revision 2 was approved by the user on 2026-08-18. It retains revision 1's
  domain semantics and limits work to the minimal immutable provider request,
  retained-pre-call validation, defensive return copy, adversarial regression,
  and exact-candidate revalidation.
- Revision 2 candidate 1 was rejected because accessor-backed provider results
  could change between validation and the return copy. Correction 1 accepts only
  own data values, captures every untrusted field once, validates that local
  snapshot, and rebuilds the returned topology from retained trusted primitives.
  Exact-candidate independent review accepted commit `62989603` with 61 focused
  tests, complete 11-state/18-edge executable parity, and no runtime effects.
