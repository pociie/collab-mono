# Phase 1B Operating-Shape Selection Policy Work Order

## Status And Authority

- Status: `completed`
- Candidate slice: `phase1b-operating-shape-selection-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Required readiness decision:
  [Phase 1B Readiness](../readiness/phase-1b-readiness.md)
- Dependency delivery:
  [Phase 1A Routing Domain Contract Delivery](../delivery/phase-1a-routing-domain-contract-delivery.md)
- Candidate source base:
  `85edba47156086fb2c2c5079a9267c3366682719`
- Accepted immutable candidate revision:
  `0a49b36fe570147afa49344965ed6b631c91d891`
- Implementation revision:
  `62c65de8b0d02523d17e2c41e9394516ffd5d149`
- Runtime session: `issue42-phase0r-f93d8b5`
- Readiness Run: `run_d8cbdd0a34d7`
- Evidence tier: `E4`

This exact source-controlled work order was accepted by an independent E4
validator at the immutable revision above and completed in the implementation
revision. The named composition and assignments are complete, all three write
claims are released, and no broader or successor authority follows from this
status.

## Outcome Contract

Add one private, provider-neutral, pure-domain policy that converts already
normalized operating-shape evidence into an ordered set of execution-mode
candidates and explicit unresolved context. It implements the plan's
operating-shape precedence without creating an effective envelope, granting a
capability, interpreting raw prompt text, or changing current runtime behavior.

The policy must distinguish these shapes in this order:

1. control of an explicitly selected existing session;
2. multiple assignments, specialists, independent validators, branches, or
   leads that require aggregation;
3. one-owner checkpointed, iterative, or multi-phase work;
4. one bounded output with one primary task boundary;
5. evidence-backed inspection without requested mutation;
6. a direct response with no execution state or requested effect.

When several complete shapes apply, the result retains every valid candidate
in that precedence order. When the winning shape lacks required evidence, the
result retains its candidate but returns an explicit `require_context`,
`rescope`, or `block` outcome and names the missing context instead of silently
falling through to a weaker mode.

## Input Contract

The policy accepts value-safe normalized facts only. The exact implementation
may refine names while preserving these independent groups:

| Fact group      | Required meaning                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| session control | requested observe/pause/resume/cancel/retry/recover/transfer/archive actions, explicit session ref, expected revision, evidence |
| collaboration   | bounded assignment/specialist/validator/branch/lead counts, aggregation need, known dependency shape, evidence                  |
| iteration       | checkpointed/iterative/multi-phase signals, bounded phase or revision count, stop-condition refs, evidence                      |
| bounded task    | primary task-boundary ref, output-contract ref, evidence                                                                        |
| inspection      | evidence-backed inspection signal and mutation intent `none`, `requested`, or `unknown`                                         |
| direct response | direct-response eligibility and whether any execution state or effect is required                                               |

The input does not accept work purpose, workstream, coordinator mode, pattern,
execution surface, model, provider, reasoning effort, agent id, binding,
capability decision, human-gate result, credential, or authority material.
Those axes have separate owners. Raw prompt or attachment text is also outside
this slice.

Every positive signal needs one or more value-safe evidence refs. Counts and
revision values are bounded safe integers. Unknown fields, accessors, polluted
prototypes, cyclic material, replayable authority keys, and non-value-safe ids
or refs fail as typed domain-contract errors.

## Output Contract

The deeply immutable result contains only:

- `status`: `resolved` or `unresolved`;
- ordered `candidates` from the six routing execution modes;
- one recommended candidate and its alternatives when resolved;
- selection evidence refs attributable to the matching shape facts;
- an unresolved outcome and ordered missing-context kinds when unresolved;
- `authorityEffect: none`.

The output must never include an effective capability decision, allowed effect,
workspace path, concrete execution surface, pattern binding, agent/model/provider
selection, session mutation result, completion claim, or commit authority.

## Deterministic Selection Invariants

- An explicit session-control action cannot resolve without a session ref; a
  mutating control action also requires an expected revision.
- Multiple contribution units do not become `orchestration` unless aggregation
  is required and dependency shape is known. Missing aggregation or dependency
  evidence returns context rather than guessing another mode.
- A `loop` candidate requires bounded revision/phase material and at least one
  stop-condition ref.
- A `single_task` candidate requires both a primary boundary and output
  contract.
- `investigation` requires evidence-backed inspection and no requested
  mutation.
- `communication` is eligible only when no execution state, effect, inspection,
  bounded task, iteration, collaboration, or session-control signal remains.
- Requested mutation is a shape signal only. It never proves workspace-write,
  command, external-action, integration, or commit authority.
- Purpose, workstream, mode hints, topology hints, model/provider hints, agent
  ids, and prompt-selected authority cannot change the result.
- Missing higher-precedence evidence cannot be hidden by a lower-precedence
  resolved candidate.
- Candidate selection cannot instantiate `RuntimeModePolicyCatalog`, construct
  `EffectiveRoutingEnvelope`, dispatch work, or persist a session.

## Owned Write Scope

Only these paths may be modified by the generator:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/operating-shape-selection-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-operating-shape-selection-policy.test.ts
```

The focused test file is new. The existing Phase 1A contract and test remain
read-only dependencies in this slice.

