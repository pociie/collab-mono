# Harness Feature Evidence Discovery Pattern

## Purpose

Use this pattern when a harness feature request is plausible but the implementation evidence is not strong enough to select a module-owned code change.

The current harness situation needs evidence discovery before implementation because several feature candidates cross module boundaries:

- `conversation` owns route meaning and coordination evidence;
- `chat-gateway` owns prompt-run mediation, diagnostic projection, and publication;
- `agent-runtime` owns runtime preparation, phase requirement, capability binding, and policy;
- `resources/harness` and `resources/artifacts` provide report-only vocabulary and package evidence;
- tests should be added only after a changed feature artifact or proven regression exists.

## Selected Architecture Pattern

| Decision | Value |
|---|---|
| Primary pattern | `fan_out_fan_in` |
| Nested pattern | `expert_pool` |
| Validation pattern | `generator_validator` after synthesis |
| Communication mode | `local_phase_execution` |
| A2A decision | rejected for this discovery phase |

Reasoning:

- `fan_out_fan_in` fits because the same feature candidate must be reviewed through independent criteria before implementation.
- `expert_pool` fits as a nested pattern because each evidence role has a different responsibility and source surface.
- `generator_validator` fits after synthesis because the selected feature packet must be checked against the meaningful feature gate before code starts.
- `local_phase_execution` is enough because evidence can be collected in one execution context and recorded as report-only findings. Runtime A2A would add cost and consistency risk without improving the planning result.

## Pattern Selection Tradeoffs

Use this table before changing the selected agent architecture pattern.

| Pattern | Fit For Current Situation | Decision |
|---|---|---|
| `fan_out_fan_in` | Good fit when one feature candidate needs independent module, scenario, runtime, resource, patch, and validation review before synthesis. | selected |
| `expert_pool` | Good nested fit because each reviewer owns a bounded evidence perspective and should not rewrite another module's contract. | selected as nested pattern |
| `generator_validator` | Good fit after synthesis because the generated feature packet must be validated against the meaningful feature gate and packet checker. | selected after synthesis |
| `chain_of_thought_single_agent` | Weak fit because one linear pass tends to blur owner boundaries and can mistake documentation progress for feature progress. | rejected |
| `supervisor_worker` | Too heavy for local evidence discovery unless there are long-running independent evidence tasks with explicit stop criteria. | deferred |
| `runtime_a2a` | Wrong fit for discovery because it would introduce lifecycle, budget, aggregation, and failure semantics before the feature evidence exists. | rejected until lifecycle hardening |

Switch away from `fan_out_fan_in` only when the current evidence review has a named reason:

- repeated local synthesis misses owner conflicts;
- evidence collection requires long-running external captures;
- multiple runtime agents must execute independently under accepted lifecycle controls;
- the user explicitly selects a hardening effort that includes budget, stop condition, aggregation, rollback, and failure behavior.

## AI-Operated Phase Architecture Policy

Do not freeze phase architecture in front matter. Front matter may identify the loop or route to an artifact package, but the architecture choice must be made from the current plan text, prompt/chat intent, evidence, and active gate status.

Each phase packet should include a short architecture decision section that records what the AI inferred and how that inference is allowed to operate. The decision is operational evidence, not runtime permission.

