# AI Execution Mode And Evidence Routing Loop Plan

## Purpose

This plan governs the staged implementation that turns the report-only AI
execution-mode, capability, and evidence contracts into a versioned runtime
selection and observation capability. The current accepted slice is limited to
catalog parity, pure zero-grant policy, and private in-memory gateway shadow
observation. It does not authorize effective mode routing, binding seeds,
continuation transfer, cancellation changes, filesystem writes, durable
evidence persistence, or public activation.

The implementation must preserve these invariants:

- an AI execution mode describes participation shape and never grants
  authority;
- work purpose, workstream, coordinator mode, architecture pattern, execution
  surface, capability policy, and evidence policy remain independent axes;
- current runtime behavior remains authoritative until shadow parity is
  measured and explicitly accepted;
- `.collab/memory` remains the only runtime session root;
- SQLite remains canonical and file artifacts remain projections;
- public conversation, runtime, socket, and UI contracts do not change without
  an explicit model-change gate.

## Plan Generation And Execution Readiness

- Plan status: `active_report_only_slice`
- Document role: `execution_plan`
- Generation evidence refs:
  - `artifacts/loop-architecture/core/ai-execution-governance.md`
  - `artifacts/loop-architecture/package/ai-execution-envelope-contract.md`
  - `artifacts/loop-architecture/package/ai-execution-mode-catalog.json`
  - `artifacts/loop-architecture/package/runtime-capability-catalog.json`
  - `artifacts/loop-architecture/package/runtime-evidence-policy-catalog.json`
  - current runtime sources listed below
- Document-validation refs:
  - `check_ai_execution_contract.cjs --json`: passed, 0 issues
  - `check_loop_architecture.py --strict`: passed, 0 issues and 0 warnings
  - `check_loop_links.py artifacts`: passed, 0 issues and 0 warnings
  - `check_loop_registry.py`: passed, 0 issues and 0 warnings
- Readiness analyzer ref: `review_plan_readiness.py` report-only result on
  2026-08-06; full concept coverage, with `many_execution_phases` warning and
  `dense_ordered_contract` information
- Review path: `full`
- Revision cycle: `0`
- Prior readiness review ref: none
- Latest readiness review ref: integration review on 2026-08-06
- Accepted active slice: PR `#40`, `#41`, and `#43` integration limited to
  Phase 0/1 contract parity, the static parity subset of Phase 2, and the
  in-memory report-only subset of Phase 4; mutable catalog loading, Phase 3
  persistence, and all Phase 5+ activation remain deferred
- Warning owners and containment: coordinator must derive one bounded active
  slice from the roadmap; runtime owner must keep all new policy report-only
  until parity acceptance
- Blocker or re-review trigger: any public contract, schema, authority, hard
  safety, provider, or orchestration behavior change
- Integration orchestration evidence: Orca run `run_d13fab98be9f` completed two
  read-only fan-out audits for catalog/runtime authority and persistence
  boundaries. The coordinator accepted their findings, removed effective
  cancellation/continuation coupling, and deferred the unsafe schema v4 slice.
  Worker completion messages required manual task settlement because their
  injected Dispatch capability was rejected; both workers were fenced and
  stopped after fan-in.

The full review path is required because the roadmap crosses domain,
application, persistence, gateway composition, observation, and agent-loop
configuration boundaries. Plan generation does not make any phase executable.

## Source Documents And Current Evidence

### Governing contracts

- [AI Execution Governance](../../../artifacts/loop-architecture/core/ai-execution-governance.md)
- [AI Execution Envelope Contract](../../../artifacts/loop-architecture/package/ai-execution-envelope-contract.md)
- [AI Execution Mode Catalog](../../../artifacts/loop-architecture/package/ai-execution-mode-catalog.json)
- [Runtime Capability Catalog](../../../artifacts/loop-architecture/package/runtime-capability-catalog.json)
- [Runtime Evidence Policy Catalog](../../../artifacts/loop-architecture/package/runtime-evidence-policy-catalog.json)
- [Agent Configuration Governance](../../../artifacts/loop-architecture/core/agent-configuration-governance.md)
- [Runtime Work Session Governance](../../../artifacts/loop-architecture/core/runtime-work-session-governance.md)
- [Plan Execution Readiness](../../../artifacts/agent-loop/document/plan-execution-readiness/plan-execution-readiness-governance-structure.md)

