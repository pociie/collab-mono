# Phase 1E Readiness Decision

## Decision Identity

- Status: `candidate_pending_fresh_e4`
- Readiness contract: `plan-execution-readiness/v2`
- Candidate slice: `phase1e-capability-request-derivation-policy`
- Work order:
  [Phase 1E Capability-Request Derivation](../work-orders/phase-1e-capability-request-derivation-policy.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Candidate source base: `109050151b95f9390f65b58d8f437feb289e4ec0`
- First candidate revision: `378d18c8b4fe66e49c6a25f18ff96bb478e4f6fe`
- Compacted immutable revision: `e7ec5a52c764db345a333f5a2ddbf8c5d1fe32aa`
- Fresh review revision: supplied as the exact immutable Git `HEAD` by the E4
  dispatch and context capsule; no future revision placeholder is canonical
- Profile digest:
  `sha256:55bbe077c23e1f16855cb58624c6be010045a610e51dfc0163c5cfb2c5466147`
- Runtime session / Run: `issue42-phase0r-f93d8b5` /
  `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: `none`

## Audit And Narrowing Evidence

Lifecycle-valid plan and source lanes
`task_02ecbc870494`/`ctx_7f11b5bb4910` and
`task_b30e8ba97fbb`/`ctx_fe1d0fa71d89` converged that capability-request
derivation is the earliest bounded successor. Their valid reports are
`msg_1addae114fba`, `msg_6628cd652e41`, `msg_89cc79eb49cd`, and
`msg_4a4981329188`; original startup-race reports remain non-authorizing
degradation evidence.

Independent E4 `task_8082f8d37b93` / `ctx_ac7cf10abf01` returned `NARROWED`
in `msg_84e274b4431c`. It accepted the 10-effect/16-capability zero-grant
semantics, completion-only case, exact symbols and bounds, atomic unresolved
result, and private three-file scope. It rejected activation because shared
A2A response fields, binding/output/delegation chains, and delivery aggregation,
partial/recovery/metric rules were repeated incompletely.

The correction extracts those common fields into one reusable source-controlled
profile and reduces the work order/readiness to profile ref plus slice delta.
Registered bounded source and integration profiles now replace non-role skill
UI and inline-profile refs. Shared tracked documents additionally use private
drafts and the registered no-content-edit document publication owner. The
narrowed verdict grants documentation correction only and no activation
checkpoint.

Fresh E4 `task_a72b59d42a52` / `ctx_8b014113f05c` reviewed compacted immutable
`e7ec5a52c764db345a333f5a2ddbf8c5d1fe32aa` and returned `NARROWED` in
`msg_9220328c4cf8`. It confirmed the compact budgets and validation ladder, then
identified registered generator/integration bindings and explicit resume
material on every A2A edge as the remaining shared-profile gaps. The registered
bindings are now present; this revision closes the edge-level resume gap.

## Requirement Decision

| Requirement                         | Decision                                                         |
| ----------------------------------- | ---------------------------------------------------------------- |
| Phase 1A–1D dependencies            | satisfied; 113 focused tests remain the unchanged baseline       |
| capability-request semantics        | coherent per first E4; exact delta remains in the work order     |
| capability authority separation     | mode/profile/legacy values cannot grant or filter requests       |
| exact private source boundary       | three paths only; barrel is the sole overlap risk                |
| common context/A2A/handoff contract | resolved by `private-pure-domain-policy-v1`, not repeated here   |
| delivery/recovery/metrics           | resolved by the same profile with exact leaf/root adapter rules  |
| shared tracked document publication | private draft plus registered atomic publication owner           |
| public/runtime/schema effects       | none                                                             |
| later owner/pattern/evidence work   | deferred as separately accepted slices                           |
| Issue #42 activation                | incomplete; ten parity blockers and all later phase gates remain |

## Candidate Scope And Profile Instance

The only proposed implementation paths are:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-request-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-request-derivation-policy.test.ts
```

Profile instance prefix is `issue42.phase1e`. Exact composition, four
binding/assignment pairs, capsules, seven A2A/handoff edges, three claims,
checkpoint/recovery/delivery refs, output destinations, and profile overrides
are frozen in the work order. Profile overrides are `none`.

The profile supplies the exact role source chains, authority/non-authority,
delegation, context budgets, A2A schemas and edge interruption/resume fields,
handoff causality, ownership transfer, generator-validator and pipeline
aggregation, partial completion, recovery, metrics, checkpoint, backpressure,
provenance, retry, and no-content-edit commit contract. Runtime values and live
events remain canonical in `.collab/memory` and are not copied into this file.

## Effect Boundary

- public/package, Conversation, Gateway, socket, CLI, and UI: unchanged;
- runtime reachability, dispatch, tools, external action, commit, session
  control, and activation: none;
- schema, SQLite, projections, manifests, catalogs, and managed documents:
  unchanged;
- provider/model, all six modes, all six patterns, capability decisions, and
  authority decisions: unchanged or none;
- source claim, implementation, integration, and commit before fresh E4: none.

A fourth path, shared vocabulary/domain contract, public export,
application/adapter/composition, cross-module import, runtime consumer, or
compatibility wrapper rejects this readiness scope.

## Candidate Evidence And Fresh E4 Contract

Revision `378d18c` passed 113 focused tests, Agent Runtime typecheck/full tests,
root typecheck, formatting/diff, readiness v2, AI execution/composition,
corpus/parity, strict loop/link/registry, plan analyzer, and fitness under Node
`22.23.1`/npm `10.9.8`; parity retained ten classified blockers and zero
validator issues. The compacted candidate must reproduce these checks and add
profile link/digest and document-budget validation.

A different fresh validator must inspect the complete corrected immutable
candidate, not only its diff, and return `ACCEPTED`, `NARROWED`, or `REJECTED`.
It must verify:

1. profile precedence and allowed overrides do not amplify authority;
2. exact binding sources/outputs/delegation, A2A schemas/edge budgets, delivery
   aggregation/recovery/metrics, shared-document publication, and claim
   causality resolve through registered profiles;
3. the work order contains only the Phase 1E domain and validation delta;
4. all 10 effects, 16 capabilities, completion, required dominance, evidence,
   errors, bounds, immutability, unresolved output, and axis independence are
   exact;
5. three source paths suffice with no public/runtime/schema/cross-module effect;
6. the candidate and generated checks are clean and ten later blockers remain.

No fresh verdict exists yet. Acceptance may authorize only the explicit
profile/session/capsule/tool/base/projection/claim activation checkpoint. It
does not directly authorize source writing or any successor slice.

## Stop Or Narrow

Narrow or reject on a stale/missing profile digest, authority-amplifying
override, repeated shared contract, ambiguous capability mapping, incomplete
A2A/delivery resolution, fourth/shared/public path, missing negative or
independence tests, silent context widening, collapsed causal facts, partial
claim transfer, dependent validation, unbounded correction, or any failed
document/readiness/routing/parity/architecture/package/fitness check.
