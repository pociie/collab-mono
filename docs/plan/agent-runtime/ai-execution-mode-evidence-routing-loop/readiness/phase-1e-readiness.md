# Phase 1E Readiness Decision

## Decision Identity

- Status: `candidate_pending_independent_e4`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate slice: `phase1e-capability-request-derivation-policy`
- Candidate work order:
  [Phase 1E Capability-Request Derivation Policy](../work-orders/phase-1e-capability-request-derivation-policy.md)
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Dependency deliveries: accepted Phase 1A, Phase 1B, Phase 1C, and Phase 1D
  delivery documents in this workspace
- Candidate source base: `109050151b95f9390f65b58d8f437feb289e4ec0`
- Candidate immutable revision: `pending_documentation_commit`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: `none`

This is a review candidate, not an accepted gate. It permits only independent
read-only E4 validation after the documentation revision is committed. It does
not authorize source claims, implementation, integration, commit, runtime,
schema, public-contract, capability, activation, or human authority.

## Read-Only Audit And Fan-In Evidence

Two independent, lifecycle-valid audit lanes converged at immutable `1090501`:

| Lane            | Task / Dispatch                          | Evidence                               | Finding                                                      |
| --------------- | ---------------------------------------- | -------------------------------------- | ------------------------------------------------------------ |
| plan contract   | `task_02ecbc870494` / `ctx_7f11b5bb4910` | `msg_1addae114fba`, `msg_6628cd652e41` | capability requests precede owner and pattern decisions      |
| source boundary | `task_b30e8ba97fbb` / `ctx_fe1d0fa71d89` | `msg_89cc79eb49cd`, `msg_4a4981329188` | a private three-path behavioral policy is the smallest slice |

Both original dispatch attempts suffered a startup/capability race. Their
rejected reports are retained only as degradation evidence. The coordinator
reopened the same tasks, waited for fresh terminals to reach `tui-idle`, used
fresh dispatch capabilities, observed capability-valid heartbeats, accepted
the two valid final reports, and closed the exact terminals. Canonical fan-in
decision
`issue42.post1d.readiness.decision.phase1e-successor-candidate-v1` grants
documentation-candidate authoring only. Because the valid reports agree, no
adjudicator was needed.

## Requirement-To-Evidence Decision

| Remaining requirement                  | Evidence at source base                                           | Candidate decision                                        |
| -------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| bounded dependency-aware slices        | Phase 1D completed in `2767db4`                                   | satisfied upstream identity/evidence dependency           |
| six-mode operating shape               | Phase 1B covers all six modes without authority                   | unchanged and forbidden as capability authority           |
| purpose/workstream candidates          | Phase 1C covers all purposes and common workstreams               | unchanged upstream evidence only                          |
| capability requests                    | representation exists; deterministic derivation policy is absent  | exact Phase 1E candidate                                  |
| capability owner decisions             | no request-to-owner sequence exists                               | separate successor blocked by Phase 1E                    |
| pattern graph/responsibility           | representation exists; owner/source contract is not frozen        | deferred after requested capabilities and owner decisions |
| additive evidence tier                 | vocabulary exists; no accepted multi-axis derivation              | deferred separate policy                                  |
| effective envelope                     | representation/validator exists; target decisions are incomplete  | deferred until all independent decisions exist            |
| legacy compatibility and Phase 2 ports | shadow/cross-layer boundaries remain incomplete                   | deferred                                                  |
| full Issue #42 activation              | parity has ten classified blockers; runtime remains authoritative | incomplete and not authorized                             |

## Candidate Scope And Semantics