### Runtime evidence

- `apps/components/core-domain/agent-runtime/domain/runtime-session/runtime-work-session.ts`
  currently defines `local_owner`, `coordination_and_integration`, and
  `coordination_only`; these are coordinator modes, not AI execution modes.
- `apps/components/core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-plan.ts`
  already defines the six common workflow architecture patterns.
- `apps/components/core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-planning-policy.ts`
  keeps supervisor behavior planning-only until lifecycle hardening.
- `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/chat-session-schema.ts`
  owns the current SQLite session schema.
- `apps/components/core-domain/agent-runtime/adapters/outbound/session-store/sqlite-session-projection-writer.ts`
  projects canonical session facts into `.collab/memory`.
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/session/run-session-persistence.service.ts`
  currently materializes compatibility composition and assignment records.
- `apps/components/core-domain/conversation/domain/execution/` contains request
  routing and control meaning that must not be redefined inside adapters.

### Confirmed gaps and current slice state

- Agent Runtime now represents the six canonical execution modes, zero-grant
  capability decisions, bounded budgets, and catalog-constrained transitions;
- runtime constants are checked against the versioned artifact catalogs, but a
  mutable runtime catalog loader is intentionally not activated;
- schema v3 remains unchanged; the proposed Phase 3 evidence ledger was
  rejected from this slice because migration, authorized persistence identity,
  immutable correlation, failure visibility, and concurrency guarantees are
  not yet complete;
- evidence-record persistence, acceptance, supersession use cases, and public
  read models remain unimplemented;
- loop manifests do not yet have a runtime-effective `executionPolicy`;
- provider/execution-surface choice and high-level execution mode are not yet
  represented as separate runtime facts;
- existing compatibility composition is not evidence of full agent-loop
  composition resolution;
- Gateway shadow observations remain private, in-memory, and report-only; they
  issue no binding seed, cannot select a reserved continuation lane, pass no
  cancellation signal, and have no accepted activation threshold.

## Module Roles

### Conversation core domain

Owns user instruction intent, continuation/control meaning, and request-level
language. It may expose a stable purpose or control signal through an explicit
public surface. It must not own tool policy, persistence, provider selection,
agent dispatch, or evidence storage.

### Agent runtime core domain

Owns provider-neutral execution-mode, capability-request, capability-decision,
evidence-requirement, effective-envelope, transition, degradation, and parity
language. Domain policy must remain pure TypeScript and must not import JSON,
SQLite, filesystem, transport, React, SDK, or provider details.

### Agent runtime application layer

Owns inbound use cases for candidate classification, deterministic policy
resolution, evidence requirement derivation, shadow comparison, session
materialization, and session-control decisions. It owns ports for catalogs,
authority policy, evidence persistence, clocks, and observation publication.

### Agent runtime adapters and composition

Own catalog loading, schema migration, SQLite persistence, projections, runtime
provider bridges, and composition wiring. Adapters translate external values
through anti-corruption layers and do not invent domain decisions.

### Chat gateway

Owns request precedence, principal and workspace authority context, public
transport compatibility, request correlation, and binding a resolved or shadow
envelope to the selected work session. It must not duplicate the execution
policy or infer authority from mode labels.

### Agent-loop and agent artifacts

- `artifacts/loop-architecture/` owns shared vocabulary and contract catalogs;
- `artifacts/agent-loop/` may declare a context's allowed modes, purposes,
  capability candidates, evidence policy, and composition candidates;
- `artifacts/agents/` may advertise bounded reusable capability and evidence
  outputs;
- user runtime settings may choose an implementation and narrow the effective
  envelope only.

### Observation and UI consumers

Read effective, shadow, mismatch, degraded, approval, and evidence-coverage
views through public read models. They do not evaluate capability policy or
mutate `.collab/memory` projections directly. UI work is deferred until the
read model and access policy stabilize.

## Non-Scope And Non-Responsibilities

- Do not replace conversation routing with a new generic router.
- Do not treat a mode as a model-size or reasoning-effort setting.
- Do not bind a mode directly to Codex, Orca, MCP, or another provider.
- Do not make `orchestration` synonymous with supervisor or hierarchy.
- Do not let an `executionPolicy` manifest grant filesystem, network, tool,
  delegation, commit, integration, external-action, or session-control access.
- Do not store private reasoning, credentials, secret values, unredacted tool
  output, or replayable authority as general evidence.
- Do not add another session root or make projections canonical.
- Do not activate all modes in one release slice.
- Do not expose administrative configuration through the React application as
  part of the domain and persistence work.

## Capability And Collaboration Classification

- External capability: select and explain how AI may participate in a request.
- Domain collaboration: request meaning -> policy resolution -> workflow and
  agent composition -> runtime execution -> evidence acceptance.
- Application capability: create candidate envelopes, resolve effective
  decisions, materialize accepted facts, compare shadow/legacy outcomes, and
  control an explicitly selected session.
- Governance concern: authority non-amplification, hard safety, evidence
  classification, degradation truthfulness, and lifecycle promotion.
- Validation loop: catalog consistency -> domain invariants -> adapter parity ->
  gateway shadow comparison -> bounded activation -> observation and rollback.

## Target State

```text
request evidence
  -> purpose and control classification
  -> AI execution-mode candidate
  -> capability requests
  -> deterministic owner-policy decisions
  -> coordinator and workflow composition
  -> evidence requirements and human gates
  -> effective execution envelope
  -> selected .collab/memory work session
  -> execution, validation, acceptance, and delivery evidence
