# Phase 1A Routing Domain Contract Work Order

## Status And Authority

- Status: `completed`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Predecessor:
  [Phase 0R Reconciliation](./phase-0r-reconciliation.md)
- Candidate active slice: `phase1a-routing-domain-contract`
- Owner module: `@collab/feature-agent-runtime`
- Mode candidate: `loop`
- Coordinator mode: `coordination_and_integration`
- Outer delivery pattern: `pipeline`
- Nested source-production pattern: `generator_validator`
- Runtime effect: `none`
- Gateway effect: `none`
- Schema effect: `none`
- Public API effect: `none`
- Activation effect: `none`
- Delivery:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md)
- Implementation revision: `307f4d1e5b6cfa05caf6f654f73df1324be270e5`
- Independent acceptance: Task `task_8b2198937c91`, Dispatch
  `ctx_b557e2353097`, message `msg_bde023d8c47d`

This was the only source-writing slice enabled by the accepted
[Phase 0R readiness decision](../readiness/phase-0r-readiness.md). It completed
under this bounded work order and does not authorize a successor. No later
Phase 1, persistence, Gateway, manifest, provider, UI, or activation slice is
implied by this work order.

## Outcome Contract

Add the complete provider-neutral domain language needed to represent an
engineering routing candidate, dependency-aware slice plan, and one effective
execution envelope without reusing a mode as authority, topology, model,
provider, workspace, workstream, composition, or completion policy.

The slice is additive and private to the Agent Runtime module. It creates the
stable target language against which the current coupled
`RuntimeModePolicyCatalog` can be translated in a later separately accepted
slice. It does not make the new contract effective.

## Source Revision And Contract Refs

- Contract baseline revision: `d2ae8159f4d498a603603921abcf856861b46c42`
- Expected start revision: the commit containing the accepted
  source-controlled Phase 0R readiness decision, recorded in `.collab/memory`
  before dispatch
- Readiness refs:
  - [Phase 0R Readiness Decision](../readiness/phase-0r-readiness.md)
  - Task `task_13e07d54c8a8`, Dispatch `ctx_ef779461d312`, message
    `msg_0e15e91c33c7`
- Catalog refs:
  - `ai-execution-mode-catalog-v1`
  - `runtime-capability-catalog-v1`
  - `runtime-evidence-policy-catalog-v1`
  - `agent-composition-binding-contract`
- Source-controlled refs:
  - [routing acceptance corpus](../contracts/routing-acceptance-corpus-v1.json)
  - [Runtime/Gateway parity fixtures](../contracts/runtime-gateway-parity-fixtures-v1.json)
  - [memory ledger v4 design](../contracts/memory-ledger-v4-design.md)
  - [runtime evidence policy catalog](../../../../../artifacts/loop-architecture/package/runtime-evidence-policy-catalog.json)
- Boundary refs:
  - `config/project-structure/module-boundary-map.mjs#feature-agent-runtime`
  - `docs/architecture/module-operating-model.md`

## Owned Write Scope