| Decision Field | Required Meaning |
|---|---|
| `phaseIntent` | The current phase goal inferred from the plan packet or prompt, such as evidence discovery, feature planning, implementation, validation, or hardening. |
| `candidatePatterns` | Patterns considered for this phase, including `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, or `hierarchical_delegation`. |
| `selectedPattern` | The selected top-level pattern. `expert_pool` may be recorded only as a nested role pattern under a top-level pattern. |
| `selectionRationale` | Why this pattern fits the current evidence, owner boundary, workflow shape, and risk. |
| `subagentUse` | Whether subagents are allowed, limited, conditional, or rejected for this phase. |
| `parallelismLimit` | Maximum reviewer/worker count, or `1` for local/sequential work. |
| `qualitySpeedTokenTradeoff` | Why the selected structure is worth its quality, latency, and token cost. |
| `aggregationRule` | How subagent/reviewer outputs become one decision. |
| `synthesisOwner` | The owner that accepts, rejects, or narrows the synthesized result. |
| `runtimeBehaviorBoundary` | Whether the result is evidence/planning only, runtime preparation, driver behavior, public contract gated, or lifecycle hardening. |
| `missingDecision` | The specific user/project decision that still blocks implementation, if any. |
| `nextPacket` | The next feature slice, patch evidence task, hardening proposal, support packet, or targeted question. |

Default phase operating matrix:

| Phase | Default Pattern | Subagent Use | Purpose | Stop Condition |
|---|---|---|---|---|
| Evidence discovery | `fan_out_fan_in` with nested `expert_pool` | allowed | Review module owner, runtime policy, artifact resources, patch evidence, and test scope independently. | Stop if reviewers cannot agree on one owner or changed artifact. |
| Feature planning | `pipeline` or `generator_validator` | limited | Turn accepted evidence into a slice packet and validation checklist. | Stop if the packet cannot name owner, flow, impact, and validation. |
| Implementation | module lane parallelism | conditional | Work in parallel only when `conversation`, `chat-gateway`, and `agent-runtime` edit different contracts. | Stop if lanes touch the same contract, public payload, lifecycle, A2A, tool grant, or hook loading gate. |
| Validation | `generator_validator` | allowed | Validate implementation independently from the builder role. | Stop if validation is not tied to changed behavior or proven regression. |
| Hardening/A2A | `supervisor` or `hierarchical_delegation` | only after hardening approval | Coordinate lifecycle, budget, rollback, aggregation, and tool-boundary work after controls are accepted. | Stop if lifecycle owner/root, budget, aggregation, rollback, or tool boundary is missing. |

Subagent role assignment should be recorded as evidence, not as runtime execution:

| Role | Responsibility | Input | Output |
|---|---|---|---|
| `module_owner_reviewer` | Decide which module owns the changed artifact and which modules must not implement it. | Plan packet, source anchors, imports, module read models. | Owner decision and non-owner rules. |
| `runtime_policy_reviewer` | Decide runtime/public impact and policy/tool/hook/lifecycle risk. | Runtime docs, policy code, trace evidence, current gate status. | Runtime boundary, policy risk, stop conditions. |
| `artifact_resource_reviewer` | Check artifact, agent, skill, hook, and personal overlay evidence. | `resources/artifacts/agents`, `resources/artifacts/loop-architecture`, `.collab.artifact`, package refs. | Artifact refs and advisory/runtime boundary. |
| `business_flow_reviewer` | Find the concrete user or prompt-run scenario that justifies the work. | Chat intent, scenarios, CLI/socket evidence, current state. | Acceptance scenario and before/after behavior. |
| `patch_evidence_reviewer` | Decide whether evidence proves drift or only a plausible gap. | Patch docs, comparison reports, runner outputs. | Patch classification and regression handoff. |
| `test_scope_reviewer` | Decide whether tests are justified. | Changed artifact, acceptance scenario, validation commands. | Focused test scope or no-product-test reason. |
| `synthesis_reviewer` | Merge reviewer outputs into one decision. | All reviewer outputs and unresolved conflicts. | Selected target, rejected options, missing decision, and next packet. |

Parallel execution rules:

- Parallel review is allowed only when reviewers inspect different evidence surfaces.
- Parallel implementation is allowed only when module lanes edit different TypeScript contracts.
- Public payload, lifecycle, A2A, tool grant, and hook loading work must stay serialized behind their gates.
- Each parallel phase must name `parallelismLimit`, `aggregationRule`, `synthesisOwner`, and a stop condition before work starts.
- Subagent output is evidence. It cannot directly change a non-owned module or approve runtime behavior.
- Conflict resolution must follow owner and policy boundaries; do not average reviewer outputs or use majority vote.

Prompt/chat decision capture:

| Field | Meaning |
|---|---|
| `promptIntent` | The user request or chat instruction that changed the phase direction. |
| `inferredPhase` | The phase inferred from the request, such as evidence discovery, feature planning, implementation, validation, or hardening. |
| `candidatePatterns` | Architecture patterns considered by the AI. |
| `selectedPattern` | The pattern selected for the current phase. |
| `reasoningSummary` | A concise summary of why this pattern and boundary were selected. |
| `missingDecision` | The exact user/project decision that remains unresolved. |
| `nextPacket` | The feature, patch, hardening, support, or question packet that should follow. |

Synthesis gate:

| Gate Item | Requirement |
|---|---|
| Perspective agreement | At least three reviewer perspectives agree on the same owner and changed artifact before product implementation opens. |
| Owner boundary | One owner module is named, and non-owner modules are constrained. |
| Runtime/public impact | The packet states whether the work is report-only, runtime preparation, driver behavior, public contract gated, or lifecycle hardening. |
| Conflict rule | The packet states what wins when plan evidence, artifact package refs, personal overlay, route expectation, and runtime policy disagree. |
| Validation scope | Validation is tied to changed behavior, changed checker behavior, or proven regression. |
| Unresolved disagreement | Any unresolved reviewer conflict becomes `ask_user_for_decision`, `open_patch_evidence_task`, or `reject_or_defer`. |

Anti-pattern guardrails:

| Anti-Pattern | Guardrail |
|---|---|
| More documents instead of feature progress | Each phase must end with a selected slice, targeted question, evidence task, hardening proposal, or explicit defer. |
| Parallel review becomes runtime A2A | Evidence subagents are not runtime agents. Runtime A2A requires lifecycle hardening. |
| Subagent output changes a non-owned module | Reviewer output is evidence only; owner module decides implementation. |
| Tests replace missing functionality | Add tests only for changed behavior or proven regression. |
| Artifact refs become permission | Artifact/package/skill presence is advisory until an owner module policy accepts behavior. |

## Phase Execution Architecture Selection

When `runtime_phase_requirement_consumption` selects `dynamic workflow plan` as the runtime output target, phase requirement material is promoted only as workflow-planning evidence. It must not directly block execution, mutate runtime manifest fields, widen guardrails, or select tools.

In this mode, phase requirement material helps runtime preparation choose:

- the primary agent architecture pattern for the phase;
- any nested collaboration pattern;
- the workflow generation input and ordered handoff points;
- the quality, speed, and token trade-off;
- the bounded parallelism limit;
- the aggregation or synthesis rule;
- the anti-pattern guardrails that must be enforced before execution.

Use these phase requirement signals as architecture selection evidence:

| Phase Requirement Signal | Preferred Pattern | Workflow Use | Guardrail |
|---|---|---|---|
| Ordered role/output dependencies | `pipeline` | Generate sequential workflow steps with explicit handoff material. | Require handoff gates and do not hide parallel execution inside a sequential dependency. |
| Independent review perspectives | `fan_out_fan_in` | Run bounded reviewers in parallel, then synthesize one decision. | Require an aggregation rule, conflict rule, and synthesis owner. |
| Specialist role requirements | `expert_pool` | Select bounded experts by role or capability. | Require role output contracts and prevent ownership blur across modules. |
| Generated artifact plus validation refs | `generator_validator` | Generate the artifact, validate independently, and revise only within the accepted cap. | Require a validation rubric, max revision count, and independent validator surface. |
| Delegated multi-worker execution with budget/tool controls | `supervisor` | Create a bounded worker plan and central synthesis step. | Require worker cap, token/cost budget, stop condition, and lifecycle hardening if runtime execution is introduced. |
| Layered ownership areas | `hierarchical_delegation` | Split work by lead/area ownership while preserving parent synthesis. | Require lead boundaries, escalation rule, and evidence-preserving summaries. |

Record the trade-off explicitly before opening a TypeScript feature slice:

| Trade-off | Required Decision |
|---|---|
| Quality risk | Add `generator_validator`, `fan_out_fan_in`, or reviewer steps only when the acceptance scenario needs quality review beyond a local pipeline. |
| Speed/latency | Prefer `pipeline` or local execution unless independent work offsets synthesis overhead. |
| Token budget | Record a token budget class, worker cap, and revision cap before selecting parallel or delegated work. |
| Parallelism | Allow parallel work only when outputs are independent and an aggregation rule plus synthesis owner are named. |
| Tool/runtime risk | Keep the result report-only unless a later owner policy slice accepts runtime behavior, tool grants, lifecycle controls, and validation. |

## Phase To Workflow Generation Gate

Before phase requirement material can produce a workflow, the planning step must convert evidence into a bounded architecture decision. This gate exists so a phase does not silently become an unbounded multi-agent execution plan.

Required sequence:

```text
phase requirement material
  -> architecture selection evidence
  -> quality/speed/token trade-off
  -> collaboration topology
  -> workflow generation decision
  -> anti-pattern guardrail check
  -> bounded workflow plan
