# Phase 1D Readiness Decision

## Decision Identity

- Status: `accepted_awaiting_activation_checkpoint`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate slice: `phase1d-request-slice-decomposition-policy`
- Candidate work order:
  [Phase 1D Request-Slice Decomposition Policy](../work-orders/phase-1d-request-slice-decomposition-policy.md)
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Dependency deliveries:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md),
  [Phase 1B Operating-Shape Selection Policy Delivery](../delivery/phase-1b-operating-shape-selection-policy-delivery.md),
  and
  [Phase 1C Purpose And Workstream Derivation Policy Delivery](../delivery/phase-1c-purpose-workstream-derivation-policy-delivery.md)
- Candidate source base: `59242941dedb74e7c941857ccb7c55267a8c5bff`
- Narrowed immutable candidate revision:
  `aae48704974d1855a043ab83b5b684f218c843ed`
- Narrowed E4 evidence: Task `task_24ba443af910`, Dispatch
  `ctx_06b742d3452c`, verdict `msg_42ff1d2b0bff`
- Accepted immutable candidate revision:
  `cae21ab641a356526428903f303644bc010dfb80`
- Fresh accepted E4 evidence: Task `task_dac27e5f535a`, Dispatch
  `ctx_9480328744da`, heartbeats `msg_d400ef0f7cbb` and
  `msg_16f4fee1114b`, verdict `msg_809d33118d3f`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: exact bounded Phase 1D only after explicit
  session resume, capsule freshness, canonical projection/event-offset,
  capability heartbeat, base-digest, workspace claim-audit, and atomic
  three-claim acquisition checks

This document promotes the fresh independent E4 acceptance of exact immutable
revision `cae21ab`. Promotion authorizes only the explicit activation
checkpoint. It does not itself materialize a Phase 1D implementation binding,
assignment, claim, source write, integration, commit, runtime activation,
capability, or human authority.

## Read-Only Audit And Fan-In Evidence

The successor audit used `fan_out_fan_in` with two non-writing assignments:

| Lane            | Task / Dispatch                          | Evidence           | Finding                                                                                                  |
| --------------- | ---------------------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| plan contract   | `task_c16a56e4974d` / `ctx_4d4c2050dae8` | `msg_5bd28fb15d82` | Phase 1 representation exists but request-slice derivation is the earliest open dependency               |
| source boundary | `task_e97cf9912e0b` / `ctx_40e0ce793cab` | `msg_d858c42f261d` | a private three-path request-slice policy materially advances the pipeline without a cross-module effect |

Both lanes independently ranked request-slice decomposition before legacy
translation, owner-policy capability/evidence work, and pattern-graph
selection. No ordering adjudicator was needed.

Both workers consumed their recovered read-only contracts and returned full
reports, but Orca rejected each `worker_done` with
`dispatch_capability_invalid`. The coordinator stopped the exact supervised
terminals, retained the reports as non-authorizing evidence, marked both audit
assignments failed for lifecycle accounting, and recorded:

- `issue42.post1c.readiness.decision.plan-contract-audit-v1`;
- `issue42.post1c.readiness.decision.source-boundary-audit-v1`;
- `issue42.post1c.readiness.decision.candidate-fan-in-request-slice-decomposition-v1`;
- `issue42.post1c.readiness.decision.orca-lifecycle-degradation-v1`;
- `issue42.post1c.readiness.event.audit-wave-completed-with-lifecycle-degradation-v1`.

The fan-in decision permits source-controlled work-order/readiness candidate
authoring only. It grants no implementation, readiness acceptance,
integration, commit, activation, capability, or human authority.

## Prior E4 Narrowing

The first independent E4 worker completed normally with a capability-valid
heartbeat and `worker_done`, but returned `NARROWED` for immutable `aae4870`.
It accepted the selected slice, private three-path boundary, independent axes,
no-effect classification, and collaboration direction. It required this
candidate to freeze exact dependency-state consistency, atomic unresolved
outputs, contradiction/error classification, identity mapping, tie-break and
evidence ordering, numeric safety bounds, and the full readiness v2 binding,
assignment, A2A, delivery, session, ownership, capacity, checkpoint, tool, and
projection fields. Decision
`issue42.phase1d.readiness.decision.e4-narrowed-aae4870` grants no
implementation or readiness-promotion authority.

