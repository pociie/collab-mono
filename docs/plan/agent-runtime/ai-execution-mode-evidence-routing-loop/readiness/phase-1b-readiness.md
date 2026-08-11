# Phase 1B Readiness Decision

## Decision Identity

- Status: `accepted`
- Candidate slice: `phase1b-operating-shape-selection-policy`
- Candidate work order:
  [Phase 1B Operating-Shape Selection Policy](../work-orders/phase-1b-operating-shape-selection-policy.md)
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Dependency delivery:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md)
- Candidate source base:
  `85edba47156086fb2c2c5079a9267c3366682719`
- Accepted immutable candidate revision:
  `0a49b36fe570147afa49344965ed6b631c91d891`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: `phase1b-operating-shape-selection-policy`

This source-controlled decision authorizes only the generator assignment,
three exact write claims, validation loop, integration, and implementation
commit described below. It does not authorize any later slice or any public,
runtime, Gateway, schema, persistence, catalog, provider/model, capability, or
authority effect.

## Independent Audit Evidence

The readiness audit used a read-only `fan_out_fan_in` composition with two
distinct output contracts:

| Lane | Orca Task / Dispatch                     | Report message     | Finding                                                                 |
| ---- | ---------------------------------------- | ------------------ | ----------------------------------------------------------------------- |
| A    | `task_9c2bb9052c6b` / `ctx_9cc992e9b5c7` | `msg_ff468773298f` | Phase 1 requirement matrix selects private operating-shape policy first |
| B    | `task_0cf4f01ab7f7` / `ctx_797d56fa16bf` | `msg_0740dd69191f` | source and compatibility audit selects the same three-file boundary     |

Both workers were created before their Codex TUI startup completed. The live
Tasks and Dispatches existed, but the initial injected lifecycle capability was
lost; their later `worker_done` calls were rejected with
`dispatch_capability_invalid`. The coordinator retained the unmodified report
bodies, recorded the explicit recovery in Orca task results, stopped only the
exact completed worker terminals, and stored the provenance defect in
`.collab/memory`. The reports are accepted as read-only audit evidence, not as
proof of normal worker lifecycle completion and not as readiness authority.

Canonical runtime refs:

- composition:
  `issue42.phase1b.readiness.composition.fan-out-fan-in-v1`;
- assignments:
  `issue42.phase1b.readiness.assignment.plan-contract-auditor`,
  `issue42.phase1b.readiness.assignment.source-boundary-auditor`, and
  `issue42.phase1b.readiness.assignment.integration-owner`;
- audit decisions:
  `issue42.phase1b.readiness.decision.plan-contract-audit` and
  `issue42.phase1b.readiness.decision.source-boundary-audit`;
- fan-in decision:
  `issue42.phase1b.readiness.decision.candidate-fan-in`;
- deferred authorization:
  `issue42.phase1b.readiness.decision.authorization`;
- event: `issue42.phase1b.readiness.event.audit-fan-in`.

The first immutable E4 review of revision `d5219a5` returned `narrowed` through
Task `task_9554349f7029`, Dispatch `ctx_1c58c3316a29`, and message
`msg_8930c4e1ba8f` because two work-order commands referenced removed
governance paths. That verdict granted no implementation authority. The exact
two-line correction was committed in `0a49b36`, and a fresh independent
validator accepted that clean immutable revision through Task
`task_ad0269966ca5`, Dispatch `ctx_f89a490cce21`, and message
`msg_aa5cace11b6d`.

Canonical acceptance refs:

- validator assignment:
  `issue42.phase1b.readiness.assignment.independent-e4-revalidator`;
- narrowed decision:
  `issue42.phase1b.readiness.decision.e4-narrowed-d5219a5`;
- corrected candidate checkpoint:
  `issue42.phase1b.readiness.decision.corrected-candidate-committed-0a49b36`;
- accepted decision:
  `issue42.phase1b.readiness.decision.e4-accepted-0a49b36`.

## Requirement-To-Evidence Decision

