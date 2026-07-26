# A2A Plan-Loop Composition Lifecycle Hardening Proposal

## Purpose

Define the bounded `agent-runtime` lifecycle hardening proposal opened by `tmp/harness/a2a-loop-composition-hardening/promotion-intake.json`.

This proposal does not approve runtime A2A execution. It defines the controls that must exist before a later implementation slice can consider bounded reviewer collaboration for composed harness plan loops.

## Selected Scenario

| Field | Value |
|---|---|
| `selectedCandidate` | `a2a_runtime_behavior` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `ownerModule` | `agent-runtime` |
| `scenarioId` | `p4_plan_loop_composition_local_phase_insufficiency` |
| `problem` | Repeated `local_phase_execution` over composed harness plan packets can reopen broad discovery/document reconciliation after completed P2/P3/P4 evidence instead of converging on one bounded next action. |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts` as a lifecycle policy/value object; no runtime execution port is selected. |
| `runtimeImpact` | `lifecycle_hardening` only. |
| `publicSurfaceImpact` | `none`; any public lifecycle status requires a separate public contract gate. |

## Proposed Lifecycle Boundary

| Control | Proposal |
|---|---|
| Lifecycle root | `A2AReviewerLifecyclePlan` owns reviewer collaboration state as report-only lifecycle hardening material. It records start/stop/rollback decisions but does not spawn agents. |
| Role contracts | Fixed reviewer roles: `business_flow_reviewer`, `module_owner_reviewer`, `runtime_policy_reviewer`, `aggregation_reviewer`, and optional `test_scope_reviewer`. Each role receives the same evidence refs and returns structured findings only. |
| Worker cap | Maximum 3 concurrent reviewer workers for the first implementation slice. Additional roles run sequentially or are skipped. |
| Budget | Maximum 2 review rounds; stop on unchanged decision-state fingerprint for 3 iterations; future implementation must add token/time budget fields before execution. |
| Aggregation | `fan_out_fan_in` with one synthesis owner. Disagreement escalates to a targeted question, not another broad audit. |
| Stop condition | Stop when the selected target/scenario is absent, the decision fingerprint is unchanged for 3 iterations, validation fails, budget is exhausted, or reviewers disagree on ownership/runtime/public impact. |
| Rollback | Configuration must return to `local_phase_execution` without changing traces, public payloads, route meaning, tool grants, or existing validator behavior. |
| Tool boundary | A2A reviewer collaboration must not widen tool, MCP, skill, hook, runtime policy, route, or public socket grants. Reviewers operate on supplied evidence refs only. |
| Observation plan | Record quality of decision, validation outcome, cost/latency, reviewer disagreement, rollback decision, and governance stop reason. |

## Non-Owner Rules

| Module | Rule |
|---|---|
| `conversation` | Owns route meaning only. It must not select A2A runtime agents or lifecycle execution. |
| `chat-gateway` | May capture CLI/socket evidence and project internal policy status. It must not execute A2A, widen public payloads, or add prompt request metadata for A2A execution. |
| `agent-runtime` | Owns any future lifecycle/policy execution. It must preserve rollback to `local_phase_execution`. |
| support tooling | May validate intakes and produce reports. It must not convert policy observation into execution permission. |

## Selected Implementation Slice Candidate

The first implementation slice should be domain-only and report-only.

| Item | Selection |
|---|---|
| Domain artifact | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts` |
| Export surface | `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` |
| Test artifact | `core-domain/agent-runtime/test/a2a-reviewer-lifecycle-policy.test.ts` |
| Main value object | `A2AReviewerLifecyclePlan` |
| Main policy | `A2AReviewerLifecyclePolicy` |
| Snapshot | `A2AReviewerLifecyclePlanSnapshot` with `scenarioId`, `mode`, reviewer roles, evidence refs, controls, stop reasons, rollback mode, boundary grants, and decision classification. |
| Decision states | `local_phase_execution`, `hardening_ready_report_only`, `blocked_missing_controls`, `stopped_repeated_fingerprint`, `stopped_budget_exhausted`, `stopped_boundary_conflict`, `stopped_disagreement`. |
| Runtime behavior | None. The policy returns snapshots only and cannot call model, tool, MCP, hook, route, socket, or runtime driver surfaces. |
| Implementation status | Completed as domain-only/report-only on 2026-07-11. |