## Fresh E4 Acceptance

A different fresh validator accepted the full corrected candidate, not merely
the correction diff:

- immutable revision: `cae21ab641a356526428903f303644bc010dfb80`;
- Task `task_dac27e5f535a`;
- Dispatch `ctx_9480328744da`;
- capability-valid heartbeats `msg_d400ef0f7cbb` and
  `msg_16f4fee1114b`;
- accepted verdict `msg_809d33118d3f`;
- canonical decision
  `issue42.phase1d.readiness.decision.e4-accepted-cae21ab`.

The validator reproduced the clean four-document revision, every prior
correction, complete semantic and readiness-v2 criteria, 94 focused tests,
Agent Runtime typecheck and 1,184 tests, corpus/parity, loop, link, checker,
formatting, analyzer, and fitness evidence. It found no blocking correction.
Its only permitted next action is coordinator recording followed by the
explicit activation checkpoint; implementation does not begin implicitly.

## Requirement-To-Evidence Decision

| Remaining Phase 1 requirement          | Current evidence                                                                                            | Candidate decision                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| candidate/effective representation     | Phase 1A represents candidates, DAGs, alternatives, and one effective envelope per activated slice          | satisfied representation dependency; effective resolution remains later       |
| mixed-request dependency-aware routing | representation exists, but Phase 1C accepts one already-bounded outcome and no policy derives a slice graph | exact Phase 1D candidate                                                      |
| deterministic operating-shape          | Phase 1B covers all six modes without authority                                                             | satisfied dependency; mode is forbidden input/output here                     |
| purpose/workstream candidates          | Phase 1C covers all purposes/common workstreams for one bounded outcome                                     | satisfied downstream consumer contract; no re-derivation here                 |
| Conversation/legacy translation        | public meaning remains authoritative and cross-boundary                                                     | deferred to an explicit compatibility edge                                    |
| mode-policy decoupling/projection      | private operating shape exists; legacy model/reasoning/workflow/workspace/capability coupling remains       | deferred until private selection and shadow compatibility inputs are complete |
| capability/evidence owner policy       | representations exist without accepted request/owner/evidence derivation sequence                           | deferred as separately ordered policies                                       |
| pattern graph/responsibility ordering  | graph representation exists; post-owner-policy source/owner contract remains unfrozen                       | deferred downstream                                                           |
| axis/parity tests                      | 94 focused Phase 1A/1B/1C tests and 31 corpus fixtures pass; ten activation blockers remain                 | extend only with slice/dependency/negative/independence assertions            |

## Candidate Scope And Semantics