| Phase 1 requirement                                | Evidence at the candidate source base                                                                 | Decision for Phase 1B                                                      |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| independent candidate/effective representation     | Phase 1A private domain contract and accepted delivery                                                | satisfied dependency; read-only                                            |
| dependency-aware mixed-slice representation        | Phase 1A routing plan, DAG, alternatives, unresolved and one-envelope invariants                      | satisfied as representation; derivation remains later                      |
| deterministic operating-shape selection            | no policy exists; callers currently supply selected candidates                                        | exact Phase 1B outcome                                                     |
| Conversation and legacy route-hint translation     | current public meaning is stable and compatibility behavior remains authoritative                     | deferred as a separate compatibility edge                                  |
| mode-owned legacy policy decoupling                | `RuntimeModePolicyCatalog` still couples model, reasoning, workflow, workspace, capability and budget | deferred until private selection and shadow compatibility projection exist |
| capability and evidence derivation                 | Phase 1A represents requests/owner decisions but does not resolve catalogs or derive policy           | deferred as separately owned policies                                      |
| public adapters and runtime behavior remain stable | execution-routing domain remains private; no Gateway or package-root consumer                         | mandatory invariant                                                        |

The two audits therefore converge on one behavioral but private policy rather
than another type-only contract or a broader translation/activation slice.

## Candidate Scope

If accepted, Phase 1B may change only:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/operating-shape-selection-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-operating-shape-selection-policy.test.ts
```

It must deterministically produce ordered mode candidates and explicit missing
context from normalized operating-shape facts while preserving
`authorityEffect: none`. It must not parse raw prompts, select purpose,
translate Conversation or Gateway values, derive capabilities/evidence,
construct an effective envelope, or activate routing.

## Proposed Composition And Claims

- implementation composition:
  `issue42.phase1b.composition.pipeline-generator-validator-v1`;
- outer pattern: `pipeline`;
- nested pattern: `generator_validator`;
- coordinator mode: `coordination_and_integration`, with the coordinator
  separately bound as the named integration owner;
- generator: `runtime-domain-lead`;
- independent validator: `contract-validator`;
- delivery owner: `integration-owner`;
- write claims: one exact claim for each of the three paths above, acquired and
  released atomically;
- correction budget: at most two validator-requested bounded revisions;
- commit policy: one implementation commit only after accepted validation.

Implementation bindings, assignments, and claims may now be materialized only
under the identifiers and ordering above. The three claims must be acquired
before generator dispatch and released together after accepted integration or
rollback.

## Candidate Acceptance Evidence

Positive evidence already available:

- clean source base `85edba4`;
- Phase 1A implementation `307f4d1` and delivery `85edba4`;
- Agent Runtime focused contract tests: 28 passed;
- Agent Runtime typecheck: passed;
- source-controlled Phase 0R/1A contracts and `.collab/memory` session are
  available;
- two independent audits agree on the exact boundary;
- plan readiness analyzer retains full concept coverage and only the known
  large-plan, many-phase, and dense-contract advisories, contained by this
  compact work order.

Accepted post-commit evidence:

1. the work order and this decision resolve from one immutable clean revision;
2. strict links, targeted formatting, AI-execution, composition, routing
   corpus, parity, and architecture checks pass;
3. an independent E4 validator verifies the input/output contract,
   precedence, missing-context semantics, exact files and claims, agent
   composition, effect boundary, validation ladder, and stop conditions;
4. the validator returns `accepted`, not `narrowed` or `rejected`;
5. the accepted decision and immutable revision are recorded in
   `.collab/memory` and promoted into this document before generator dispatch.

## Effect Boundary

Candidate effects are all `none`:

- public API: none;
- current runtime behavior: none;
- Gateway and Conversation: none;
- schema, SQLite, projections, and manifests: none;
- catalog version: none;
- provider/model/reasoning selection: none;
- capability or authority decision: none;
- dispatch, session control, mutation, external action, commit, and integration:
  none until separately owned execution facts occur.

## Stop Or Narrow

The validator must narrow or reject readiness if:

- the interface needs raw request text or a Conversation/Gateway import;
- purpose, workstream, mode hints, pattern, provider, model, agent, or authority
  becomes a direct mode grant;
- missing higher-precedence facts fall through to a successful weaker mode;
- the policy creates an effective envelope or capability/effect decision;
- existing Phase 1A contract/tests, runtime policy, application, public export,
  composition, adapter, Gateway, persistence, schema, catalog, or generated
  output must change;
- exact write claims, validator independence, correction budget, delivery
  authority, or rollback are ambiguous;
- domain tests require filesystem, SQLite, network, React, SDK, provider, or
  transport imports;
- the startup/capability race is misrepresented as normal lifecycle success.

The current runtime behavior and completed Phase 1A contract remain
authoritative throughout Phase 1B. This acceptance enables implementation of
the private policy only; activation and every deferred effect remain
report-only.
