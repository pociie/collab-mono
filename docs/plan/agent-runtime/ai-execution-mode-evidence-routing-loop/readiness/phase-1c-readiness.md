# Phase 1C Readiness Decision

## Decision Identity

- Status: `accepted_awaiting_activation_checkpoint`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate slice: `phase1c-purpose-workstream-derivation-policy`
- Candidate work order:
  [Phase 1C Purpose And Workstream Derivation Policy](../work-orders/phase-1c-purpose-workstream-derivation-policy.md)
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Dependency deliveries:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md)
  and
  [Phase 1B Operating-Shape Selection Policy Delivery](../delivery/phase-1b-operating-shape-selection-policy-delivery.md)
- Candidate source base:
  `7d82d721c834a5b4c1831c5acb755292cf02b438`
- Accepted immutable candidate revision:
  `ec63afde4e6664350c2bc27e2e9d3cd4b2576cc9`
- Superseded pre-change candidate revision:
  `616db76775bef94225df5ee70ec7eb8220e6db39`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: exact bounded Phase 1C only after explicit
  session resume, capsule freshness, projection, heartbeat/base-digest,
  workspace claim, and atomic claim-acquisition checks

This document promotes the fresh independent E4 acceptance of exact immutable
revision `ec63afd`. Promotion authorizes only the defined Phase 1C activation
checkpoint. It does not itself materialize an implementation binding,
assignment, claim, source write, dispatch, integration, commit, or runtime
activation.

## Read-Only Audit And Adjudication Evidence

The successor audit used a read-only `fan_out_fan_in` composition. Both lanes
agreed that the next slice must remain private, pure-domain, three-file,
no-consumer, and `authorityEffect: none`, but proposed different ordering:

| Lane | Task / Dispatch                          | Evidence message   | Candidate                            |
| ---- | ---------------------------------------- | ------------------ | ------------------------------------ |
| A    | `task_8588b6d2448a` / `ctx_60fba7b98bb3` | `msg_ae6212d04e00` | pattern-graph candidate policy       |
| B    | `task_8765ba5d07cb` / `ctx_d2c7762d7426` | `msg_17627fd0b635` | purpose/workstream derivation policy |

Because the lanes diverged, a separately bound read-only adjudicator compared
only their dependency order:

- Task `task_5a4445ff584e`;
- Dispatch `ctx_4cd1c99d2162`;
- full verdict `msg_92ddf3f4329c`;
- completion `msg_5b6373049ac1`.

The adjudicator selected purpose/workstream derivation first. It found that the
plan's explicit order places semantic candidates before owner decisions and
normalized pattern graphs, Agent Runtime already owns the selected
classification boundary, and the pattern proposal still lacks an accepted
pre-route owner/source boundary and post-owner-policy input contract.

Canonical runtime refs:

- composition:
  `issue42.post1b.readiness.composition.fan-out-fan-in-v1`;
- audit assignments:
  `issue42.post1b.readiness.assignment.plan-contract-auditor` and
  `issue42.post1b.readiness.assignment.source-boundary-auditor`;
- adjudicator assignment:
  `issue42.post1b.readiness.assignment.dependency-order-adjudicator`;
- integration assignment:
  `issue42.post1b.readiness.assignment.integration-owner`;
- audit decisions:
  `issue42.post1b.readiness.decision.plan-contract-audit` and
  `issue42.post1b.readiness.decision.source-boundary-audit`;
- adjudication decision:
  `issue42.post1b.readiness.decision.dependency-order-adjudication`;
- fan-in decision:
  `issue42.post1b.readiness.decision.candidate-fan-in`;
- fan-in event: `issue42.post1b.readiness.event.audit-fan-in`.

Every audit assignment had `writeScope: []`. No Phase 1C binding, assignment,
claim, or implementation authorization exists.

The user then required the candidate to support bounded context, A2A, and
handoff optimization in actual plan-driven operation. A second read-only
`fan_out_fan_in` audit reviewed the common and issue-local document contracts:

| Lane            | Task / Dispatch                          | Evidence                                          | Finding                                                                                                                                                                   |
| --------------- | ---------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| common contract | `task_c62b76ceec3e` / `ctx_7b7209cb4a75` | `msg_8ce94986235a`, completion `msg_a1a195e3299e` | readiness needed structured capsule freshness/budget, A2A response, causal checkpoint, handoff acceptance/transfer, provenance, and backpressure contracts                |
| issue contract  | `task_506c00243faf` / `ctx_82752d53ff35` | `msg_16f6e0b65e6e`, completion `msg_e9e9b75d8bfb` | explicitly resume the session, add a read-only curator, transfer the accepted three-claim bundle to a no-content-edit integration owner, and supersede the old E4 verdict |

Both assignments were read-only and made no source, runtime, claim,
integration, commit, activation, or readiness decision. Coordinator fan-in
accepted their compatible findings into this revised documentation candidate.

## Superseded E4 Evidence