```

The generated workflow must record these fields before execution or implementation work continues:

| Field | Required Meaning |
|---|---|
| `selectedArchitecturePattern` | The primary pattern selected from phase requirement evidence, such as `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, or `hierarchical_delegation`. |
| `selectionEvidence` | The concrete phase requirement signals that justify the pattern. Examples include ordered dependencies, independent review perspectives, specialist role requirements, validation refs, or lifecycle/budget controls. |
| `collaborationTopology` | Whether work is sequential, bounded parallel, generator/validator, delegated, or hierarchical. |
| `qualitySpeedTokenTradeoff` | Why the selected topology is worth its quality, latency, and token cost. |
| `parallelismLimit` | Maximum parallel workers/reviewers, or `1` for sequential/local execution. |
| `aggregationRule` | How parallel or delegated outputs become one decision. |
| `synthesisOwner` | The owner that resolves conflicts and writes the final workflow decision. |
| `antiPatternGuardrails` | Guardrails that block linear overreach, parallel sprawl, validator collapse, supervisor without lifecycle, and evidence laundering. |
| `runtimeBehaviorBoundary` | Whether the result is report-only planning evidence, runtime preparation, driver-facing behavior, public surface, or lifecycle hardening. |

Pattern-to-workflow mapping:

| Selected Pattern | Workflow Shape | Required Guardrail |
|---|---|---|
| `pipeline` | Sequential steps with explicit handoff material. | Do not parallelize dependent steps. |
| `fan_out_fan_in` | Independent reviewers run in parallel, then one synthesis step decides. | Require bounded worker count, aggregation rule, conflict rule, and synthesis owner. |
| `expert_pool` | Role-specific experts produce bounded evidence for one owner. | Use as a nested role pattern under an allowed top-level intake pattern; require role output contracts and prevent experts from changing non-owned module behavior. |
| `generator_validator` | One step generates, another validates against a rubric or scenario. | Validator must be independent from generator output ownership. |
| `supervisor` | Supervisor assigns bounded workers and synthesizes result. | Require budget, stop condition, rollback/error handling, and lifecycle hardening before runtime execution. |
| `hierarchical_delegation` | Parent plan delegates to area leads and merges accepted summaries. | Require lead boundaries and escalation rules. |

`expert_pool` is a nested evidence role pattern. A promotion intake must still choose one top-level `selectedArchitecturePattern` allowed by the intake schema, then record expert-pool usage in `architectureRationale`, `collaborationTopology`, `evidenceSearchPlan`, or `perspectiveFindings`.

If the phase requirement cannot fill these fields, keep the work as evidence discovery, ask a targeted user question, or open a patch evidence task. Do not create workflow nodes, tests, or product behavior from incomplete architecture evidence.

## Phase Runtime Planning Evidence Contract

Phase requirement material is allowed to influence workflow creation only through an explicit planning contract. The material answers "which collaboration architecture is appropriate for this phase?" before it answers "what should runtime execution do?"

The planning contract must be recorded before the next TypeScript slice opens:

| Contract Field | Required Evidence | Implementation Boundary |
|---|---|---|
| `phaseRequirementMaterial` | Requirement ids, phase ids, role/output dependencies, reviewer perspectives, validation refs, artifact refs, or policy constraints. | Evidence only; this field must not directly mutate manifest, guardrail, tool, driver, or public payload behavior. |
| `architectureSelectionEvidence` | Why the requirement implies `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, or `hierarchical_delegation`. | The selected pattern can be projected into runtime preparation only after a module-owned TypeScript artifact is named. |
| `qualitySpeedTokenTradeoff` | Whether quality review, latency, token budget, or parallel speed is the dominant concern. | Parallelism is allowed only when independent outputs, worker cap, aggregation rule, and synthesis owner are named. |
| `workflowGenerationDecision` | The bounded workflow shape, handoff points, aggregation rule, conflict rule, and anti-pattern guardrails. | The workflow remains planning evidence unless a later feature slice explicitly accepts runtime behavior impact. |
| `runtimePreparationOutputTarget` | The exact runtime preparation output that may receive the planning result, such as dynamic workflow plan, report-only diagnostic summary, or compatibility input. | If this target is unknown, choose `ask_user_for_decision` or `open_patch_evidence_task` instead of adding code. |

Use this interpretation when the current P1 blocker appears:

```text
runtime_phase_requirement_consumption asks:
Which runtime preparation output should phase requirement material affect?
```

The current safe answer is `dynamic workflow plan` only when the intake records the architecture pattern, workflow generation decision, quality/speed/token trade-off, bounded parallelism, aggregation rule, and guardrails. Manifest assembly, guardrail decisions, driver behavior, tool grants, lifecycle hardening, or public surface behavior need separate evidence and owner approval.

## P1 Strong Runtime Output Target Discovery

When P1 asks whether phase requirement material should affect a stronger runtime output than `DynamicWorkflowPlan.architecture`, review the target through multiple perspectives before opening code.

The current implemented state remains:

```text
phase requirement material
  -> workflow planning evidence
  -> DynamicWorkflowPlan.architecture
  -> planning_output_only
