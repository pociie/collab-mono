# Six-Mode Consistent Escalation Restart

## Decision

- Status: `user_selected_restart_pending_bounded_slice_readiness`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Owner module: `@collab/feature-agent-runtime`
- Compatibility consumer: `@collab/app-chat-gateway`
- Runtime effect of this decision: `none`
- Authority effect of this decision: `none`

The six execution modes remain:

```text
communication
investigation
single_task
loop
orchestration
session_control
```

The first five form the primary participation ladder. `session_control` is an
explicit branch for an existing session and is not a higher complexity tier.
Initial request classification may select the smallest sufficient mode
directly. An active execution may only promote through one adjacent primary
edge at a time. Entering or leaving `session_control` is an explicit control or
resume transition, not rank promotion.

## Why The Restart Is Needed

The repository currently has two different implementations with different
meanings:

1. `domain/execution-routing/` contains private, pure, zero-effect Phase 1
   policies. They define the six canonical modes and select an operating shape
   from normalized facts, but no runtime consumer invokes them.
2. `domain/execution-mode/` and the Chat Gateway shadow path are reachable
   compatibility code. They couple a mode to model tier, reasoning effort,
   workflow shape, workspace requirements, supported capabilities, and a
   four-purpose `purpose -> mode` mapping.

The second implementation must not become the target model. Mode describes
participation shape only. Model/provider choice, reasoning effort, pattern,
coordinator mode, execution surface, capability authority, evidence, workspace
authority, and budget remain independent owner decisions.

## Gateway Shadow, In Plain Language

The effective Gateway route remains the current legacy route. The opening
shadow observer runs in a guarded `try/catch`, derives a second in-memory
candidate, records it, and discards failures. It must not select the effective
route or grant a capability.

The target shadow contract is deliberately smaller than the existing
comparison:

```text
effective legacy route ref + optional canonical projection candidate
candidate selected mode
initial | stay | promote | enter_session_control | resume | unresolved
next adjacent mode when promotion is required
required action refs for context, approval, or block
selection and policy evidence refs
zero runtime effect and zero authority effect
```

The original Phase 4 comparison list is split by responsibility rather than
treated as one mode-selection payload:

| Original comparison                                    | Restart disposition                                              | Stable representation                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| existing route versus new initial mode                 | keep in shadow after an explicit legacy-to-canonical translation | effective legacy route ref, projection candidate/status/version/evidence, new candidate |
| observed complexity versus recommended promotion point | replace the subjective complexity label                          | normalized operating-shape fact refs, target mode, adjacent next mode, checkpoint ref   |
| why promotion could not occur                          | keep as a deterministic unresolved result                        | policy code plus required context, approval, safety, budget, or session action refs     |
| required capability difference                         | keep as an independent authority-owner observation               | requested capability refs and five-state owner/safety decision refs; never a mode grant |
| budget increase                                        | keep outside mode selection                                      | budget-owner observation ref and bounded delta; never infer it from a mode label        |
| false escalation                                       | move to offline evaluation                                       | accepted labeled fixture or later outcome ref compared with the recorded candidate      |
| missing escalation                                     | move to offline evaluation                                       | accepted labeled fixture or later outcome ref compared with the recorded candidate      |
| completion-time difference                             | move to optional telemetry                                       | separately governed timestamps joined by correlation ref                                |
| latency and evidence cost                              | move to optional telemetry                                       | separately governed measurements joined by correlation ref                              |

Runtime shadow records therefore answer only, "what deterministic candidate
would the new policy have produced at this checkpoint?" They do not claim to
know actual complexity, whether the candidate was ultimately right, or how
quickly the alternate execution would have completed. False/missing escalation
requires accepted ground truth and is a later evaluator result, not a live
router fact.

No free-form `reason`, chain-of-thought, prompt excerpt, or model rationale is
part of the contract. Stable policy codes identify the rule that fired;
normalized evidence refs identify the supporting facts; required-action refs
identify what must happen before reconsideration. Human-readable explanations
are projections from those values and are not canonical decision material.
Exact validators reject private-reasoning and raw-content keys rather than
silently dropping them, and typed failures never echo their values. The private
domain decision has no persistence; the later Gateway shadow recorder accepts
only an allowlisted projection. Localized UI text may be generated from a
stable policy code but is never promoted back into decision evidence.

The following are not activation requirements for the six-mode feature and are
removed from the restart scope:

- subjective `false escalation` or `missing escalation` labels;
- inferred "actual complexity" scores;
- predicted or compared completion times;
- latency and evidence-cost optimization;
- topology-versus-mode-workflow comparison;
- model-tier-versus-mode-profile comparison;
- prompt-selected agent roles as mode evidence.

Latency, cost, and model selection may be governed by their own policies. They
must not decide the execution mode or block this mode-contract migration.

## Keep, Isolate, Replace, And Remove

### Keep As Canonical Phase 1 Input

- `routing-vocabulary.ts` six-mode vocabulary;
- `routing-domain-contract.ts` candidate/effective separation;
- `operating-shape-selection-policy.ts` normalized fact selection;
- purpose/workstream derivation, request-slice decomposition, and capability-
  request derivation policies;
- report-only catalog parity and authority non-amplification rules.

### Keep Temporarily As Compatibility-Only

- public `deriveRuntimeExecutionProfile` and `evaluateRuntimeModeTransition`
  contracts;
- current Gateway opening route and its no-throw observer boundary;
- legacy public package entries and current route/session outputs.

Compatibility code remains authoritative only until the accepted replacement
has shadow parity and an explicit activation decision. It must not be imported
by the new private domain policies.

### Replace Before Activation

- purpose-to-mode mapping with normalized operating-shape facts;
- direct multi-rank runtime jumps with initial direct selection plus adjacent
  active-run promotion;
- mode-owned model/reasoning/workflow/workspace/capability defaults with
  independently resolved policy decisions;
- Gateway mismatch categories based on topology and model tier with the small
  candidate-versus-effective transition observation above.

### Remove Only After Consumer And Parity Proof

- legacy mode-owned model tier and reasoning effort;
- mode-owned workflow and workspace requirement;
- mode-owned `supportedCapabilities` filtering;
- Gateway `PromptRunShadowModeSelector` purpose shortcut;
- topology/model-tier shadow mismatch categories;
- dormant continuation/binding machinery that has no accepted effective
  consumer.

Removal is not part of the first two source slices. Public or composed removal
requires an exact consumer inventory, compatibility decision, focused tests,
and rollback. Unproven code is isolated before it is deleted.

## Target Decision Model

The target mode decision consumes normalized facts, not private reasoning or a
free-form explanation:

```ts
type PrimaryExecutionMode =
  | 'communication'
  | 'investigation'
  | 'single_task'
  | 'loop'
  | 'orchestration';

type ExecutionModeCheckpointKind = 'initial' | 'active_checkpoint' | 'session_resume';

type ExecutionModeReassessmentStatus =
  | 'initial'
  | 'stay'
  | 'promote'
  | 'enter_session_control'
  | 'resume'
  | 'unresolved';

interface ExecutionModeReassessmentInput {
  readonly checkpointKind: ExecutionModeCheckpointKind;
  readonly currentMode?: RoutingExecutionMode;
  readonly operatingShapeSelection: OperatingShapeSelection;
  readonly checkpointRef: string;
  readonly sessionContext?: {
    readonly sessionRef: string;
    readonly expectedRevision: number;
    readonly requestedAction: SessionControlAction;
    readonly lifecycleStatus: 'active' | 'paused' | 'terminal';
    readonly suspendedPrimaryMode?: PrimaryExecutionMode;
    readonly evidenceRefs: readonly string[];
  };
}
```

`initial` forbids `currentMode` and directly returns the smallest resolved
candidate. `active_checkpoint` requires `currentMode` and preserves it when a
weaker shape is observed. When promotion is needed, it returns the final
`observedTargetMode` separately from the single adjacent `nextMode` for this
checkpoint. `session_resume` requires current `session_control`, explicit
`requestedAction: resume`, a non-terminal lifecycle, and a validated
`suspendedPrimaryMode`. For resume, operating-shape selection validates the
control action; it is not the resumed primary target.

Every result carries `status`, `checkpointRef`, a stable `policyCode`,
`selectionEvidenceRefs`, `authorityEffect: none`, and `runtimeEffect: none`.
`observedTargetMode` exists for resolved initial, stay, promotion, and session
entry results. `nextMode` exists only for `initial`, `promote`, or
`enter_session_control`. Resume forbids both fields and carries the separately
validated `resumeTargetMode`. `unresolved` carries only
`missingContextKinds`; Phase 1G cannot create required-action refs that its
input does not own. The application transition-readiness result adds
owner-sourced action refs later. Results are deterministic, deeply immutable,
input-preserving, and value-safe.

