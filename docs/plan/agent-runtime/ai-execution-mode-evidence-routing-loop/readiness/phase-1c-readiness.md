# Phase 1C Readiness Candidate

## Decision Identity

- Status: `candidate_not_accepted`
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
- Candidate immutable revision: pending
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: none

This document records a candidate readiness package, not an accepted decision.
No implementation binding, assignment, claim, source write, dispatch,
integration, commit, or activation is authorized until a fresh independent E4
validator accepts the exact package at one clean immutable revision and the
accepted decision is promoted in source control and `.collab/memory`.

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

## Requirement-To-Evidence Candidate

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

## Candidate Scope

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
- generator: `runtime-domain-lead`;
- independent validator: `contract-validator`;
- named delivery owner: `integration-owner`;
- proposed claims:
  `issue42.phase1c.claim.purpose-workstream-derivation-policy`,
  `issue42.phase1c.claim.execution-routing-index`, and
  `issue42.phase1c.claim.purpose-workstream-derivation-policy-test`.

These are proposal ids only. A fresh independent E4 acceptance must precede
materialization. If accepted, the three claims are acquired and released
atomically, the validator remains write-free, and only the named integration
owner may create the accepted implementation commit.

## Candidate Acceptance Evidence

Positive baseline evidence:

- clean immutable source base `7d82d72`;
- Phase 1A implementation/delivery `307f4d1` / `85edba4`;
- Phase 1B implementation/delivery `62c65de` / `7d82d72`;
- 67 focused Phase 1A/1B tests passed;
- Agent Runtime typecheck and 1,157 tests passed;
- routing corpus covers 31 fixtures, 12 purposes, 6 modes, 6 patterns, and 14
  common workstreams;
- runtime/Gateway parity retains ten classified activation blockers;
- AI execution, composition, strict loop, loop-link, component-shape, and
  layer-dependency checks pass with zero new issues;
- all Phase 1A/1B claims are released and no Phase 1C claim exists.

Required immutable E4 evidence:

1. this work order, decision, plan, and workspace index resolve from one clean
   committed revision;
2. links, formatting, AI execution, composition, corpus, parity, and
   architecture checks pass;
3. a fresh independent validator verifies the exact signal vocabulary,
   continuation and ambiguity rules, canonical ordering, evidence attribution,
   all-six-mode/all-six-pattern independence, exact paths/claims, agent
   composition, effect boundary, checks, and stop conditions;
4. the validator returns `accepted`, not `narrowed` or `rejected`;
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
- adversarial value-safety, focused tests, typecheck, corpus/parity, or
  architecture validation fails.

Until all E4 conditions are accepted at an immutable revision, the active plan
continues to authorize no successor source-writing implementation slice.