```

The targets below are not interchangeable. Each target changes a different runtime responsibility and needs a different evidence packet.

| Target | Meaning | Owner | Minimum Promotion Evidence | First Safe Work |
|---|---|---|---|---|
| `confidence decision` | Phase requirements influence confidence, fallback, review, approval, or dynamic workflow decision posture. | `agent-runtime` | A concrete scenario where existing confidence dimensions miss a phase-specific risk or review need, plus changed confidence artifact, compatibility path, and focused validation. | Normal `agent-runtime` feature slice if it only changes confidence/readiness decision; driver diagnostic first if behavior impact is unclear. |
| `guardrail decision` | Phase requirements influence allow/block/warn guardrail decisions during runtime preparation or execution. | `agent-runtime` | A proven safety or boundary gap that planning evidence cannot protect, named guardrail artifact, fail-open/fail-closed rule, policy priority, rollback path, and regression evidence. | Hard-gated `agent-runtime` policy slice only after patch evidence; do not open from trace presence alone. |
| `lifecycle behavior` | Phase requirements influence start, stop, resume, cancellation, retry, rollback, or persistence behavior. | `agent-runtime` | Repeated scenario evidence that planning-only output cannot manage lifecycle safely, plus lifecycle root, owner, state transitions, rollback, observation plan, and compatibility strategy. | Lifecycle hardening proposal before product runtime behavior. |
| `A2A behavior` | Phase requirements open or coordinate runtime multi-agent communication/execution. | `agent-runtime` | Repeated local-execution failure or insufficiency, accepted lifecycle controls, role contracts, budget, worker cap, aggregation, stop condition, rollback, tool-boundary proof, and regression handoff. | A2A lifecycle hardening proposal; normal feature slices are not enough. |

Use this perspective matrix before deciding any of the four targets:

| Perspective | Required Question | Evidence To Record |
|---|---|---|
| Business flow | What user or prompt-run scenario fails without this stronger target? | Before/after behavior, failure mode, impact, and why planning-only output is insufficient. |
| Module ownership | Which TypeScript artifact changes and which modules must not own it? | `agent-runtime` owner, non-owner rules for `conversation` and `chat-gateway`, and source anchors. |
| Runtime policy | Is the target advisory, runtime preparation, driver-facing, hard gate, lifecycle, or A2A execution? | Runtime impact, policy priority, rejection reasons, and compatibility path. |
| Artifact/package | Which phase requirement, skill, hook, policy, or agent package material is evidence? | Evidence refs and proof that package or plan material is not being treated as direct execution permission. |
| Patch/scenario | Is the gap proven or only plausible? | Repeated scenario, fixture, CLI/runtime evidence, or explicit `ask_user_for_decision`. |
| Security and permissions | Could this widen tools, hooks, sandbox, MCP, provider, or personal overlay permissions? | Tool-boundary proof, no-permission-widening rule, and rollback plan. |
| Observability | How will the new decision be inspected without changing public payloads accidentally? | Driver/internal diagnostic boundary, trace summary, and public contract gate decision. |
| Validation | What new behavior justifies tests? | Focused tests for the changed TypeScript artifact or no-product-test decision for proposal-only work. |

Target-specific anti-patterns:

| Target | Anti-Pattern | Guardrail |
|---|---|---|
| `confidence decision` | Treating phase complexity as low confidence without a failing scenario. | Require a named confidence dimension or decision artifact and before/after decision example. |
| `guardrail decision` | Turning report-only findings into hard blocks. | Require safety gap evidence, policy priority, rollback, and regression before blocking behavior. |
| `lifecycle behavior` | Adding start/stop/resume state without a lifecycle root. | Require lifecycle owner/root and transition contract before code. |
| `A2A behavior` | Using parallel review evidence as runtime A2A permission. | Require accepted lifecycle hardening, role contracts, budget, aggregation, rollback, and tool-boundary proof. |

If these fields are incomplete, the correct result is `ask_user_for_decision`, `open_patch_evidence_task`, or `reject_or_defer`. Do not compensate with another generic runner, broad audit, or unchanged-boundary test.

The discovery packet for the four strong targets must also produce one of these implementation handoff shapes:

| Target | Required Handoff Shape | Runtime Output That May Be Named | Required Negative Proof |
|---|---|---|---|
| `confidence decision` | `agent-runtime` confidence/readiness feature packet with one changed decision artifact and one before/after scenario. | Confidence material, gate confidence signal, readiness posture, fallback/review/approval decision, or internal diagnostic. | The change does not create a hard block, tool grant, hook load, lifecycle state, A2A execution, or public payload change. |
| `guardrail decision` | `agent-runtime` policy evidence packet with policy priority, allow/warn/block/modify/approval choice, fail-open/fail-closed rule, rollback, and regression. | Guardrail material, policy hook decision, runtime preparation issue, blocking/warning posture, or internal guardrail trace. | The change does not weaken existing guardrails, widen permissions, or allow plan/package/personal overlay material to override runtime policy. |
| `lifecycle behavior` | Lifecycle hardening proposal with owner/root, transitions, persistence boundary, rollback, observation, and compatibility. | Start/stop/resume/cancel/retry/rollback lifecycle output only after the hardening proposal is accepted. | Existing local execution and gateway prompt-run projection remain fallback/read-side behavior until a runtime lifecycle owner is accepted. |
| `A2A behavior` | A2A lifecycle hardening proposal with role contracts, worker cap, budget, aggregation, stop condition, rollback, and tool-boundary proof. | Runtime multi-agent execution or collaboration policy execution only after lifecycle hardening acceptance. | Planning parallelism, `fan_out_fan_in`, `expert_pool`, or companion evidence is not treated as runtime A2A permission. |

Use the handoff shape to decide whether the next output is product TypeScript work, a hardening proposal, or more evidence. If the packet cannot produce the required negative proof, keep the P1 target closed.

### P1 Strong Target Implementation Readiness

Use this readiness view when a future task asks for one of the four stronger targets to be introduced or implemented. The view keeps "what evidence should be collected" separate from "what runtime behavior may change."

| Target | Implementation Intent | First Runtime Question | Required Evidence Perspectives | Next Packet If Ready |
|---|---|---|---|---|
| `confidence decision` | Let phase requirement material affect review, fallback, approval, request-context, or stop posture without becoming a hard guardrail. | Which confidence/readiness decision is currently wrong, missing, or unexplainable when phase evidence is present? | Business failure, confidence dimension, before/after decision, compatibility when phase evidence is absent, driver/internal diagnostic boundary, no tool or lifecycle widening. | Bounded `agent-runtime` confidence/readiness feature slice. |
| `guardrail decision` | Let phase requirement material affect warn/block/modify/approval posture only when a safety or boundary gap is proven. | Should the runtime warn, block, modify, or require approval, and what policy priority decides conflicts? | Repeated safety or ownership scenario, fail-open/fail-closed rule, policy priority, rollback, no permission widening, regression that preserves existing guardrails. | `agent-runtime` policy proposal or patch evidence task before product code. |
| `lifecycle behavior` | Let phase requirement material affect start, stop, resume, cancel, retry, rollback, persistence, or observation timing only through lifecycle hardening. | Which lifecycle root owns the state transition, and why is planning-only output insufficient? | Repeated lifecycle failure, owner/root, transition table, rollback path, persistence boundary, observation plan, compatibility with local execution and gateway projection. | Lifecycle hardening proposal before any runtime lifecycle artifact changes. |
| `A2A behavior` | Let phase requirement material open runtime multi-agent execution only after lifecycle, cost, role, aggregation, and tool-boundary controls are accepted. | Which repeated local-execution failure requires A2A instead of bounded local planning or diagnostics? | Repeated insufficiency, role contracts, worker cap, budget, stop condition, aggregation/synthesis rule, rollback, tool-boundary proof, quality/cost/latency observations. | A2A lifecycle hardening proposal; normal feature slices remain closed. |

Implementation planning must use this sequence:

| Step | Required Result | Stop Condition |
|---|---|---|
| 1. Prove the scenario | One concrete prompt-run, phase, runtime-preparation, or policy scenario fails or is under-specified today. | The evidence only says that phase material exists. |
| 2. Select exactly one target | Choose `confidence decision`, `guardrail decision`, `lifecycle behavior`, or `A2A behavior`; do not combine them in one packet. | The proposal needs both guardrail and lifecycle behavior, or both lifecycle and A2A, without a hardening plan. |
| 3. Name the owner artifact | Name the `agent-runtime` artifact or proposal that would change, and record `conversation`/`chat-gateway` as non-owners except for projection. | The changed artifact is only a plan document, Python helper, or gateway projection while runtime behavior is claimed. |
| 4. Decide runtime impact | Record advisory, readiness, hard policy, lifecycle hardening, or A2A execution impact. | Runtime impact is unknown, public payload impact is unclear, or tool/hook grants could widen. |
| 5. Record conflict and rollback | State what wins when phase evidence conflicts with runtime policy, artifact package material, personal overlay, or existing defaults. | No fail-open/fail-closed, fallback, or rollback rule exists. |
| 6. Bind validation | Add tests only for the accepted changed artifact or use proposal/checker validation for hardening-only work. | The test would only assert that evidence text exists without changed behavior. |

Conflict priority for all four targets:

```text
runtime policy / hard guardrail
  > accepted lifecycle hardening proposal
  > owner module TypeScript contract
  > canonical artifact package
  > plan evidence
  > personal overlay