`session_control -> session_control` is `stay`. `cancel`, `archive`, and a
terminal session never produce `resume`; lifecycle owners decide terminal
state, while this policy returns unresolved when asked to resume it. Entry into
`session_control` still requires the explicit session facts validated by
operating-shape selection. No session action or lifecycle mutation occurs here.

Mode candidacy and transition readiness are separate decisions:

```text
mode reassessment
  -> observed target mode + adjacent next mode, or explicit resume target

independent transition readiness
  -> ready | require_context | require_approval | block
```

Capability-owner, hard-safety, budget, cancellation, and session-revision
owners may block or defer a transition. They do not rewrite the observed mode
or select a different one. Their first composition point is the application
use case, not the private reassessment policy.

AI may produce normalized observation candidates. It may not select an
effective mode, grant authority, skip a required adjacent transition, remove a
gate, or claim completion. Deterministic owner policies make those decisions.

## Bounded Delivery Order

### Slice R1: Capability Owner And Hard Safety

Complete the already selected Phase 1F work order. A requested capability must
have a five-state owner and hard-safety decision before an active mode
transition can execute. This is the delivery order, not an input dependency:
the R2 pure mode policy does not consume capability, hard-safety, budget, or
cancellation decisions. The exact Phase 1F readiness and source scope remain
authoritative.

### Slice R2: Private Mode Reassessment Policy

Publish a separate Phase 1G work order/readiness and then add exactly one
private pure-domain policy after its fresh immutable E4 acceptance:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/execution-mode-reassessment-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-execution-mode-reassessment-policy.test.ts
```

The policy calls or consumes canonical operating-shape selection, applies the
primary ladder and explicit session-control branch, and returns a zero-effect
decision. It has no application, adapter, composition, persistence, Gateway,
public export, provider, model, tool, dispatch, or session mutation effect.

### Slice R3: Catalog Transition Reconciliation

The current report-only catalog v1 and parity fixtures allow multi-rank direct
transitions. They remain historical compatibility evidence and are an explicit
parity blocker; R2 must not claim alignment with them. A separately reviewed
catalog v2 splits `initialSelectionTargets`, `activePromotionTargets`, and
`sessionControlTargets`. Only active promotion is adjacent on the primary
ladder. Catalog and parity fixture changes have their own exact work order,
rollback, and E4 gate; they are not hidden inside R2's three files.

### Slice R4: Legacy Route Read-Only Projection

Translate the currently authoritative Gateway route without claiming that it
is already a canonical effective mode:

```text
effectiveLegacyRouteRef
legacyToCanonicalModeProjection
projectionStatus: resolved | unresolved
projectionPolicyVersion
projectionEvidenceRefs
```

This is a read-only `legacy mode projection candidate`. It is not an effective
mode and grants no authority. Reverse projection from a new decision into the
old public runtime shape is deferred until an activation compatibility slice
demonstrates that it is required.

### Slice R5: Application Reassessment Use Case

Add an inbound use case and owner ports that coordinate current envelope,
operating-shape facts, capability/hard-safety decisions, budget, cancellation,
and session revision. Application remains thin; adapters supply concrete
catalog, persistence, and runtime facts.

### Slice R6: Minimal Gateway Shadow

Replace the current coupled shadow selector/profile comparison with the small
candidate-versus-effective observation. Keep legacy execution authoritative,
no-throw, and immediately disableable. Remove obsolete mismatch fields only
with a private consumer inventory and focused Gateway tests.

The recorder contract is exact-shape and text-free: correlation refs, policy
version, closed status/policy/missing-context codes, mode fields, evidence-ref
counts or opaque refs, and zero-effect markers only. It rejects and never
persists raw request content, free-form reason/rationale, prompt excerpts,
model output, private reasoning, or chain-of-thought.

### Slice R7: Staged Activation

Activate in this order, each with an explicit flag and rollback:

1. `communication` and `investigation`;
2. `communication -> investigation` promotion;
3. `single_task` and `investigation -> single_task`;
4. `loop` and `single_task -> loop`;
5. `orchestration` and `loop -> orchestration`;
6. explicit `session_control` entry and resume.

## Agent Composition

`artifacts/agents/refactor/` supplies skills, not a standalone agent profile.
Each source slice therefore uses:

```text
context-curator
  -> bounded-source-implementer with refactor skills
  -> independent quality-reviewer
  -> at most one bounded correction
  -> bounded-integration-owner with no content-edit authority