An accepted Phase 1D may change only:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/request-slice-decomposition-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-request-slice-decomposition-policy.test.ts
```

The pure policy accepts only normalized request, plan, boundary, outcome,
dependency, alternative, and evidence refs. It returns a deeply immutable,
deterministically topologically ordered candidate-slice result or explicit
`require_context`, `rescope`, or `block`. It fails closed on invalid material,
duplicate or unsafe refs, missing/self/cyclic dependencies, contradictions, or
replayable authority material.

`root` requires no dependencies, `resolved` requires at least one locally
resolved dependency, and `unknown` requires none and returns
`require_context`. Single work is one root with no alternatives; mixed work is
two through thirty-two outcomes; unbounded work has no outcomes and returns
`rescope`. Every unresolved result is atomic with `slices: []`.

Missing/self/cyclic dependencies and duplicate slice or outcome identities are
typed blocking errors. A dependency/alternative contradiction is an expected
`block` result. Ready-node tie-break is ascending ASCII code-unit `sliceRef`.
Evidence refs are sorted and deduplicated, while request and outcome
attribution remain separate. Refs are at most 256 characters; outcome arrays
at most 32, ref arrays at most 64, scan depth at most 32, and scan entries at
most 4,096.

Each successful output slice supplies the exact `sliceRef`,
`boundedOutcomeRef`, and `single_requested_outcome` boundary expected by Phase
1C, while retaining dependency and alternative slice refs. The result creates
no full `RoutingSliceCandidate`, effective envelope, mode, purpose, workstream,
pattern, capability, evidence policy, surface, model/provider, binding, claim,
effect, or authority decision.

## Effect And Compatibility Boundary

Candidate effects are all `none`:

- public API and package subpaths: unchanged;
- current runtime behavior and reachability: unchanged;
- Conversation and Gateway: unchanged;
- schema, SQLite, projections, manifests, and managed documents: unchanged;
- mode, purpose/workstream, pattern, capability/evidence, model/provider,
  surface, budget, gate, authority, session control, dispatch, and external
  actions: none;
- implementation/integration/commit authority before E4: none.

The private barrel is the only shared-path overlap risk. A required edit to
`routing-domain-contract.ts`, `routing-vocabulary.ts`, a package export, or any
fourth path rejects this readiness scope.

## Resolved Composition, Assignments, And Claims

- composition:
  `issue42.phase1d.composition.pipeline-generator-validator-v1`;
- outer pattern: `pipeline`;
- nested pattern: `generator_validator`;
- coordinator mode: `coordination_and_integration`; the orchestrator remains a
  distinct `coordination_only` binding with commit boundary `none`;
- bindings and assignments:
  `issue42.phase1d.binding.context-curator` /
  `issue42.phase1d.assignment.context-curator`,
  `issue42.phase1d.binding.runtime-domain-lead` /
  `issue42.phase1d.assignment.runtime-domain-lead`,
  `issue42.phase1d.binding.contract-validator` /
  `issue42.phase1d.assignment.contract-validator`, and
  `issue42.phase1d.binding.integration-owner` /
  `issue42.phase1d.assignment.integration-owner`;
- resolved profiles: context curator, source-driven development, quality
  reviewer, and the loop-local no-content-edit integration profile named in the
  work order;
- proposed atomic claim bundle:
  `issue42.phase1d.claim.request-slice-decomposition-policy`,
  `issue42.phase1d.claim.execution-routing-index`, and
  `issue42.phase1d.claim.request-slice-decomposition-policy-test`.

These are proposal ids only. E4 acceptance must precede explicit session
resume, capsule freshness, workspace claim audit, and atomic claim acquisition.
The validator remains write-free. Accepted digests and the full claim bundle
transfer together to the integration owner; partial transfer or content edits
are forbidden.

The curator and validator own no mutable source. The generator owns only the
three-file bundle. The integration owner owns that same transferred bundle only
after accepted validation. Human gates are empty for this private no-effect
slice; public, schema, destructive, production, or authority effects stop and
require a new owner-specific human gate.

## Structured Collaboration Readiness Contract

- Context capsules: four role-scoped `issue42.phase1d.context-capsule.*.v1`
  refs freeze immutable revision, freshness, include/exclude, discovery,
  budget, objective, owned/read-only boundary, canonical output destination,
  evidence, non-scope, handoff, and stop rules. Curator, generator, validator,
  and integration budgets are respectively 12/12k, 16/24k, 16/24k, and 10/12k
  refs/tokens; only the first three may issue one bounded context request.
- A2A: `a2a_policy_controlled`; methods resolve only through the canonical
  communication vocabulary. Seven stable policy refs freeze phase,
  source/target binding, purpose/evidence, structured response fields,
  correlation/causation, budget or interruption, and stop conditions for
  delegation, direct handoff, evaluator feedback, context request, and final
  synthesis.
- Handoffs: curator-to-generator, generator-to-validator, one optional bounded
  correction, accepted-validator-to-integration, and integration-to-delivery
  freeze candidate, capsule, output, resource, and validation digests.
- Causality: message, publication, target acceptance, validation acceptance,
  claim transfer, integration, commit, and completion are distinct facts.
- Session: resume `issue42-phase0r-f93d8b5` explicitly only after E4; stop for
  closed/superseded state or event-offset/projection mismatch. SQLite at
  `.collab/memory/session.db` is canonical; index/current JSON files are
  generated views and are rebuilt rather than hand-edited.
- Delivery: outer pipeline plus nested generator-validator adapters aggregate
  only an accepted revision; partial output blocks commit, recovery resumes at
  the earliest invalid stage, and metric refs cover review depth, correction,
  validation, claims, handoff latency, and projection lag.
- Capacity: at most two active assignments, never two writers; one writer, one
  independent validator, one outstanding review, one pending human decision,
  and one correction. Pause on stale context/digest/heartbeat, pending request,
  claim conflict, projection lag, hard budget, or repeated failure; resume at
  review depth zero with fresh digests and no conflicting claim.
- Provenance: execution surface, composition/binding/assignment, Orca
  task/dispatch, session/event offsets, correlation/causation, claims,
  checkpoints, materialization, publication/acceptance/transfer, files,
  validation, commit/release, and lifecycle degradation. Every checkpoint view
  carries canonical event offset, projection revision, generated-at,
  correlation/causation, assignments, claims, outputs, publications,
  acceptances, transfers, validation, decisions, blockers, review depth,
  oldest age, and pending-human count.
- Tool readiness: Orca readiness, pre-started `tui-idle` terminal, supervised
  `input_accepted`, and capability-valid heartbeat/check are mandatory. Retry
  once with a fresh pre-started terminal; there is no coordinator-only
  implementation fallback because independent validation is required.

These are document contracts for a future plan-driven operation. Phase 1D adds
no runtime record family, persistence migration, projection writer, or managed
document implementation.

## Candidate Validation Evidence

The candidate source base retains:

- Phase 1A, Phase 1B, and Phase 1C accepted deliveries;
- 94 focused execution-routing tests across the three completed slices;
- Agent Runtime typecheck and 1,184 tests passing;
- 31 routing corpus fixtures covering all 12 purposes, 6 modes, 14 common
  workstreams, 6 patterns, and unresolved outcomes;
- runtime/Gateway parity classified with ten pre-existing activation blockers
  and zero validator issues;
- AI execution and composition checks, root typecheck, and fitness passing;
- zero active Phase 1C claims and no Phase 1D implementation claims.

Candidate-document validation must run formatting/link checks, readiness v2
positive/negative checks, AI execution and composition checks, corpus/parity
validators, plan readiness analysis, and architecture fitness appropriate to
documentation-only changes.

## Required E4 Review

The independent validator must verify:

1. the immutable candidate is clean and limited to the promoted documentation
   package;
2. request/outcome/dependency/alternative semantics are exact, deterministic,
   value-safe, deeply immutable, and non-authorizing;
3. the three source paths are sufficient without shared contract or public
   change;
4. Phase 1B and Phase 1C remain independent downstream policies;
5. all six modes and six patterns are unaffected;
6. public/runtime/schema/Gateway/Conversation effects remain none;
7. context, A2A, handoff, checkpoint, capacity, provenance, claim, validation,
   and commit contracts satisfy readiness v2 and the governing artifacts;
8. the lifecycle capability failure is reported truthfully and is not used as
   readiness authority;
9. validation commands resolve and residual activation blockers remain
   explicit.

The fresh verdict is `accepted` for exact `cae21ab`. It promotes only the
explicit activation checkpoint and no broader phase or effect.

## E4 Stop Or Narrow

Narrow or reject readiness if:

- the policy would parse raw content or infer semantic boundaries, mode,
  purpose/workstream, pattern, capability/evidence, provider/model, surface,
  effect, or authority;
- dependency identity, topological order, alternatives, unresolved outcomes,
  or evidence attribution are ambiguous;
- the source scope needs a fourth path, shared contract, public entrypoint,
  runtime consumer, Conversation/Gateway, schema, persistence, or projection
  change;
- adversarial value safety, immutability, no-input-mutation, cycle, duplicate,
  mixed-boundary, or axis-independence tests are incomplete;
- capsules can widen silently, A2A responses are not exact, causal handoff
  events collapse, transfer can be partial, or the integration owner may edit;
- claims overlap, validator independence is absent, correction capacity is
  unbounded, or provenance hides the rejected lifecycle messages;
- document, readiness, corpus/parity, AI execution, composition, link,
  formatting, or fitness checks fail.

E4 acceptance authorizes no successor slice and no direct source write. It may
authorize only the Phase 1D session-resume, capsule-freshness, projection,
heartbeat/base-digest, workspace-claim, and atomic-claim checkpoint defined by
the work order.