```

Plan evidence, `resources/artifacts` packages, and `.collab.artifact` overlays can justify a question or proposal, but they cannot override runtime policy, grant tools, load hooks, or start A2A execution by themselves.

### P1 Target-Specific Discovery Plans

Use these plans when the user or evidence asks whether phase requirement material should affect one of the stronger P1 targets. The plans describe discovery and promotion requirements only. They do not approve product runtime behavior by themselves.

#### `confidence decision`

`confidence decision` is the lightest stronger P1 target because it can remain inside `agent-runtime` readiness, fallback, review, or dynamic workflow decision posture without blocking execution directly.

| Discovery Area | Required Finding |
|---|---|
| Existing runtime anchor | Inspect confidence/readiness decision material, dynamic workflow planning decision, runtime preparation confidence projection, and gate progress decision surfaces before naming a new artifact. |
| Scenario evidence | A phase requirement produces a review, fallback, approval, or interruption need that current confidence dimensions miss. |
| Promotion boundary | Allow only a bounded `agent-runtime` feature slice when the change names one confidence dimension, one changed artifact, and one before/after decision. |
| Compatibility | Absence of phase requirement material must preserve current confidence decisions and dynamic workflow defaults. |
| Validation | Add focused confidence/readiness or dynamic workflow decision tests only after the changed artifact is selected. |

Do not use phase complexity alone as low-confidence evidence. The packet must show what decision changes and why `DynamicWorkflowPlan.architecture` cannot express it as planning evidence.

#### `guardrail decision`

`guardrail decision` is a policy target. It can warn, block, or require review, so it must not be opened from trace presence or report-only findings.

| Discovery Area | Required Finding |
|---|---|
| Existing runtime anchor | Inspect decision-gate signals, policy hook dispatch, runtime preparation issues, guardrail trace material, and current fail-open/fail-closed behavior. |
| Scenario evidence | A repeated safety, permission, ownership, public-contract, or tool-boundary gap occurs even when planning diagnostics are present. |
| Promotion boundary | Start with patch evidence or an `agent-runtime` policy proposal. Product code can open only after policy priority, rollback, and regression are named. |
| Compatibility | Existing guardrails must not weaken when phase evidence is absent or malformed. |
| Validation | Focused policy/guardrail tests plus regression proving no unintended block and no policy widening. |

If the packet cannot decide whether the behavior should warn, block, modify, or require approval, keep it as `ask_user_for_decision` or `open_patch_evidence_task`.

#### `lifecycle behavior`

`lifecycle behavior` changes start, stop, resume, cancellation, retry, rollback, persistence, or observation timing. It is hardening work, not a normal feature slice.

| Discovery Area | Required Finding |
|---|---|
| Existing runtime anchor | Inspect runtime preparation state, prompt-run lifecycle/projection/cancellation concepts, dynamic workflow status, and any proposed LoopRun/PhaseRun root. |
| Scenario evidence | Planning-only output repeatedly cannot manage interruption, resume, cancellation, retry, rollback, or persistence safely. |
| Promotion boundary | Open a lifecycle hardening proposal first. Product runtime code opens only after lifecycle owner/root, state transitions, rollback, observation, and compatibility are accepted. |
| Compatibility | Existing local execution and existing prompt-run lifecycle projection must remain the fallback path. |
| Validation | Proposal validation first; focused lifecycle tests only after one concrete lifecycle artifact is accepted. |

Do not add lifecycle state merely to make a document model feel complete. The first accepted artifact must define ownership and transition semantics.

#### `A2A behavior`

`A2A behavior` is the highest-risk stronger P1 target because it introduces multi-agent runtime execution, concurrency, cost, aggregation, and tool-boundary risk.

| Discovery Area | Required Finding |
|---|---|
| Existing runtime anchor | Inspect collaboration policy snapshot, A2A rejected reasons, dynamic workflow companion/delegation concepts, policy hook dispatch, and prompt-run sub-agent lifecycle projection. |
| Scenario evidence | Repeated local phase execution failure or insufficiency proves that bounded A2A materially improves quality or safety. |
| Promotion boundary | Open an A2A lifecycle hardening proposal first. A normal module feature slice is insufficient. |
| Compatibility | `local_phase_execution` remains default and rollback target; gateway projection remains read-only unless a separate public contract gate is accepted. |
| Validation | Hardening proposal, role contract tests, scenario regression, cost/latency/quality observation, aggregation regression, rollback proof, and tool-boundary regression. |

Parallel evidence review, `fan_out_fan_in`, or `expert_pool` planning evidence is not runtime A2A permission. Runtime A2A requires lifecycle controls, role contracts, budget, aggregation, stop condition, rollback, and tool-boundary proof.

## Phase Collaboration Workflow Builder

When phase requirements select an architecture pattern, build the workflow in this order:

| Step | Action | Stop Condition |
|---|---|---|
| 1. Extract signals | Read phase requirement material as role, dependency, artifact, validation, and policy signals. | Stop if the material only says a phase exists but does not name a workflow need. |
| 2. Select pattern | Choose the lightest pattern that satisfies the signals and trade-off. | Stop if two patterns conflict and no synthesis owner can resolve them. |
| 3. Set topology | Decide sequential, bounded parallel, generator/validator, supervisor, or hierarchical shape. | Stop if parallelism lacks independent outputs or a worker cap. |
| 4. Bind output | Name the runtime preparation output that will carry the planning result. | Stop if the output would silently change manifest, tool grants, driver behavior, lifecycle, or public payload. |
| 5. Apply guardrails | Check anti-patterns before implementation or execution. | Stop if evidence is being used as behavior permission. |
| 6. Generate workflow | Produce a bounded workflow plan with handoffs, aggregation, conflict handling, and validation. | Stop if validation is not tied to a changed TypeScript artifact or accepted patch scenario. |

This workflow builder can justify a TypeScript feature slice only when the changed artifact belongs to `conversation`, `chat-gateway`, or `agent-runtime`. Otherwise it remains support evidence.

Apply these anti-pattern guardrails:

| Anti-Pattern | Risk | Guardrail |
|---|---|---|
| Linear overreach | One flow silently decides owner, policy, runtime behavior, and tests. | Require `fan_out_fan_in` evidence when more than one owner or policy surface is affected. |
| Parallel sprawl | Unbounded workers, token use, or duplicated review loops. | Require worker cap, token budget, stop condition, and synthesis owner. |
| Validator collapse | The generator validates its own output and records success. | Use an independent validator role or rubric-backed review step. |
| Supervisor without lifecycle | Runtime delegation is introduced without start/stop/failure semantics. | Keep supervisor use planning-only unless lifecycle hardening is accepted. |
| Evidence laundering | Trace presence is treated as permission to change behavior. | Require changed TypeScript artifact, scenario, runtime impact, and validation before code. |

## Next Slice Execution Checkpoint

Use this checkpoint before continuing from phase architecture evidence into implementation. It keeps the loop from spending another iteration on documents or support tools when the next useful action must be a TypeScript module-owned slice or a targeted decision.

| Checkpoint | Required Answer | Next Action |
|---|---|---|
| Phase requirement role | Is the material being used as architecture-selection evidence, not behavior approval? | Continue only as planning evidence unless a separate runtime behavior slice is selected. |
| Pattern selection | Which top-level pattern is selected: `pipeline`, `fan_out_fan_in`, `generator_validator`, `supervisor`, or `hierarchical_delegation`? | Record `expert_pool` only as nested role evidence under the selected top-level pattern. |
| Trade-off | What quality, speed, token, and parallelism trade-off justifies the selected topology? | Prefer the lightest topology; parallel work requires independent outputs, worker cap, aggregation rule, and synthesis owner. |
| Workflow output | Which runtime preparation output carries the result? | For the current P1 path, use `DynamicWorkflowPlan.architecture`; other outputs need separate evidence and owner approval. |
| Anti-pattern guardrails | Which risks are blocked: linear overreach, parallel sprawl, validator collapse, supervisor without lifecycle, or evidence laundering? | Stop if guardrails cannot be named. |
| TypeScript handoff | Which module-owned TypeScript artifact changes in `conversation`, `chat-gateway`, or `agent-runtime`? | Open the smallest slice against that artifact, or ask a targeted question if the artifact cannot be named. |
| Test scope | What changed behavior does the test protect? | Add focused tests only for the changed artifact or proven regression. |

If this checkpoint cannot be completed, the correct output is `ask_user_for_decision`, `open_patch_evidence_task`, or `reject_or_defer`. Do not create another generic discovery runner, broad audit, or unchanged-boundary test.

## Continuation Packet For Phase Workflow Work

Use this packet when the next task says that a phase should choose an agent architecture pattern and generate a workflow. The packet turns phase requirement material into bounded planning work before any runtime behavior is allowed.

| Field | Required Continuation Meaning |
|---|---|
| `phaseWorkItemId` | The phase or loop work item being continued. |
| `phaseRequirementMaterial` | The concrete phase requirements, role/output dependencies, validation refs, artifact refs, or policy constraints being used as evidence. |
| `selectedArchitecturePattern` | One top-level pattern: `pipeline`, `fan_out_fan_in`, `generator_validator`, `supervisor`, or `hierarchical_delegation`. Record `expert_pool` only as nested role evidence. |
| `selectionEvidence` | The requirement signal that selected the pattern, such as ordered dependency, independent reviewer need, validation need, delegated worker need, or layered ownership. |
| `qualitySpeedTokenTradeoff` | Why this pattern is worth its quality, latency, and token cost. |
| `parallelismLimit` | `1` for sequential work, or a bounded reviewer/worker count for parallel work. |
| `aggregationRule` | How independent outputs become one workflow decision. |
| `synthesisOwner` | The module or plan owner that resolves conflicts and writes the accepted workflow decision. |
| `workflowGenerationDecision` | The workflow shape to generate: sequential handoffs, bounded parallel review, generator/validator, delegated workers, or hierarchy. |
| `runtimePreparationOutputTarget` | The exact output that can carry the result. For the current P1 path this is `DynamicWorkflowPlan.architecture`. |
| `runtimeBehaviorBoundary` | Whether this remains report-only planning evidence or affects runtime preparation, driver behavior, public surface, lifecycle, or tool policy. |
| `antiPatternGuardrails` | The named guardrails blocking linear overreach, parallel sprawl, validator collapse, supervisor without lifecycle, and evidence laundering. |
| `typescriptHandoffTarget` | `agent-runtime`, `chat-gateway`, or `conversation` only when a module-owned TypeScript artifact is named. |
| `changedTypeScriptArtifact` | The type, read model, port, projection, policy, or compatibility input that will change. |
| `testScope` | Focused tests tied to the changed TypeScript artifact, or a no-product-test decision for planning/support-only work. |

Current safe continuation:

| Situation | Continue With | Stop If |
|---|---|---|
| Phase requirement material should help choose how a phase works. | Generate or update planning evidence for `DynamicWorkflowPlan.architecture`: selected pattern, nested collaboration, trade-off, parallelism cap, aggregation rule, synthesis owner, and guardrails. | The proposal would mutate manifest assembly, guardrails, tool grants, driver behavior, public payloads, lifecycle state, or A2A execution without a separate owner-approved slice. |
| Independent phase perspectives are required. | Use `fan_out_fan_in` with nested `expert_pool`, bounded reviewer count, and one synthesis owner. | The reviewers would edit module behavior directly or produce unbounded parallel work. |
| A generated workflow packet needs validation. | Use `generator_validator` after synthesis, with an independent validator rubric and a revision cap. | The generator validates its own output or adds tests without changed functionality. |
| Delegated runtime workers are desired. | Keep `supervisor` planning-only until lifecycle hardening names budget, stop condition, aggregation, rollback, and tool-boundary policy. | Runtime A2A or worker execution is introduced from planning evidence alone. |

The next implementation slice can open only after the continuation packet names a changed TypeScript artifact in `agent-runtime`, `chat-gateway`, or `conversation`. If the changed artifact is still unknown, the next action is a targeted missing-field question, not another support runner.

## Evidence Triangulation Rule

A feature may enter implementation only when at least three perspectives agree on the same changed artifact and no required gate remains unresolved.

Minimum agreement:

| Required Agreement | Evidence |
|---|---|
| Owner agreement | `module_owner_reviewer` names one owner module and non-owner rules. |
| Scenario agreement | `business_flow_reviewer` names one before/after scenario or confirms the work is support-only. |
| Impact agreement | `runtime_policy_reviewer` and `artifact_resource_reviewer` agree whether the material is report-only, runtime preparation, driver behavior, lifecycle hardening, diagnostic-only public surface, or public contract gated. |
| Validation agreement | `test_scope_reviewer` names tests tied to changed functionality, or records why no product test is justified. |
| Patch agreement | `patch_evidence_reviewer` decides whether the evidence is proven drift, missing scenario evidence, or a feature model gap. |

If the perspectives disagree, do not average the answers. Record the conflict in the packet and choose one of:

- `open_patch_evidence_task` when behavior drift is plausible but not proven;
- `ask_user_for_decision` when the missing decision is business, owner, runtime, or promotion intent;
- `reject_or_defer` when public contract, lifecycle, or A2A hardening is required first.

## Evidence Roles

Each role reviews the same feature candidate and produces bounded evidence. Roles are perspectives, not autonomous runtime agents.

| Role | Perspective | Evidence To Find | Output Contract |
|---|---|---|---|
| `module_owner_reviewer` | Module responsibility | Which module owns the changed artifact? Which modules must not implement it? | owner decision, non-owner risks, affected code anchors |
| `business_flow_reviewer` | User/business scenario | What concrete scenario fails, is missing, or cannot be represented today? | acceptance scenario, before/after behavior, user-visible risk |
| `runtime_policy_reviewer` | Runtime and phase policy | Does the feature stay report-only, affect runtime preparation, driver behavior, or lifecycle hardening? | runtime impact, policy risks, hardening gate decision |
| `artifact_resource_reviewer` | Harness/resources/artifacts | Which vocabularies, examples, packages, skills, or hooks are evidence, and which must remain advisory? | evidence refs, support-only boundaries, promotion risks |
| `patch_evidence_reviewer` | Existing drift and scenario evidence | Is there a proven bug or drift, or only a plausible feature gap? | patch classification, scenario evidence, regression handoff |
| `test_scope_reviewer` | Validation design | What changed functionality justifies a new test? Which existing tests are enough? | test justification, commands, no-test decision when appropriate |
| `synthesis_reviewer` | Final feature selection | Which evidence is accepted, rejected, or unresolved? What is the next feature slice? | selected slice packet or required user questions |

## Evidence Search Checklist

Before opening an implementation slice, collect evidence from these surfaces.

| Surface | What To Inspect | Why |
|---|---|---|
| Current feature plan | Queue item, classification, gates, current action | Prevent selecting work outside the accepted harness workflow. |
| Current-state document | Existing accepted packets, remaining risks, required decisions | Avoid reopening already settled support/audit work as feature work. |
| Owner module source | Types, ports, read models, projections, policies, use cases | Identify the concrete artifact that would change. |
| Adjacent module source | Consumers, projections, adapters, publication boundaries | Identify compatibility and wrong-owner risks. |
| Existing tests | Focused unit tests and scenario tests around the candidate artifact | Decide whether new tests are needed or existing tests cover the change. |
| `resources/harness` | Vocabulary, examples, report scripts | Determine whether evidence is report-only or promotable. |
| `resources/artifacts/loop-architecture` | Common loop mechanics, lifecycle, hooks, package checks, common skills | Reuse the framework without hard-coding one work context into common rules. |
| `resources/artifacts/agents` | Canonical agent loop packages, local skills, package-specific governance and guardrails | Resolve loop-internal agent composition before treating plan evidence or personal overlays as behavior material. |
| `.collab.artifact/agents/personal` | Active personal profile, installed agents, local artifact state | Identify personal overlay evidence while preventing it from replacing canonical package membership or runtime policy. |
| Patch/scenario docs | Existing defect evidence, live captures, routing scenarios | Separate patch-owned drift from feature model gaps. |

## Artifact Agent Composition Evidence

When a feature request mentions loop agents, reusable skills, `.collab.artifact`, or `skill_packages`, collect evidence in this order before selecting a TypeScript slice:

```text
work context
  -> resources/artifacts/loop-architecture common framework
  -> resources/artifacts/agents/<agent-context> canonical package
  -> package local skills and guardrails
  -> optional .collab.artifact personal overlay
  -> plan evidence and current gate
  -> module-owned runtime projection target