An accepted Phase 1E may modify exactly:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-request-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-request-derivation-policy.test.ts
```

The policy accepts one already-bounded slice identity, exact
`requested_effect` or `explicit_capability` facts, and evidence refs. It maps
the ten standard effects exhaustively: read, artifact write, mutation, command,
external action, dispatch, commit, observation, and control request their
matching canonical prerequisites; `completion` requests no capability and
remains an effect-owner decision. Other canonical capabilities enter only
through explicit facts.

Duplicate semantic facts merge. `required` dominates `optional`; evidence is
additive; output follows `ROUTING_CAPABILITY_IDS`; empty signals return one
atomic `require_context`; every result is deeply immutable, deterministic, and
`authorityEffect: none`. Unknown/ambiguous/unsafe/authority-bearing material
fails closed. The work order freezes exact fields, symbols, errors, bounds,
mapping, and tests.

The policy requests but never allows, denies, degrades, owns, approves, or
grants a capability. It cannot consume legacy/mode `supportedCapabilities` or
produce an owner decision, evidence tier, pattern, surface, budget, gate,
composition, binding, assignment, claim, allowed effect, or effective envelope.

## Effect And Compatibility Boundary

Candidate effects are all `none`:

- public/package exports, Conversation, Gateway, socket, CLI, and UI:
  unchanged;
- runtime reachability, execution, dispatch, tools, external actions, commit,
  session control, and activation: none;
- schema, SQLite, projections, manifests, catalogs, and managed documents:
  unchanged;
- provider/model selection and all six mode and six pattern decisions:
  unchanged;
- capability and authority decisions: none;
- implementation/integration/commit authority before E4: none.

A required fourth path, `routing-domain-contract.ts` or
`routing-vocabulary.ts` edit, package export, application/composition/adapter,
cross-module import, runtime consumer, or compatibility wrapper rejects this
scope.

## Resolved Composition, Assignments, And Claims

After E4 acceptance only, the proposed delivery composition is:

- outer `pipeline` with nested `generator_validator`;
- composition
  `issue42.phase1e.composition.pipeline-generator-validator-v1`;
- `coordination_and_integration` at the delivery composition, while the
  orchestrator remains a distinct `coordination_only` binding with no commit
  boundary;
- assignments for context curator, runtime-domain-lead, independent
  contract-validator, and no-content-edit integration owner;
- atomic proposed claims
  `issue42.phase1e.claim.capability-request-derivation-policy`,
  `issue42.phase1e.claim.execution-routing-index`, and
  `issue42.phase1e.claim.capability-request-derivation-policy-test`.

These ids are proposals, not live implementation facts. E4 acceptance must be
followed by explicit session resume, fresh capsules, Node 22/npm 10 and Orca
capability smoke, base/worktree digest checks, projection reconciliation,
zero-overlap audit, and atomic three-claim acquisition. The validator owns no
source. Accepted digests and all claims transfer together to the integration
owner; partial transfer and content edits are forbidden.

## Structured Collaboration Readiness Contract

- Context: four role-scoped `issue42.phase1e.context-capsule.*.v1` refs freeze
  revision, freshness, include/exclude rationale, discovery/budget, objective,
  owned/read-only scope, canonical outputs, evidence, non-scope, handoff, and
  stop rules. Budgets are 12/12k, 16/24k, 16/24k, and 10/12k refs/tokens.
- A2A: `a2a_policy_controlled`; seven stable policy refs cover
  `orchestrator_delegation`, `direct_handoff`, `evaluator_feedback`,
  `context_request`, and `final_synthesis` using exact structured responses.
- Handoffs: curator-to-generator, generator-to-validator, at most one
  correction, accepted-validator-to-integration, and integration-to-delivery
  freeze capsule, resource, output, and validation digests.
- Causality: delivery, worker completion, handoff publication, target
  acceptance, validation acceptance, claim transfer, integration, commit, and
  completion remain distinct facts.
- Session: `.collab/memory/session.db` is canonical; generated projections are
  never hand-edited. Resume `issue42-phase0r-f93d8b5` only after E4 and create a
  new opaque session on closed/superseded or irreconcilable state.
- Ownership/capacity: `reject_overlapping_write`; at most two active
  assignments, one writer, one outstanding review, one pending human decision,
  and one correction.
- Backpressure: pause for stale context/digest/capability, pending context or
  approval, claim conflict, projection lag, hard budget, or repeated failure;
  resume only after queue drain and causal reconciliation.
- Tool readiness: repository-compatible Node 22/npm 10, ready Orca,
  pre-started `tui-idle` worker, accepted dispatch input, and capability-valid
  heartbeat. Retry one fresh terminal once; independent validation has no
  coordinator-only fallback.
- Provenance/checkpoints: record revision, execution surface, composition,
  bindings, assignments, task/dispatch capability, session offsets,
  correlation/causation, capsules, reads, claims, materialization, digests,
  publication/acceptance/validation/transfer, stage/commit/delivery/release,
  lifecycle degradation, projection lag, review depth, age, and pending-human
  count.

These are document contracts for a future plan-driven operation. Phase 1E
introduces no runtime record family, persistence migration, projection writer,
or managed-document implementation.

## Candidate Validation Evidence

The source base retains 113 focused Phase 1A–1D tests, Agent Runtime typecheck
and package tests, root typecheck and fitness, 31 routing fixtures covering 12
purposes, six modes, and six patterns, and Runtime/Gateway parity with ten
classified activation blockers and zero validator issues. Current runtime
behavior remains authoritative.

Documentation-candidate checks must include targeted formatting and diff,
readiness v2 positive/negative checks, AI execution and agent-composition
checks, routing corpus and parity validators, strict loop/link/registry checks,
plan-readiness analysis, and repository governance appropriate to the four
claimed documents. The immutable E4 worker independently reproduces the
applicable source/package baseline under Node `22.23.1` and npm `10.9.8`.

## Required E4 Review

The independent validator must return one explicit `ACCEPTED`, `NARROWED`, or
`REJECTED` verdict and verify:

1. the immutable candidate is clean and limited to exactly four planning
   documents;
2. capability request and capability authority are not conflated;
3. all ten effect mappings, all 16 capabilities, `completion`, empty input,
   required dominance, evidence union, ordering, and atomic unresolved behavior
   are exact;
4. mode, purpose, workstream, pattern, provider/model, and legacy
   `supportedCapabilities` cannot grant or filter requests;
5. exact three-file implementation scope is sufficient and private;
6. public/runtime/schema/Gateway/Conversation/catalog/port effects remain none;
7. context, A2A, handoff, checkpoint, capacity, ownership, provenance,
   validation, and commit contracts satisfy readiness v2;
8. startup/capability degradation and fresh valid reports are distinguished;
9. all validation paths resolve and ten later activation blockers remain
   explicit.

No E4 verdict exists yet. Until a fresh verdict is promoted into this document
at a new immutable revision, implementation authorization remains `none`.

## E4 Stop Or Narrow

Narrow or reject if effect mapping is ambiguous; `completion` invents a
capability; mode/profile/purpose/workstream/pattern/model/provider/prompt or
legacy policy becomes authority; owner decisions or evidence tiers enter the
slice; the source scope needs a fourth/shared/public/cross-module path; tests
omit adversarial safety, all ids, axis independence, immutability, or
non-mutation; capsules widen silently; handoff facts collapse; transfer can be
partial; validator independence is absent; correction capacity is unbounded;
or any document, readiness, corpus/parity, architecture, formatting,
typecheck, package, or fitness check fails.

E4 acceptance may authorize only the explicit activation checkpoint defined
by the work order. It authorizes no direct source write and no successor slice.