## Implementation Gate

A later TypeScript implementation slice may open only after a filled intake names:

| Required Field | Still Needed |
|---|---|
| Concrete `agent-runtime` artifact | Selected: `domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts`. |
| Structured reviewer contract | Selected for the first slice: role id, purpose, evidence refs, expected response contract, timeout behavior as text, and no tool grants. |
| Budget model | Selected for the first slice: worker cap, maximum review rounds, unchanged fingerprint limit, optional token/time budget labels, and revision cap. |
| Aggregation model | Selected for the first slice: synthesis owner, disagreement policy, escalation output, and no-hidden-memory rule. |
| Rollback model | Selected for the first slice: policy decision returns `local_phase_execution`; no config write or runtime mutation. |
| Tool-boundary proof | Required in the first slice test: reviewer lifecycle snapshots preserve `allowedGrantKinds = []` and `runtimeBehavior = report_only`. |
| Regression scenario | Required in the first slice test: unchanged decision fingerprint count of 3 returns `stopped_repeated_fingerprint` with problem/root-cause evidence. |

## Candidate Test Scope

The focused test scope should include:

| Test | Purpose |
|---|---|
| Lifecycle root initializes reviewer collaboration in disabled/report-only mode. | Prevents accidental runtime execution. |
| Budget and worker cap stop reviewer collaboration. | Prevents runaway delegation. |
| Unchanged decision fingerprint for 3 iterations stops with a problem/root-cause record. | Prevents meaningless loop repetition. |
| Aggregation disagreement escalates to a targeted question. | Prevents ambiguous synthesis. |
| Tool-boundary regression preserves existing grants and public payloads. | Prevents permission expansion. |
| Rollback returns to `local_phase_execution`. | Preserves compatibility. |

## Current Decision

The validated intake opens this proposal lane, not runtime code.

Implemented slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-lifecycle-policy.ts` | Added `A2AReviewerLifecyclePolicy`, `A2AReviewerLifecyclePlan`, snapshot types, stop decisions, boundary conflict handling, budget handling, repeated fingerprint handling, and report-only runtime/public impact fields. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the new lifecycle policy artifact. |
| `core-domain/agent-runtime/test/a2a-reviewer-lifecycle-policy.test.ts` | Focused tests cover missing controls, hardening-ready report-only state, repeated fingerprint stop, budget exhaustion, disagreement escalation, and tool-boundary no-grant regression. |
| `core-domain/agent-runtime/application/ports/inbound/evaluate-a2a-reviewer-lifecycle.ts` | Added a read-only inbound contract for evaluating the lifecycle hardening policy. |
| `core-domain/agent-runtime/application/use-cases/evaluate-a2a-reviewer-lifecycle-use-case.ts` | Added a use-case factory that delegates to `A2AReviewerLifecyclePolicy` and returns report-only snapshots. |
| `core-domain/agent-runtime/test/evaluate-a2a-reviewer-lifecycle-use-case.test.ts` | Focused tests prove default policy delegation, injectable report assembly, repeated fingerprint stop, and tool-boundary conflict preservation. |
| `core-domain/agent-runtime/domain/trace/runtime-preparation-trace.ts` | Added the `a2a_reviewer_lifecycle` trace kind and report-only projection for `A2AReviewerLifecyclePlanSnapshot`. |
| `core-domain/agent-runtime/application/runtime-preparation-trace-section.ts` | Added an optional A2A reviewer lifecycle trace section. |
| `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts` | Projects the optional report-only lifecycle snapshot when present. |
| `core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts` and `prepare-runtime-execution-use-case.ts` | Preserve optional `a2aReviewerLifecycle` report material through preparation output for trace projection. |

Validation:

```sh
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime test -- evaluate-a2a-reviewer-lifecycle-use-case.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime test -- runtime-preparation-trace.test.ts evaluate-a2a-reviewer-lifecycle-use-case.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-implementation-slice/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-read-model-use-case/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-loop-composition-trace-projection/promotion-intake.json --plan-dir docs/plan/harness --format json
```

All passed on 2026-07-11.

Completed continuation: [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md) selected count-only `chat-gateway` CLI evidence projection for internal `a2a_reviewer_lifecycle` traces, and [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md) records the completed implementation. The original ask-decision draft at `tmp/harness/a2a-loop-composition-cli-evidence-summary/promotion-intake.json` is now historical completion evidence, not an active gate.

Next allowed action: keep P4 in lifecycle hardening mode. Reopen only with a new repeated local-execution failure or insufficiency scenario that names lifecycle root, worker cap, budget, aggregation rule, stop condition, rollback owner, tool boundary, owner module, changed artifact, acceptance scenario, and focused validation. Do not reopen the completed CLI evidence summary projection from this packet alone.

Stop condition: if the next proposed work would require model calls, tools, MCP, hooks, route ownership, public payloads, runtime driver execution, reviewer worker execution, or raw reviewer detail exposure, keep `local_phase_execution` and do not add A2A runtime behavior.

## Next Runtime Execution Hardening Intake

Continuation on 2026-07-11 created a new filled intake for the next P4 question:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-runtime-execution-hardening/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-runtime-execution-boundary-policy.ts` |
| `acceptanceScenario` | Repeated `local_phase_execution` failure in composed `docs/plan/harness` loops where the unchanged decision-state fingerprint reaches `stopAfterUnchangedDecisionState=3` instead of converging on one bounded target/scenario. |
| `lifecycleControlBoundary` | Lifecycle owner/root, worker cap, budget, aggregation rule, stop condition, rollback to `local_phase_execution`, tool boundary, and focused regression plan must be selected before any reviewer execution artifact can open. |
| `runtimePermission` | `not_selected`; this intake opens only a proposal lane. |
| `publicSurfaceImpact` | `none` |