```

The system must retain both the candidate and the effective decision. Rejected
candidates and narrowed fields remain explainable. A shadow resolver records
what the new policy would have selected while legacy behavior still executes.

## Contract Placement And Ownership

### Domain values

Add provider-neutral values under the agent-runtime domain boundary only after
readiness acceptance:

- execution mode and work purpose;
- capability request and effective decision;
- evidence kind, tier, requirement, classification, durability, and status;
- candidate and effective execution envelope;
- degraded outcome and required action;
- mode transition and session-control decision;
- contract version and parity status.

### Application ports

Inbound ports should expose use-case language such as:

- classify or accept request execution candidates;
- resolve an effective execution envelope;
- compare a shadow decision with current execution;
- materialize an accepted envelope into a work session;
- observe or control one explicit work session.

Outbound ports should describe:

- reading versioned catalogs;
- evaluating owner authority and hard-safety policy;
- appending envelope, decision, evidence, acceptance, and parity facts;
- publishing read-model observations.

### Adapter contracts

JSON catalogs, SQLite rows, projection files, prompt/provider payloads, CLI
arguments, socket messages, and React view models remain adapter concerns.
Do not create a neutral shared-contract folder or adapter-shaped domain type.

### Public compatibility

Keep existing package exports, prompt submission, socket events, session APIs,
and UI read models stable through shadow phases. A new public subpath or field
requires an explicit consumer inventory and compatibility decision.

## Runtime Evidence And Persistence Contract

SQLite remains canonical. A later schema version may add tables equivalent to:

- `execution_envelope` for candidate, effective, shadow, version, and session
  refs;
- `capability_decision` for one owner-policy result per requested effect;
- `evidence_record` for classified evidence metadata and safe payload refs;
- `evidence_link` for subject, source, supersession, and correlation edges;
- `evidence_acceptance` for verifier, acceptance owner, gate, and result;
- `contract_parity_observation` for legacy/new mismatches and activation state.

Do not add a file projection directory until the schema and read-model contract
are accepted. If a human-readable evidence projection is later required, add
`sessions/<session-id>/evidence/` through a versioned schema/projection migration
with rebuild and rollback tests. Plan files store stable refs rather than live
metrics or full tool output.

## Policy Precedence

Resolve from strongest constraint to narrowest candidate:

1. explicit user denial and cancellation;
2. hard safety and sandbox boundary;
3. positive workspace, tool, external-action, and integration authority;
4. project and loop policy;
5. accepted human gates;
6. user runtime narrowing;
7. mode and purpose candidates;
8. fallback or degraded behavior.

Conflicts produce `require_context`, `allow_degraded`, `require_approval`,
`rescope`, or `block`. They never silently broaden a capability.

## Agent Workflow Architecture

### Execution-policy candidate

- Work purpose: `implement` only after readiness accepts an active slice.
- High-level mode: `loop` for bounded migration phases.
- Escalation mode: `orchestration` only for cross-module slices with distinct
  outputs and stable ownership claims.
- Coordinator mode: `coordination_only` for delegated implementation;
  `coordination_and_integration` only when one named owner also owns final
  integration.
- Execution surface: selected separately at execution time and recorded as
  provenance.
- Evidence tier: E3 by default; E4 for authority, public contracts, schema
  migration, session control, or integration gates.

### Pattern selection

| Phase shape                                     | Pattern                                        | Evidence signal                                      | Aggregation owner             |
| ----------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------- | ----------------------------- |
| contract and baseline freeze                    | `pipeline`                                     | later work depends on accepted versions and baseline | orchestrator                  |
| independent domain, storage, and gateway review | `fan_out_fan_in`                               | distinct boundaries can be reviewed read-only        | domain lead then orchestrator |
| domain implementation with acceptance           | `generator_validator`                          | pure policy has deterministic invariants             | domain lead + validator       |
| schema then adapter then gateway activation     | `pipeline`                                     | ordered compatibility dependency                     | integration owner             |
| bounded cross-module implementation             | `hierarchical_delegation` only after hardening | domain leads can own non-overlapping subtrees        | integration owner             |
| runtime-discovered work                         | `supervisor` only after explicit promotion     | current runtime keeps it planning-only               | human/orchestrator gate       |

### Responsibility and authority

| Binding             | Responsibility      | Owns                                                          | Must not own                                   | Validation/commit boundary            |
| ------------------- | ------------------- | ------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------- |
| runtime-domain-lead | `domain_lead`       | domain language, ports, policy invariants, subtree acceptance | gateway adapters, public UI, final integration | independent domain validator; subtree |
| persistence-builder | `builder`           | versioned SQLite and projection adapters                      | domain policy or public transport              | storage validator; assignment         |
| gateway-domain-lead | `domain_lead`       | authority context, precedence, compatibility, shadow binding  | core policy duplication                        | gateway validator; subtree            |
| contract-validator  | `validator`         | catalog parity, authority, degradation, migration acceptance  | implementation                                 | no commit authority                   |
| integration-owner   | `integration_owner` | accepted subtree integration and delivery evidence            | rewriting accepted delegated output            | integration                           |
| orchestrator        | `orchestrator`      | DAG, global invariants, budgets, gates, recovery              | delegated implementation or self-approval      | none unless separately bound          |

Bindings are candidates for readiness resolution, not fixed providers. The
active loop must resolve them through the framework responsibility catalog,
project profiles, loop-local profiles, and user narrowing before dispatch.

### Parallelism and fan-in

Parallelize only read-only inventory, contract review, and tests that use
separate resources. Serialize shared domain types, public exports, catalog
versions, SQLite migration, composition wiring, and final integration.

Every parallel output must contain scope, source revision, findings, proposed
decision, validation refs, unresolved risk, and touched-resource claims. The
fan-in owner accepts, rejects, or returns each output without re-performing the
whole assignment.

### Context capsule and context budget

Each delegated assignment receives a bounded context capsule containing only:

- the accepted active-slice contract and source revision;
- the governing contract sections and catalog version it must use;
- the module boundary and owned output contract;
- the focused source/test index needed for that output;
- dependencies, claims, validation, stop conditions, and handoff target.

Do not fan out the full roadmap or prior conversation. The readiness review must
set an advisory context budget per binding and a coordinator-held shared index.
When a worker needs evidence beyond its capsule, it returns a context request
instead of silently expanding scope.

### Improvement targets

- lower repeated context loading through stable source indexes and envelope
  refs;
- lower rework by separating mode, authority, topology, and provider decisions;
- faster safe delivery through non-overlapping domain leads and focused
  validators;
- higher truthfulness through degraded and mismatch evidence;
- reusable policy through versioned catalogs instead of prompt-only branches.

## Tool Readiness Preflight

Before any follow-up implementation or dispatch:

1. Verify the selected worktree, package manager, TypeScript, Vitest, SQLite,
   projection, and catalog-check commands on a disposable or read-only path.
2. If an execution surface uses a worker or orchestrator, smoke-test one
   bounded read-only assignment, artifact materialization, completion signal,
   cancellation, and provenance lookup.
3. Verify the fallback to `local_coordinator_only` does not change authority,
   evidence, or completion semantics.
4. Stop rather than repeatedly retrying when the runner, persistence, sandbox,
   or completion signal fails systemically.

Tool readiness proves capability only. It does not grant use of the tool in an
effective envelope.

## Validation Ladder And Retry Policy

Use four validation levels:

1. focused validation: changed policy, migration, adapter, or gateway tests;
2. package validation: affected package typecheck and full package tests;
3. integration validation: core runtime plus gateway compatibility and shadow
   fixtures;
4. final validation: repository typecheck, fitness, CI, migration rebuild, and
   enabled-mode smoke evidence.

After a correction, rerun only the failed or invalidated focused level. Escalate
to package or integration validation when a shared type, catalog version,
schema, fixture, public entrypoint, or composition edge changes. Run the final
level only at the accepted integration boundary.

## Phase Plan

### Phase 0. Readiness, Baseline, And Contract Freeze

Intent:

- turn this roadmap into one bounded, evidence-backed active slice.

Work:

1. Run document validation and the plan-readiness analyzer.
2. Inventory current coordinator, pattern, session, provider, capability, and
   evidence vocabularies and their public consumers.
3. Freeze catalog versions and record field-by-field ownership.
4. Record focused package baselines and existing failures before edits.

Risk:

- treating documentation similarity as runtime parity.

Stop if:

- one owner cannot be assigned to each contract or the first slice crosses a
  public boundary.

Validation:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop-plan.md --format json
```