## Explicit Non-Scope

- no `routing-domain-contract.ts` or existing Phase 1A test change;
- no Conversation purpose or legacy route-hint translation;
- no `RuntimeModePolicyCatalog`, transition, compatibility projection, or
  existing application use-case change;
- no capability or evidence derivation policy;
- no catalog port or JSON catalog import;
- no public package export, package manifest, composition, adapter, Gateway,
  socket, UI, schema, SQLite, projection, manifest, or source-control
  automation change;
- no runtime activation, binding seed, continuation, cancellation, transfer,
  provider/model selection, tool invocation, dispatch, mutation, commit, or
  integration effect;
- no natural-language parser or LLM call.

Any need to enter one of these scopes returns to readiness instead of widening
this work order.

## Agent Composition And Delivery

The implementation composition is an outer `pipeline` with one nested
`generator_validator`:

```text
readiness and atomic claim checkpoint
  -> runtime-domain-lead generator
  -> independent contract-validator
  -> bounded correction or stop
  -> accepted fan-in and package/architecture checks
  -> named integration-owner commit
  -> delivery checkpoint
```

| Binding               | Owns                                                                      | Must not own                                                      | Commit boundary |
| --------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------- |
| `orchestrator`        | DAG, budget, stop conditions, recovery, evidence routing                  | implementation, independent validation, self-approval             | none            |
| `runtime-domain-lead` | the three claimed files and pure selection invariants                     | readiness, public/runtime/Gateway/schema changes, self-validation | none            |
| `contract-validator`  | independent scope, behavior, adversarial, compatibility, and test verdict | implementation, correction edits, integration, readiness, commit  | none            |
| `integration-owner`   | accepted-path staging, widened checks, commit, delivery reconciliation    | rewriting rejected output or replacing validator acceptance       | integration     |

Coordinator mode is `coordination_and_integration` only because the selected
coordinator is separately bound as the named integration owner. Role labels,
mode candidates, model selection, or worker identity do not grant either
binding.

## Assignment And Claim Contract

The accepted runtime ids are reserved as follows:

- composition:
  `issue42.phase1b.composition.pipeline-generator-validator-v1`;
- generator assignment:
  `issue42.phase1b.assignment.runtime-domain-lead`;
- validator assignment:
  `issue42.phase1b.assignment.contract-validator`;
- integration assignment:
  `issue42.phase1b.assignment.integration-owner`;
- policy claim:
  `issue42.phase1b.claim.operating-shape-policy`;
- private barrel claim:
  `issue42.phase1b.claim.execution-routing-index`;
- focused test claim:
  `issue42.phase1b.claim.operating-shape-policy-test`.

All three write claims are acquired atomically immediately before generator
dispatch. Any conflict prevents the whole assignment. Claims are released
together after accepted fan-in and commit, or together during rollback. The
validator receives validate-only scope and no write claim.

## Context Capsule And Budget

The generator receives only:

- this work order and its accepted readiness revision;
- the plan's target-state operating-shape precedence and Phase 1 section;
- Phase 1A execution-routing vocabulary, domain-contract type names, and
  focused test index;
- AI execution governance mode/authority separation;
- exact owned paths, claims, validation commands, and stop conditions.

It does not receive the entire roadmap, Gateway implementation, persistence
design, or later activation phases. Advisory budget: 14 source documents or
equivalent targeted excerpts, one generator revision plus at most two bounded
validator-requested corrections, three write claims, and no delegated child.

## Verification Ladder

Focused:

```sh
npm --prefix apps/components/core-domain/agent-runtime run test -- test/execution-routing-operating-shape-selection-policy.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test -- test/execution-routing-domain-contract.test.ts
```

Package:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

Integration and architecture:

```sh
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-routing-acceptance-corpus.mjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-runtime-gateway-parity-fixtures.mjs
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

Run targeted Prettier and diff checks over accepted paths before staging. Root
typecheck and fitness run only at an accepted cross-module/final boundary; any
known unrelated baseline is reported separately and cannot hide a new failure.

## Acceptance And Commit Contract

The validator returns `accepted`, `narrowed`, or `rejected` with exact source,
test, compatibility, adversarial, and residual-risk evidence. `narrowed`
returns only to the generator within the revision budget. `rejected` releases
claims and creates no implementation commit.

On acceptance, the integration owner stages exactly the three claimed paths,
reruns the widened ladder, creates one implementation commit, records the SHA
in `.collab/memory`, releases all claims, and promotes one delivery summary.
The implementation commit must state that public/runtime/schema/Gateway effects
are `none`.

## Stop Conditions

Stop and return to readiness if:

- operating shape cannot be selected without raw prompt interpretation;
- purpose, workstream, mode hint, pattern, agent, model, provider, or authority
  is needed as an implicit permission or direct mode grant;
- a missing higher-precedence fact falls through to a weaker successful mode;
- an effective envelope, capability decision, execution action, or completion
  claim is created;
- existing runtime policy, public exports, consumers, Conversation, Gateway,
  persistence, schema, or catalog files must change;
- JSON, filesystem, SQLite, network, React, SDK, provider, or transport code
  enters the domain;
- a claim conflicts, validator independence is lost, or source scope widens;
- focused invariants or package/architecture checks fail after bounded
  correction.