This intake is deliberately separate from `tmp/harness/a2a-loop-composition-hardening/promotion-intake.json`. The earlier intake opened the report-only lifecycle policy/read-model/trace/CLI-summary sequence recorded above. The new intake asks whether a later `agent-runtime` hardening proposal can define the report-to-execution boundary for bounded reviewer execution.

The intake must not be used as permission to start reviewer workers, call models, call tools, use MCP, load hooks, change route behavior, expose public payloads, or widen grants.

Implemented boundary slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-runtime-execution-boundary-policy.ts` | Adds `A2AReviewerRuntimeExecutionBoundaryPolicy`, which reads the report-only lifecycle snapshot and execution-boundary controls, then returns `proposal_ready_report_only` or a blocked decision. It never allows runtime execution. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the new boundary policy. |
| `core-domain/agent-runtime/test/a2a-reviewer-runtime-execution-boundary-policy.test.ts` | Focused tests cover permission-not-selected blocking, proposal-ready report-only state, lifecycle-not-ready blocking, tool-boundary conflicts, and missing execution controls. |

The boundary policy may return `runtimeExecutionPermission = future_proposal_only` only when lifecycle hardening is ready, execution boundary controls are complete, and no grant boundary conflict exists. Even then, `A2AReviewerRuntimeExecutionBoundaryPolicy.isRuntimeExecutionAllowed()` returns `false`; a later reviewer-worker implementation still needs a new filled intake and module-owned slice.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-runtime-execution-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts evaluate-a2a-reviewer-lifecycle-use-case.test.ts
npm --prefix core-domain/agent-runtime run typecheck
```

## Worker Scheduler Hardening Intake