### Phase 1. Pure Domain Vocabulary And Policy

Intent:

- represent candidates and effective decisions without changing execution.

Work:

1. Add pure domain values and transition invariants.
2. Add deterministic capability and evidence derivation policies.
3. Test authority non-amplification, additive evidence, degradation, and
   unresolved outcomes.
4. Keep all adapters and public entrypoints unchanged.

Risk:

- importing JSON catalog or provider language into the domain.

Stop if:

- domain tests require filesystem, SQLite, network, React, or SDK imports.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

### Phase 2. Catalog Ports And Report-Only Adapter

Intent:

- load versioned catalogs through an application-owned port.

Work:

1. Define inbound resolution and outbound catalog/policy ports.
2. Implement an adapter that validates catalog versions and fails closed on
   unknown ids.
3. Compare static artifact checks with runtime adapter fixtures.
4. Expose no public route and grant no capability.

Risk:

- letting mutable files silently redefine effective runtime policy.

Stop if:

- catalog provenance, version pinning, or fallback behavior is ambiguous.

Validation:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
npm --prefix apps/components/core-domain/agent-runtime run test
```

### Phase 3. Canonical Evidence Ledger And Migration

Intent:

- persist envelope, decision, evidence, acceptance, and parity facts safely.

Work:

1. Version the SQLite schema with forward migration and rollback/rebuild
   strategy.
2. Add append and read-model ports before concrete persistence.
3. Test atomicity, idempotency, classification, redaction, supersession,
   concurrent append, and prior-schema compatibility.
4. Keep file projections optional and derived.

Risk:

- schema migration damages existing sessions or stores prohibited payloads.

Stop if:

- a disposable migration cannot round-trip existing fixtures or secret-safe
  evidence cannot be proven.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

### Phase 4. Gateway Shadow Resolution

Intent:

- compare new policy decisions without changing current execution.

Work:

1. Map conversation purpose and authority context through explicit public
   surfaces.
2. Run the resolver in shadow mode beside current routing and compatibility
   composition.
3. Persist candidate, effective recommendation, rejected candidates, mismatch,
   latency, and unavailable-context observations.
4. Preserve existing prompt, socket, session, and provider behavior.

Risk:

- shadow logic accidentally becomes an execution gate.

Stop if:

- current execution changes, sensitive request content leaks into evidence, or
  mismatches cannot be attributed.

Validation:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Phase 5. Read-Only Mode Activation

Intent:

- activate `communication` and `investigation` before mutation modes.

Work:

1. Define explicit activation flags, rollback, and legacy fallback.
2. Enforce no implicit workspace, tool, network, or session-control access.
3. Verify E0/E1 evidence, source freshness, uncertainty, and degraded results.
4. Observe false routes, user correction, latency, evidence cost, and fallback.

Risk:

- a nominally read-only mode indirectly triggers mutation.

Stop if:

- any effect lacks a capability owner decision or rollback is not immediate.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Phase 6. Bounded Task And Loop Activation

Intent:

- activate `single_task` and `loop` for low-risk, explicitly authorized scopes.

Work:

1. Require positive write/tool authority, bounded claims, validation, budget,
   and evidence requirements.
2. Implement checkpoint, retry, degradation, interruption, and resumption.
3. Start with one package and one non-public delivery boundary.
4. Expand only after accepted mismatch and rollback metrics.

Risk:

- mode label bypasses a capability or ownership policy.

Stop if:

- a full completion claim can be produced from degraded or unvalidated work.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm run typecheck
npm run fitness
```