```

Required findings:

| Finding | Required Evidence |
|---|---|
| `agentArtifactPackageRef` | Existing package path such as `resources/artifacts/agents/refactor/`, or a finding that no package exists yet. |
| `packageSkillRefs` | Local `skill/<skill-id>/SKILL.md` refs and whether they are fixed package skills or discovered skills. |
| `personalOverlayRefs` | `.collab.artifact/agents/personal` manifest/profile entries that select or personalize the package-backed agent. |
| `planBindingRole` | Whether the plan is operating an existing package, proposing a package improvement, or only capturing evidence. |
| `runtimeProjectionTarget` | One target: planning candidate, runtime preparation candidate, driver diagnostic, runtime policy, tool grant policy, or hook loading. |
| `policyBoundary` | Why the selected package or overlay is evidence, not automatic permission to load hooks, grant tools, or alter public payloads. |

Composition anti-patterns:

| Anti-Pattern | Risk | Guardrail |
|---|---|---|
| Plan-owned agent membership | Every plan invents its own agent/skill structure. | Resolve `resources/artifacts/agents/<context>` first; plans may only bind, evidence, or propose package changes. |
| Personal overlay as canonical package | `.collab.artifact` silently overrides reusable package governance. | Treat personal overlay as selection/preference evidence until a module policy accepts it. |
| Skill package equals tool grant | A skill ref is treated as permission to execute tools. | Require a separate `agent-runtime` grant policy decision and focused validation. |
| Hook loading by path presence | A hook file is loaded because a package path exists. | Require hook trigger, owner policy, and lifecycle boundary before loading. |
| Framework leakage into business logic | Common loop architecture rules become hidden app behavior. | Project only accepted fields into module-owned read models, diagnostics, or runtime policy. |

## Synthesis Rules

The synthesis reviewer must produce one of these decisions.

| Decision | Meaning | Next Action |
|---|---|---|
| `open_module_feature_slice` | A module-owned changed artifact and acceptance scenario are clear. | Write/update the slice packet, then implement the smallest contract change. |
| `open_patch_evidence_task` | Behavior drift is plausible but unproven. | Capture scenario evidence before changing feature contracts. |
| `support_only` | Work belongs to docs, examples, scripts, or artifact packages. | Keep outside module runtime behavior and run support validation only. |
| `ask_user_for_decision` | Required business, ownership, runtime, or acceptance information is missing. | Ask the user for the missing information; do not add tests or code. |
| `reject_or_defer` | The request violates guardrails or requires lifecycle/public contract hardening first. | Record rejection/defer reason and required gate. |

## Required Questions When Evidence Is Missing

Ask the user targeted questions instead of filling gaps with fixture tests or speculative documents.

| Missing Area | Question To Ask |
|---|---|
| Capability | What new capability should become possible after this feature? |
| Scenario | Which concrete prompt-run, route, runtime, or artifact scenario should fail today or be impossible today? |
| Owner | Which module should own the changed contract when multiple modules are involved? |
| Changed artifact | Which type, read model, port, projection, policy, compatibility input, script, or artifact should change? |
| TypeScript handoff | If this becomes a feature slice, which TypeScript module surface should consume the change: `conversation`, `chat-gateway`, or `agent-runtime`? |
| Flow binding | Which existing execution flow should consume the TypeScript artifact: prompt opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection? |
| Runtime impact | Should this remain report-only, affect runtime preparation, affect driver behavior, or wait for lifecycle hardening? |
| Artifact promotion | Which resource/artifact material is allowed to influence runtime behavior, and which must stay advisory? |
| Test justification | What newly added behavior should a test protect? |

## Stop Conditions

Stop discovery and ask for user input when:

- no changed artifact can be named;
- no acceptance scenario can be stated;
- owner module remains ambiguous after evidence review;
- a proposed feature slice cannot name a TypeScript handoff target in `conversation`, `chat-gateway`, or `agent-runtime`;
- a proposed feature slice cannot name the execution flow that will consume the TypeScript artifact;
- the only proposed work is another unchanged boundary test;
- the feature would change public payloads without `public_contract_gate`;
- the feature would create lifecycle roots, hard gates, or A2A execution without hardening approval;
- tests are proposed without changed functionality or proven regression evidence.

## Output Template

Use this template for discovery output.

```text
featureCandidateId:
selectedPattern: fan_out_fan_in / expert_pool
communicationMode: local_phase_execution
ownerModule:
changedArtifact:
typescriptHandoffTarget:
moduleExecutionFlowBinding:
behaviorTarget:
runtimePreparationOutputTarget:
agentArtifactPackageRef:
packageSkillRefs:
personalOverlayRefs:
planBindingRole:
runtimeProjectionTarget:
architectureSelectionEvidence:
qualitySpeedTokenTradeoff:
parallelismLimit:
aggregationRule:
conflictRule:
policyBoundary:
antiPatternGuardrails:
workflowGenerationDecision:
acceptedEvidence:
rejectedEvidence:
unresolvedEvidence:
runtimeImpact:
typescriptTestScope:
testPolicy:
implementationOpenCondition:
nextDecision:
questionsForUser:
```