Continuation on 2026-07-11 added one more lifecycle hardening slice for proposal-only worker scheduling metadata:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-scheduler-hardening/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-scheduler-policy.ts` |
| `acceptanceScenario` | Given report-only boundary readiness, assign reviewer role ids to bounded proposal-only slots under worker cap, budget, aggregation, stop condition, rollback, and tool-boundary controls without starting workers. |
| `runtimePermission` | `future_worker_proposal_only` at most; actual worker execution remains `not_selected`. |
| `publicSurfaceImpact` | `none` |

Implemented scheduler slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-scheduler-policy.ts` | Adds `A2AReviewerWorkerSchedulerPolicy`, which consumes a report-only runtime boundary snapshot, reviewer role contracts, and scheduler controls, then returns proposal-only worker slots or a blocked decision. It never starts reviewer execution. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the scheduler policy. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-scheduler-policy.test.ts` | Focused tests cover proposal-only slots, boundary-not-ready blocking, worker permission blocking, worker-cap blocking, incomplete role contract blocking, and tool-boundary conflicts. |

The scheduler may return `workerExecutionPermission = future_worker_proposal_only` only when the boundary decision is `proposal_ready_report_only`, role contracts are complete, worker cap and budget controls are satisfied, public surface remains `none`, and no grant conflict exists. Scheduler slots have `executionState = not_started` and empty `toolGrantKinds`.

This still does not approve runtime reviewer workers, model calls, tool calls, MCP, hooks, route behavior changes, public payloads, raw reviewer detail exposure, or grant widening.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-scheduler-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
```

## Worker Execution Preflight Hardening Intake

Continuation on 2026-07-11 added one more lifecycle hardening slice for report-only worker execution preflight metadata:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-preflight-policy.ts` |
| `acceptanceScenario` | Given completed report-only lifecycle, boundary, and scheduler readiness for repeated `local_phase_execution` failure where unchanged decision-state evidence reaches `stopAfterUnchangedDecisionState=3`, record whether a future reviewer worker execution driver proposal has selected execution root, driver/model/tool/MCP/hook boundaries, rollback owner, stop condition, public-surface decision, and grant boundary controls. |
| `runtimePermission` | `future_driver_proposal_only` at most; actual worker execution remains `not_selected`. |
| `publicSurfaceImpact` | `none` |

Implemented preflight slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-preflight-policy.ts` | Adds `A2AReviewerWorkerExecutionPreflightPolicy`, which consumes a report-only scheduler snapshot and preflight controls, then returns `preflight_ready_report_only` or a blocked decision. It never starts runtime worker execution. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the preflight policy. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-execution-preflight-policy.test.ts` | Focused tests cover preflight-ready report-only state, scheduler-not-ready blocking, driver-not-selected blocking, missing control blocking, public-surface blocking, and grant-boundary conflicts. |

The preflight policy may return `executionPermission = future_driver_proposal_only` only when scheduler readiness is `schedule_ready_report_only`, a future driver proposal is selected, execution root and model/tool/MCP/hook/driver boundaries are complete, public surface remains `none`, and no grant conflict exists. Even then, `A2AReviewerWorkerExecutionPreflightPolicy.isRuntimeWorkerExecutionStarted()` returns `false`.

This still does not approve runtime reviewer workers, model calls, tool calls, MCP, hooks, route behavior changes, public payloads, raw reviewer detail exposure, or grant widening.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-execution-preflight-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-preflight-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
```

## Worker Execution Driver Feature Slice

Continuation on 2026-07-11 opened the bounded runtime worker execution driver slice after the preflight intake validated:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json` |
| `promotionDecision` | `open_module_feature_slice` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts` |
| `acceptanceScenario` | Given repeated `local_phase_execution` failure in composed plan loops and `A2AReviewerWorkerExecutionPreflightPolicy` returning `preflight_ready_report_only`, record bounded local reviewer worker execution states under worker budget, aggregation, rollback, public-payload closure, and grant-boundary controls. |
| `runtimeImpact` | `driver_behavior` |
| `publicSurfaceImpact` | `none` |

Implemented driver slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-execution-driver.ts` | Adds `A2AReviewerWorkerExecutionDriver`, which consumes scheduler and preflight snapshots plus driver controls, then records bounded local reviewer worker execution records or blocked decisions. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the driver. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-execution-driver-policy.test.ts` | Focused tests cover bounded local worker records, preflight blocking, missing driver controls, worker budget blocking, invocation/public-surface policy conflicts, and grant-boundary conflicts. |

The first driver slice deliberately uses an exact no-external-invocation policy: no model calls, no tool calls, no MCP calls, and no hook loading. Worker records are local state records only; they do not expose public payloads, raw reviewer detail, route ownership, or grant widening.

Validation:

```sh
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-execution-preflight-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-bounded-driver-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json
```