```

The generator loads:

- `domain-collaboration-refactor` for policy and decision responsibility;
- `behavior-preserving-test-design` for compatibility and invariants;
- `hexagonal-project-structure` for dependency direction and private surfaces.

Each assignment receives exact owned paths, read-only paths, source base,
output contract, stop conditions, and validation commands. Profile names and
mode labels grant no write, validation, integration, or commit authority.

## Validation And Acceptance

R1 uses the validation ladder frozen in the Phase 1F work order. R2 adds
focused coverage for:

- direct initial selection of all six modes;
- every primary adjacent promotion;
- multi-rank targets returning only the next adjacent mode;
- weaker observations retaining the current primary mode;
- explicit session-control entry and valid resume;
- unresolved selection preservation;
- no authority, budget, model, provider, topology, tool, or agent inference;
- unsafe material, replayable authority, mutation isolation, determinism, and
  deep freeze.

Focused validation precedes package checks. Run these exact commands for R1:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- \
  test/execution-routing-domain-contract.test.ts \
  test/execution-routing-operating-shape-selection-policy.test.ts \
  test/execution-routing-purpose-workstream-derivation-policy.test.ts \
  test/execution-routing-request-slice-decomposition-policy.test.ts \
  test/execution-routing-capability-request-derivation-policy.test.ts \
  test/execution-routing-capability-owner-hard-safety-decision-policy.test.ts
```

Run the same cumulative suite through R2:

```sh
npm --prefix apps/components/core-domain/agent-runtime test -- \
  test/execution-routing-domain-contract.test.ts \
  test/execution-routing-operating-shape-selection-policy.test.ts \
  test/execution-routing-purpose-workstream-derivation-policy.test.ts \
  test/execution-routing-request-slice-decomposition-policy.test.ts \
  test/execution-routing-capability-request-derivation-policy.test.ts \
  test/execution-routing-capability-owner-hard-safety-decision-policy.test.ts \
  test/execution-routing-execution-mode-reassessment-policy.test.ts
```

After either focused suite, run the complete clean-base ladder:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
node artifacts/agent-loop/document/plan-execution-readiness/scripts/check_readiness_contract.cjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-routing-acceptance-corpus.mjs
node docs/plan/agent-runtime/ai-execution-mode-evidence-routing-loop/scripts/check-runtime-gateway-parity-fixtures.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
python3 artifacts/loop-architecture/scripts/check_loop_registry.py --strict
npm run typecheck
npm run fitness
```

The clean-base ladder deliberately retains Gateway and root proof for these
private slices. Later cross-module slices rerun it; no shadow or compatibility
observation may be reported as an effective execution decision.

## Current Documentation Publication Slice

The only active write slice is documentation-only. Its preflight baseline is
the clean immutable revision selected by the future integration owner; the
current mixed working tree is not eligible because unrelated
`runtime-context-discovery` work is present. Owned paths are limited to this
decision, its two index links, the Phase 1F readiness correction, and the Phase
1G work-order/readiness pair. All source, catalog, fixture, Gateway, package,
and runtime paths are read-only.

The future source baseline is a clean child worktree at the exact committed and
fresh-E4-accepted documentation revision. Phase 1F owns the first child; Phase
1G receives a later child at the exact immutable Phase 1F delivery commit only
after Phase 1F release. The shared `domain/execution-routing/index.ts` path is a
sequential overlap, never a parallel claim.

The evidence strategy is an exact document diff and digest followed by an
independent E4 review of the committed revision and an explicit activation
checkpoint for one source slice. Tool readiness requires Prettier, loop-link
validation, AI execution contract validation, routing corpus/parity, package
checks, root typecheck, and fitness as selected by the accepted slice.
Completion means the documents are immutable, the reviewer records `ACCEPTED`
or an exact narrowed allowlist, unrelated working-tree changes are excluded,
and no source write occurred before that decision.

## Stop Conditions

Stop and return to readiness when:

- a mode label grants a capability, model, tool, workspace, dispatch, commit,
  session-control, or external-effect decision;
- `session_control` is treated as the highest primary rank;
- private reasoning or prompt-selected authority becomes transition material;
- an active run skips a required adjacent primary transition;
- degraded or unresolved work can claim full completion;
- a public, schema, persistence, Gateway, or composition edit appears in R1 or
  R2;
- legacy removal lacks a consumer inventory and rollback;
- generator and validator are the same assignment;
- focused validation fails or accepted file digests change during integration.