The pre-change E4 decision
`issue42.phase1c.readiness.decision.e4-accepted-616db76` accepted only Git
revision `616db76775bef94225df5ee70ec7eb8220e6db39` through
`task_d7de3ea3cbbf` / `ctx_1c973b7b714d` / `msg_5e3c906cba57`.
Human decision
`issue42.phase1c.readiness.decision.reopened-for-context-a2a-handoff`
supersedes it for implementation authorization because the candidate contract
now includes context-capsule, A2A, handoff, session-resume, claim-transfer,
checkpoint, backpressure, and provenance requirements.

That verdict remains historical evidence for the package at `616db76` only.
It authorizes no current binding, assignment, claim, dispatch, source write,
integration, commit, or activation. This revised package required a fresh
independent validate-only E4 reviewer at its own exact committed SHA. The next
section records that satisfied review and coordinator-owned promotion evidence.

## Fresh E4 Acceptance

The required fresh reviewer accepted exact immutable revision
`ec63afde4e6664350c2bc27e2e9d3cd4b2576cc9`:

- Task `task_df4fbe5f8310`;
- Dispatch `ctx_9baface86f88`;
- full criterion verdict `msg_0493e6d87582`;
- completion `msg_4933c70e2813`;
- canonical decision
  `issue42.phase1c.readiness.decision.e4-accepted-ec63afd`.

The reviewer independently proved clean documentation-only scope, v1
compatibility and v2 enforcement, canonical communication-method resolution,
bounded capsules, separate handoff/acceptance/transfer, exact digest and claim
rules, causal checkpoints, backpressure/resume, provenance, all six modes and
six patterns, delivery schema regression, routing corpus/parity, loop and link
checks, architecture fitness, and formatting. Its only authorized next target
was coordinator-owned promotion followed by the explicit session-resume and
capsule/projection/claim audit.

## Requirement-To-Evidence Decision

| Phase 1 requirement                     | Current evidence                                                                            | Candidate decision                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| candidate/effective representation      | Phase 1A private contract and delivery                                                      | satisfied dependency; read-only                                           |
| dependency-aware bounded slices         | Phase 1A representation, DAG, alternatives, and one-envelope invariants                     | derivation remains later; this slice requires one already-bounded outcome |
| deterministic operating-shape selection | Phase 1B covers all six modes independently                                                 | satisfied dependency; mode is forbidden input/output here                 |
| purpose/workstream semantic derivation  | vocabulary and evidence-bearing requirement types exist, but no private policy derives them | exact Phase 1C candidate                                                  |
| pattern graph and composition           | graph representation exists, but pre-route owner and post-owner-policy input are not frozen | deferred to a fresh later readiness audit                                 |
| Conversation/legacy translation         | public meaning and compatibility behavior remain authoritative                              | deferred compatibility edge                                               |
| capability/evidence/effective envelope  | representation exists without accepted owners or activation                                 | deferred separately owned policies                                        |
| public/runtime/Gateway/schema stability | no existing consumer of the private execution-routing policy                                | mandatory invariant                                                       |

## Accepted Scope