Historical gate note: `tmp/harness/a2a-reviewer-worker-execution-driver-slice/promotion-intake.json` is the historical feature-slice intake that was consumed when the P4 gate was open for the bounded local driver. After completion, the live P4 gate returned to `lifecycle_hardening_required`, so direct validation of that historical `open_module_feature_slice` draft is expected to fail with the current gate policy. Do not treat that failure as a reason to reopen the driver slice. The later synthesis continuation supersedes `tmp/harness/a2a-bounded-driver-safe-defer/promotion-intake.json` as the current safe-defer surface.

## Worker Synthesis Hardening Intake

Continuation on 2026-07-11 selected one additional P4 lifecycle-hardening proposal for bounded worker synthesis:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-synthesis-hardening/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-synthesis-policy.ts` |
| `acceptanceScenario` | Given repeated `local_phase_execution` failure in composed `docs/plan/harness` loops and bounded local worker records from `A2AReviewerWorkerExecutionDriver`, classify report-only synthesis readiness, stop unchanged fingerprints, escalate disagreement to one targeted question, and block raw-detail, public-surface, budget, and grant-boundary conflicts. |
| `runtimeImpact` | `lifecycle_hardening` |
| `publicSurfaceImpact` | `none` |

Implemented synthesis slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/runtime-collaboration/a2a-reviewer-worker-synthesis-policy.ts` | Adds `A2AReviewerWorkerSynthesisPolicy`, which consumes bounded local driver snapshots plus synthesis controls and returns report-only synthesis, targeted-question, repeated-fingerprint stop, or blocked decisions. |
| `core-domain/agent-runtime/domain/runtime-collaboration/index.ts` | Exports the synthesis policy. |
| `core-domain/agent-runtime/test/a2a-reviewer-worker-synthesis-policy.test.ts` | Focused tests cover report-only synthesis readiness, disagreement escalation, repeated fingerprint stop, raw-detail/external-invocation blocking, worker-budget mismatch, grant-boundary conflicts, and driver-not-ready blocking. |

The synthesis policy does not call models, call tools, use MCP, load hooks, expose public payloads, expose raw reviewer detail, take route ownership, widen grants, or start distributed A2A execution. It only classifies local driver records and returns report-only stop/targeted-question decisions.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-synthesis-hardening/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- a2a-reviewer-worker-synthesis-policy.test.ts a2a-reviewer-worker-execution-driver-policy.test.ts a2a-reviewer-worker-execution-preflight-policy.test.ts a2a-reviewer-worker-scheduler-policy.test.ts a2a-reviewer-runtime-execution-boundary-policy.test.ts a2a-reviewer-lifecycle-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-bounded-synthesis-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Historical gate note: `tmp/harness/a2a-reviewer-worker-synthesis-hardening/promotion-intake.json` opened this lifecycle-hardening proposal and is now consumed by the implemented synthesis policy. The later trace projection continuation supersedes `tmp/harness/a2a-bounded-synthesis-safe-defer/promotion-intake.json` as the current safe-defer surface; do not reopen the completed driver or synthesis slices from this section.

## Worker Synthesis Trace Projection Intake

Continuation on 2026-07-11 selected one additional P4 lifecycle-hardening proposal for internal synthesis trace preservation:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-synthesis-trace-projection/promotion-intake.json` |
| `promotionDecision` | `open_lifecycle_hardening_proposal` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/trace/runtime-preparation-trace.ts`; `core-domain/agent-runtime/application/runtime-preparation-trace-section.ts`; `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts`; `core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts`; `core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts` |
| `acceptanceScenario` | Given bounded local worker records and a report-only `A2AReviewerWorkerSynthesisPolicy` decision, record an internal `a2a_reviewer_worker_synthesis` runtime-preparation trace item with scenario, decision, synthesis state, worker/disagreement counts, rollback mode, boundary count, and stop count. |
| `runtimeImpact` | `lifecycle_hardening` |
| `publicSurfaceImpact` | `none` |

Implemented synthesis trace slice:

| Artifact | Status |
|---|---|
| `core-domain/agent-runtime/domain/trace/runtime-preparation-trace.ts` | Adds the internal `a2a_reviewer_worker_synthesis` trace kind and status/summary projection for report-only synthesis snapshots. |
| `core-domain/agent-runtime/application/runtime-preparation-trace-section.ts` | Adds `A2AReviewerWorkerSynthesisTraceSection`, which records the optional synthesis snapshot only when present. |
| `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts` | Projects optional `a2aReviewerWorkerSynthesis` preparation material into the internal runtime preparation trace. |
| `core-domain/agent-runtime/application/ports/inbound/prepare-runtime-execution.ts` and `prepare-runtime-execution-use-case.ts` | Preserve optional synthesis snapshots from input to preparation output for trace projection. |
| `core-domain/agent-runtime/test/runtime-preparation-trace.test.ts` | Focused tests cover injected section ordering, trace item status/summary/detail, and optional-section behavior for synthesis snapshots. |

This trace projection does not expose public payloads, add chat-gateway CLI/socket fields, expose raw reviewer detail, call models, call tools, use MCP, load hooks, take route ownership, widen grants, or start distributed A2A execution. It only preserves internal report-only state so composed harness loop decisions can be audited without reopening broad discovery.

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-synthesis-trace-projection/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix core-domain/agent-runtime test -- runtime-preparation-trace.test.ts a2a-reviewer-worker-synthesis-policy.test.ts
npm --prefix core-domain/agent-runtime run typecheck
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-bounded-synthesis-trace-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Current gate note: `tmp/harness/a2a-reviewer-worker-synthesis-trace-projection/promotion-intake.json` opened this internal trace projection proposal and is now consumed by the implemented trace slice. The current P4 closed-state draft is `tmp/harness/a2a-bounded-synthesis-trace-safe-defer/promotion-intake.json`; use it instead of reopening the completed driver, synthesis, or trace slices.

## Worker Synthesis CLI Evidence Summary Intake

Continuation on 2026-07-11 selected one bounded non-owner `chat-gateway` projection for count-only synthesis trace evidence:

| Field | Value |
|---|---|
| `intakeDraft` | `tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json` |
| `promotionDecision` | `open_module_feature_slice` |
| `selectedArchitecturePattern` | `supervisor` |
| `ownerModule` | `chat-gateway` |
| `changedArtifact` | `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` |
| `acceptanceScenario` | Given internal `a2a_reviewer_worker_synthesis` runtime-preparation trace items, emit `capturedEvidence.a2aReviewerWorkerSynthesisTraceSummary` as count-only CLI harness evidence without raw synthesis detail or runtime A2A permission. |
| `runtimeImpact` | `none` |
| `publicSurfaceImpact` | `none` |

Implemented CLI projection slice:

| Artifact | Status |
|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Adds `a2aReviewerWorkerSynthesisTraceSummary` under `capturedEvidence`, scanning captured CLI events for `a2a_reviewer_worker_synthesis` trace items and recording count-only fields. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Focused test covers count-only summary fields and excludes raw targeted questions, raw reviewer findings, raw fingerprint values, and token/time budget labels. |
| [A2A Reviewer Worker Synthesis CLI Evidence Summary Slice](./a2a-reviewer-worker-synthesis-cli-evidence-summary-slice.md) | Records the bounded projection packet, validation, and completion audit. |

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json --plan-dir docs/plan/harness --format json
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Current gate note: `tmp/harness/a2a-reviewer-worker-synthesis-cli-evidence-summary/promotion-intake.json` opened while P4 was temporarily `projection_ready` and is now consumed by the implemented count-only CLI summary. The current P4 closed-state draft is `tmp/harness/a2a-bounded-synthesis-cli-safe-defer/promotion-intake.json`; use it instead of reopening the completed lifecycle, boundary, scheduler, preflight, driver, synthesis, trace, or CLI-summary slices.

The latest selected stronger target is not broad A2A execution. [A2A Rollback Stronger Target Slice](./a2a-rollback-stronger-target-slice.md) selected exactly one P4 follow-up after [A2A Worker Budget Stronger Target Slice](./a2a-worker-budget-stronger-target-slice.md): rollback stop behavior in the existing lifecycle/boundary/driver/synthesis path. The filled intake and focused lifecycle/boundary/driver/synthesis tests passed, so the current result is `validated_existing_rollback_stop`; open only a future policy artifact if new evidence proves a concrete rollback propagation gap.