The source-writing assignment may create or update only:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/**
apps/components/core-domain/agent-runtime/test/execution-routing-domain-contract.test.ts
```

If the implementation requires another path, a public export, an application
port, an adapter, composition wiring, or a consumer change, stop and return to
readiness. The integration owner alone may update this work order for delivery
facts after validation.

## Required Domain Contract

### Independent axes

The immutable contract must keep these fields independently addressable:

- 12 work purposes and one or more purpose evidence refs;
- one of the six execution-mode candidates plus alternatives and selection
  evidence;
- common or context-qualified workstreams with responsibility requirements;
- normalized pattern graph, coordinator mode, and execution-surface candidate;
- requested capabilities and separately owned capability decisions;
- model/provider request hints without resolved model/provider authority;
- evidence requirements, human gates, budgets, degradation, and unresolved
  outcomes;
- composition, binding, assignment, ownership-claim, session, slice, run, and
  provenance refs;
- candidate and effective contract versions.

Evidence requirements use the catalog's exact five normative tier ids and
meanings without importing the JSON at runtime:

- `E0`: minimal direct-communication correlation; `classification` and
  `execution` kinds; `producer_record` verification; `ephemeral` durability;
- `E1`: sourced, freshness-aware investigation evidence; `source`, `context`,
  `classification`, and `decision` kinds; `source_attribution` verification;
  `session` durability;
- `E2`: reproducible bounded-task evidence; `source`, `policy`, `execution`,
  `tool_result`, `validation`, and `decision` kinds; `focused_validation`
  verification; `session` durability;
- `E3`: traceable checkpointed-loop or multi-assignment evidence; `source`,
  `policy`, `execution`, `worker_output`, `decision`, `validation`, `delivery`,
  `observation`, and `recovery` kinds; `fan_in_and_delivery_validation`
  verification; `delivery` durability;
- `E4`: auditable protected-work authority and acceptance evidence; the `E3`
  kinds plus `authority`; `independent_validation_and_accepted_gate`
  verification; `governance` durability.

The domain represents tier ids and provider-neutral evidence requirement
values; it does not import the catalog, infer an authority grant from a tier, or
hard-code catalog resolution policy. A later application/catalog-port slice
resolves versioned catalog data and policy.

The effective envelope accepts only owner decisions and already-resolved refs.
It never derives authority from mode, purpose, workstream, pattern, model,
provider, prompt fields, or agent ids.

### Workstream contract

Freeze the 14 common workstreams used by the routing corpus. A qualified
extension uses a value-safe namespace/id and may add responsibility/evidence
requirements only. It cannot declare mode, topology, model/provider,
capability grants, source-control authority, or completion.

Unknown unqualified ids fail closed. Unknown qualified extensions remain an
unresolved candidate until a later catalog-port slice verifies their registry
and provenance.

### Mixed-request routing plan

A routing plan contains bounded slice candidates, stable slice ids,
dependencies, requested outcomes, alternatives, and unresolved results.
Dependencies must be acyclic and reference an existing slice. Each activated
slice can have at most one effective envelope. Unresolved slices have no
effective envelope and cannot claim dispatch, mutation, completion, or commit.

### Value safety and immutability

All ids and refs use bounded value-safe forms. Inputs are copied before deep
freezing. Duplicate ids, empty evidence, contradictory requested/allowed
effects, capability decisions without owner refs, unaccepted composition refs,
and replayable authority material are rejected.

## Compatibility Contract

- Do not edit or delete `RuntimeModePolicyCatalog`, its six-mode compatibility
  profile, transitions, public inbound ports, or composition bundle.
- Do not make the new domain contract reachable from Chat Gateway or a public
  package subpath in this slice.
- The current mode-owned model tier, reasoning effort, workflow, workspace
  requirement, supported capability, budget, and workstream restrictions remain
  classified legacy shadow behavior. They are not copied into the new target
  contract as owner decisions.
- No static JSON catalog import is allowed in the domain.

## Agent Composition And Delivery

| Binding               | Responsibility and authority                                                            | Output                                         | Non-authority                                                              | Commit boundary |
| --------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------- | --------------- |
| `runtime-domain-lead` | bounded owner of the exact write scope and domain invariants                            | domain contract plus focused tests             | Gateway, persistence, adapters, public exports, readiness, self-validation | none            |
| `contract-validator`  | independent validation of invariants, scope, compatibility, tests, and target alignment | accepted/narrowed/rejected validation evidence | implementation, source edits, integration, readiness, commit               | none            |
| `integration-owner`   | fan-in accepted paths, run validation ladder, reconcile staged scope, create one commit | delivery checkpoint and commit ref             | rewriting rejected output, widening scope, self-validating domain behavior | integration     |
| `orchestrator`        | dependency, budget, stop-condition, and escalation coordination                         | assignment and delivery provenance             | implementation write or validation acceptance                              | none            |

Delivery is serialized:

```text
outer pipeline:
  context/claim checkpoint
    -> nested generator_validator(domain generator -> independent validator)
    -> accepted fan-in
    -> package/architecture checks
    -> integration-owner commit
```

No parallel source-writing lane is permitted. Both source claims are acquired
atomically only when the domain assignment starts and are released together
after accepted fan-in or rollback. Failure to acquire either claim prevents all
source edits. The validator receives read-only scope and no claim.

## Assignment And Claim Contract

- Generator assignment id: `issue42.phase1a.assignment.runtime-domain-lead`
- Validator assignment id: `issue42.phase1a.assignment.contract-validator`
- Integration assignment id: `issue42.phase1a.assignment.integration-owner`
- Domain write claim id: `issue42.phase1a.claim.execution-routing-domain`
- Domain claim scope kind/ref: `directory` /
  `apps/components/core-domain/agent-runtime/domain/execution-routing`
- Test write claim id: `issue42.phase1a.claim.execution-routing-domain-test`
- Test claim scope kind/ref: `file` /
  `apps/components/core-domain/agent-runtime/test/execution-routing-domain-contract.test.ts`
- Both claim modes: `write`; acquire/release as one assignment-owned claim set
- Final dispatch state: generator, validator, and integration assignments
  completed; both ownership claims were released after accepted fan-in and no
  active Phase 1A write claim remains
- Validation refs:
  - focused execution-routing test
  - Agent Runtime typecheck
  - Agent Runtime full tests
  - AI execution contract check
  - agent composition check
  - module architecture fitness
- Stop conditions:
  - public surface or consumer change required;
  - existing effective runtime behavior must change;
  - filesystem, SQLite, React, SDK, transport, or provider import enters the
    domain;
  - a field collapses mode, authority, topology, model/provider, or workstream;
  - validator independence or integration ownership cannot be proven.

## Context Capsule And Budget

The generator receives only this work order, the routing corpus, parity
fixtures, memory v4 design, normative runtime evidence policy catalog, current
execution-mode domain files/tests, the module operating model, and the
boundary-map entry. Advisory context budget: 12 source documents and 18,000
input tokens. It does not receive later roadmap phases, Gateway implementation
details, schema migration implementation, or prior conversation history.

## Verification Ladder

Focused:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- test/execution-routing-domain-contract.test.ts
```

Package:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

Architecture and contract:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

## Acceptance And Commit Contract

The slice is accepted only when:

1. every required axis and all 12 purposes, 6 modes, 14 common workstreams, 6
   patterns, 16 capabilities, 5 unresolved outcomes, and 5 evidence tiers are
   representable without catalog imports;
2. mixed-slice dependency, cycle, alternatives, unresolved, and one-effective-
   envelope invariants pass focused tests;
3. authority non-amplification and requested-versus-allowed effects pass
   negative tests for every mode;
4. no existing production consumer, public export, runtime behavior, schema,
   Gateway path, model/provider selection, or projection changes;
5. independent validation accepts the output and the integration owner stages
   only claimed paths.

Commit policy: exactly one integration commit after acceptance, with proposed
title `feat(agent-runtime): add routing domain contract`. A failed or narrowed
validation produces no implementation commit until corrections are accepted.
Rollback is deletion/reversion of the additive private domain files and test;
the existing compatibility runtime remains authoritative throughout.