### Phase 7. Agent-Loop Composition And Orchestration

Intent:

- resolve context-loop execution policy and full agent composition for
  multi-assignment work.

Work:

1. Version and validate optional `executionPolicy` manifest fields.
2. Resolve framework, project, loop-local, and user-narrowed bindings.
3. Materialize assignments, claims, validators, fan-in, integration owner, and
   E3/E4 evidence before dispatch.
4. Keep supervisor and hierarchy behind their separate hardening gates.

Risk:

- orchestration increases cost while centralizing implementation again.

Stop if:

- output ownership, independent validation, aggregation, or integration
  authority is unresolved.

Validation:

```sh
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
npm --prefix apps/components/core-domain/agent-runtime run test
```

### Phase 8. Session Observation And Control

Intent:

- activate `session_control` for explicit sessions without inheriting source
  authority.

Work:

1. Separate observe from pause, resume, cancel, retry, recover, transfer, and
   archive decisions.
2. Require session ref, expected revision, principal authority, causation,
   result evidence, and idempotency.
3. Test stale revisions, concurrent controllers, cancellation, restart, and
   recovery from accepted facts.
4. Expose read models before any user-facing control UI.

Risk:

- a controller replays authority or rewrites prior evidence.

Stop if:

- control operations cannot prove principal, expected revision, and result.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