An accepted Phase 1C may change only:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/purpose-workstream-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-purpose-workstream-derivation-policy.test.ts
```

The policy accepts value-safe facts for one already-bounded outcome and emits
ordered purpose/workstream candidates with item-level evidence and explicit
unresolved outcomes. It rejects raw content, mixed/unbounded success, stale
continuation, unknown/ambiguous specialty fallback, and every mode, pattern,
capability, provider/model, binding, authority, or execution effect.

## Proposed Composition And Claims

- implementation composition:
  `issue42.phase1c.composition.pipeline-generator-validator-v1`;
- outer pattern: `pipeline`;
- nested pattern: `generator_validator`;
- conditional read-only context curator:
  `issue42.phase1c.assignment.context-curator`;
- generator: `runtime-domain-lead`;
- independent validator: `contract-validator`;
- named delivery owner: `integration-owner`;
- proposed claims:
  `issue42.phase1c.claim.purpose-workstream-derivation-policy`,
  `issue42.phase1c.claim.execution-routing-index`, and
  `issue42.phase1c.claim.purpose-workstream-derivation-policy-test`.

These are proposal ids only. A fresh independent E4 acceptance must precede
materialization. If accepted, the three claims are acquired and released
as one bundle, the validator remains write-free, and only the named integration
owner may create the accepted implementation commit. After accepted validation,
the generator freezes the output and publishes exact digests. The transfer
owner then records handoff acceptance, releases the generator leases, and
acquires the same three claims for the integration owner against those digests.
The integration owner may stage, validate, and commit but cannot edit content.

## Structured Collaboration Readiness Contract

- Context capsules:
  `issue42.phase1c.context-capsule.context-curator.v1`,
  `issue42.phase1c.context-capsule.runtime-domain-lead.v1`,
  `issue42.phase1c.context-capsule.contract-validator.v1`, and
  `issue42.phase1c.context-capsule.integration-owner.v1` with immutable source
  revision, binding/assignment, evidence/freshness, include/exclude, output,
  discovery, budget, and stop rules.
- A2A policy: canonical vocabulary
  [Phase Communication Policy Vocabulary](../../../../../artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json);
  permitted edges and exact response contracts are frozen in the work order.
- Handoff gates: curator-to-generator, generator-to-validator,
  validator-correction-to-generator, accepted-validator-to-integration, and
  integration-to-delivery have stable ids, exact digest/freshness checks, and
  distinct publication and acceptance events.
- Session: explicitly resume `issue42-phase0r-f93d8b5` only after fresh E4.
  Stop and create a new opaque session if it is closed/superseded or its event
  offset and projection revision cannot reconcile.
- Checkpoints: candidate, E4, resume/capsule, claim acquisition, publication,
  validation/correction, claim transfer, pre-commit, delivery/release, and
  final projection reconciliation.
- Capacity: one source writer, one independent validator, and one unreviewed
  output. Pause new dispatch at review depth one or on stale context/digest,
  claim conflict, projection lag, pending decision, hard budget, or repeated
  failure; resume only after queue drain and reconciliation.
- Provenance: execution surface, composition/binding/assignment, task/dispatch,
  correlation/causation, claims, checkpoints, output materialization,
  publication/acceptance/transfer, validation, and verification refs.

These are document contracts for future plan-driven operation. This slice does
not add a runtime record family, SQLite migration, projection writer, or
managed-document implementation.

## Acceptance Evidence

Positive baseline evidence:

- clean immutable source base `7d82d72`;
- pre-change candidate and its now-historical E4 evidence at `616db76`;
- Phase 1A implementation/delivery `307f4d1` / `85edba4`;
- Phase 1B implementation/delivery `62c65de` / `7d82d72`;
- 67 focused Phase 1A/1B tests passed;
- Agent Runtime typecheck and 1,157 tests passed;
- routing corpus covers 31 fixtures, 12 purposes, 6 modes, 6 patterns, and 14
  common workstreams;
- runtime/Gateway parity retains ten classified activation blockers;
- AI execution, composition, strict loop, loop-link, component-shape, and
  layer-dependency checks pass with zero new issues;
- readiness v2 schema positive/negative and canonical communication-method
  checks pass;
- all Phase 1A/1B claims are released and no Phase 1C claim exists.

Accepted immutable E4 evidence:

1. the reviewed work order, decision, plan, and workspace index resolve from
   clean immutable `ec63afd`;
2. the readiness v2 schema compiled and rejected missing collaboration groups;
   links, formatting, AI execution, composition, corpus, parity, delivery-schema
   regression, and architecture checks passed;
3. the fresh independent validator verified the exact signal vocabulary,
   continuation and ambiguity rules, canonical ordering, evidence attribution,
   all-six-mode/all-six-pattern independence, exact paths/claims, agent
   composition, capsule freshness/budget/non-scope, A2A response contracts,
   causal handoff/transfer checkpoints, backpressure, provenance, effect
   boundary, checks, and stop conditions;
4. the validator returned `accepted`, not `narrowed` or `rejected`;
5. the accepted immutable revision and decision are recorded in
   `.collab/memory` and promoted here before generator dispatch.

## Effect Boundary

Candidate effects are all `none`:

- public API and package surface: none;
- current runtime behavior and consumers: none;
- Conversation and Gateway: none;
- pattern graph, composition, execution surface, and dispatch: none;
- schema, SQLite, projections, manifests, and managed runtime documents: none;
- provider/model/reasoning, capability, evidence, gate, budget, and authority
  decisions: none;
- session control, filesystem/network/tool mutation, external action, commit,
  integration, and completion: none.

## E4 Stop Or Narrow

The independent validator must narrow or reject if:

- the policy needs raw request text, Conversation/Gateway translation, an
  application/adapter/composition consumer, or a fourth source path;
- `routing-domain-contract.ts`, `routing-vocabulary.ts`, a public export,
  runtime policy, schema, persistence, catalog, or generated output must change;
- one bounded outcome is not provable, mixed work resolves successfully, or
  continuation can inherit without an accepted purpose ref and revision;
- purpose/workstream selects mode, pattern, topology, provider/model, agent,
  capability, binding, workspace, evidence tier, gate, or authority;
- unknown or qualified workstreams silently become implementation;
- exact claims, validator independence, correction budget, delivery authority,
  rollback, or no-consumer/no-effect behavior is ambiguous;
- a capsule has no immutable identity/freshness/non-scope/budget, an A2A edge
  has no canonical method or response contract, or causal trace is absent;
- handoff acceptance implies transfer, the accepted digest changes, the claim
  bundle moves partially, or the integration owner may edit accepted content;
- session resume, checkpoint reconciliation, queue-drain/resume, output
  materialization, or provenance requirements are not reviewable;
- adversarial value-safety, focused tests, typecheck, corpus/parity, or
  architecture validation fails.

E4 acceptance authorizes no successor slice and no immediate write. Only the
exact Phase 1C work order may enter its explicit session-resume, capsule,
projection, heartbeat/base-digest, workspace claim, and atomic claim-acquisition
checkpoint before generator dispatch.