### Phase 9. Public Observation And UI

Intent:

- expose understandable mode, capability, approval, degradation, and evidence
  state after runtime contracts stabilize.

Work:

1. Define a value-safe public read model and access policy.
2. Show effective versus recommended mode, blocked capabilities, required
   action, evidence coverage, and session-control state.
3. Keep administrator policy editing behind a separate product and security
   gate.
4. Add accessibility, loading, stale-state, error, and rollback UX validation.

Risk:

- UI exposes internal evidence, authority material, or an unenforced promise.

Stop if:

- the read model is unstable or access control cannot be verified.

Validation:

```sh
npm run typecheck
npm run fitness
```

## Slice Rules

- One slice owns one contract or one compatibility edge.
- Separate pure domain policy, schema migration, adapter wiring, public
  contracts, and UI into independently reviewable commits.
- Establish baseline before semantic changes and rerun focused checks before
  broad checks.
- Keep shadow and effective decisions separate in code, storage, metrics, and
  reports.
- Unknown catalog ids, versions, capabilities, evidence kinds, or authority
  refs fail closed or degrade according to an explicit policy.
- A later layer may narrow but never widen an earlier authority decision.
- Do not edit current loop manifests mechanically until the runtime contract is
  ready to consume them.

## Stop Conditions

Stop and return to plan/readiness review when:

- a public package, route, socket, session, provider, or UI contract must
  change;
- a new domain owner or bounded context is required;
- document vocabulary and runtime vocabulary diverge without a migration;
- a report-only mode or finding would become a hard gate;
- schema compatibility, projection rebuild, or rollback is unproven;
- a capability lacks an owner policy or positive authority where required;
- evidence classification, retention, redaction, verification, or acceptance
  is unresolved;
- selected parallel work has overlapping writes or no fan-in owner;
- current execution cannot be preserved during shadow rollout;
- degraded work can be mistaken for complete work;
- supervisor or hierarchy would execute before its own lifecycle hardening.

## Validation Commands

Use the smallest relevant ladder, then widen only when a slice crosses module
boundaries:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm run typecheck
npm run fitness
```

Record pre-existing failures separately. Do not hide a failed focused check
inside a broad aggregate command.

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `feat/ai-execution-mode-evidence-routing`
- Source-control mode: `new_worktree_from_remote_base` unless an accepted active
  slice explicitly continues the current branch
- Worktree policy: use a dedicated worktree for parallel or long-running work
- Branch scope: one bounded active slice only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval
- Commit policy: split domain contract, persistence, gateway shadowing,
  activation, and UI by reviewable meaning
- Required checks: affected package checks, loop contract checks, root
  typecheck/fitness when module boundaries cross, and repository CI
- PR evidence: plan and readiness refs, catalog versions, changed artifacts,
  shadow/compatibility result, validation, rollback, and residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: verify main checks, migration compatibility, and enabled-mode
  observation before expanding activation

## Governance And Fitness Rules

- Domain must not import React, SDK, transport, filesystem, SQLite, or JSON
  catalog details.
- Application must not import concrete adapters.
- Adapter-specific surfaces require explicit subpath exports.
- Conversation intent and control meaning must be imported through its public
  surface, not redefined in agent runtime or gateway.
- Agent-loop manifests are configuration candidates; effective decisions live
  in the runtime ledger.
- JSON/Markdown projections do not become write APIs.
- Static catalog checks remain report-only until lifecycle promotion.
- Runtime enforcement requires versioned parity fixtures, shadow metrics,
  accepted false-positive bounds, rollback, and an explicit owner decision.
- Hard safety, denial, sandbox, security, migration, destructive operation,
  external action, and release gates remain stronger than mode selection.

## Completion Criteria

The full loop is complete only when:

- all six modes have accepted domain semantics and transition tests;
- every requested effect has an explicit capability owner decision;
- evidence tiers and additive capability requirements are implemented,
  classified, verified, and safely retained;
- document catalogs, runtime domain, persistence, read models, and active loop
  manifests report the same accepted versions;
- shadow comparison demonstrates bounded mismatches and safe fallback;
- each activation phase has accepted rollback and degradation evidence;
- `.collab/memory` can persist and rebuild canonical envelope and evidence
  projections without alternate roots;
- agent composition, assignment ownership, validation independence, fan-in,
  and integration authority are materialized for orchestration;
- session observation and control are revision-safe and do not inherit source
  authority;
- public APIs and UI, if added, expose only value-safe accepted read models;
- focused package checks, repository typecheck, fitness, and required CI pass;
- final delivery reports catalog/runtime parity, evidence coverage, residual
  risk, activation state, and rollback state.

Writing this plan or adding report-only catalogs does not satisfy these
completion criteria.
