# Artifact Component Behavior Target Evidence Task

## Purpose

Open the P2 patch evidence task for `artifact_component_promotion` without promoting artifact behavior.

P2 is important because artifact material can influence artifact readiness, routing-context mediation, runtime preparation policy, selected-agent permission policy, extension boundary, planning-decision behavior, and driver-facing diagnostics. The first bounded TypeScript handoff is now [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), which preserves artifact refs as planning/capability evidence. Follow-up bounded targets implemented count-only driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions in [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md), structured runtime preparation policy input in [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md), review-required package decisions for `readiness_review_required` inputs in [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md), and the internal gateway artifact-readiness summary in [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md). Broader artifact behavior is still `evidence_gated` unless a scenario selects stronger runtime policy beyond review-required package decisions, permission approval/denial, extension execution, ref-valued diagnostics, routing-context mediation, public payload, lifecycle impact, or a new artifact-readiness scenario beyond the completed summary.

Current continuation selected `tool grant policy` as a P2 patch-evidence target, then consumed it through [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md). The validator-accepted evidence intake is `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json`, and the consumed feature intake is `tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json`, which passed while P2 was `ready_for_intake`.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `artifact_component_promotion` |
| `promotionDecision` | `open_patch_evidence_task` |
| `taskState` | `completed / repeat_stop` |
| `ownerModule` | `harness-plan-workflow` for this evidence task; the selected future behavior owner is `agent-runtime`. |
| `changedArtifact` | Patch evidence scenario and generated promotion intake draft. Current follow-up evidence intake is `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json`; a future feature slice may target `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts` or a selected-agent grant policy value object. |
| `typescriptHandoffTarget` | `agent-runtime` for selected-agent tool grant policy. |
| `moduleExecutionFlowBinding` | Current selected evidence flow: approved artifact material and selected agent refs survive into `agent-runtime`; selected `agent.skillRefs` become runtime `skillLoads`, and runtime `skillLoads` become `skill` grant sources. A later behavior slice must bind this to approval, denial, or approval-required behavior without treating candidate refs as permission. |
| `acceptanceScenario` | `tool grant policy` evidence scenario: selected `skill_packages` material contains loop-operation-style package evidence and a selected agent names `skillRefs`; the next decision must prove whether only those selected skill refs may prepare `skill` grants, whether unselected or candidate-only refs are denied or ignored, and whether no permission is widened from material presence. |
| `runtimeImpact` | `none` for this evidence task; future selected feature impact is expected to be `runtime_preparation` only after P2 moves to `ready_for_intake`. |
| `publicSurfaceImpact` | `none` |
| `patchEvidencePlan` | Consumed by [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md). Future work must select a different target or new scenario before reopening P2 product code. |
| `typescriptTestScope` | Future focused scope only after `ready_for_intake`: `core-domain/agent-runtime/test/execution-configuration.test.ts` or a new selected-agent grant policy test proving selected skill approval, unselected skill denial or ignore behavior, approval-required preservation, and no-permission-widening. |
| `validationCommands` | CLI evidence capture command, P2 intake runner command, promotion intake validator, `validate-runners`, packet checker, and link checks. |
| `nextPacket` | Completed feature slice record: [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md). |

## Material Selection

Select exactly one material for a run.

| Material Selector | Use When | Future Owner Bias |
|---|---|---|
| `artifact_policies` | Policy keys are present and may need to affect runtime preparation or driver-facing diagnostics. | `agent-runtime` |
| `skill_packages` | Skill package refs are present and may need one new behavior beyond implemented continuity, planning evidence, advisory readiness conditions, structured policy input, review-required package decisions, count-only diagnostics, or internal readiness summary. | `agent-runtime` or `chat-gateway`, depending on the selected target |
| `assistant_hooks` | Assistant hook refs are present and a timing/policy boundary is needed before loading hooks. | `agent-runtime` |
| `mcp_capability_snapshots` | MCP capability snapshots are present and current routing descriptors may be insufficient for tool policy. | `agent-runtime` for tool policy; `chat-gateway` only for routing-context projection gaps. |

Do not use `entries` or `mcpServers` as the first P2 promotion target unless the evidence shows current approved-bundle routing context is insufficient. Those already influence prompt-run routing context.

## Local Material Inventory

Local source inspection can narrow the material candidate, but it is not behavior-promotion evidence by itself.

| Material Selector | Local Finding On 2026-07-09 | Decision Meaning |
|---|---|---|
| `skill_packages` | Present in `.collab.artifact/agents/personal/design/skills/manifest.json` and `.collab.artifact/agents/personal/front/skills/manifest.json`; observed refs include `frontend-design`, `design-review`, and `incremental-implementation`. | This is the only local material candidate that can justify a P2 targeted question. It still needs CLI runtime manifest evidence and a behavior target before product code. |
| `artifact_policies` | No `policy/context.json`, `policy/tools.json`, or `policy/handoff.json` files are present under `.collab.artifact/agents/personal`. | Defer policy behavior promotion until a policy file appears or the user selects a policy source. |
| `assistant_hooks` | No `assistant-hooks` manifest files are present under `.collab.artifact/agents/personal`. | Defer hook loading behavior until a hook ref and timing/policy boundary exist. |
| `mcp_capability_snapshots` | Local MCP manifests are present but contain empty `mcps` lists and no `capabilitySnapshots`. | Defer tool/capability policy promotion until a named capability snapshot exists. |

Current P2 local conclusion: `skill_packages` is the selected material for completed bounded P2 slices. [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md) preserves artifact refs for dynamic workflow/capability planning, [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md) adds count-only internal driver diagnostics, [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md) handles canonical loop-skill planning evidence, [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md) records advisory runtime preparation readiness conditions, [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md) preserves canonical `loop-operation` package evidence as structured policy input, [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md) turns `readiness_review_required` inputs into review-required package decisions, and [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md) implements the internal gateway readiness summary. [Artifact Behavior Target Decision Classifier Slice](./artifact-behavior-target-decision-classifier-slice.md) still marks broader material-present intake as `decisionClassification = behavior_target_decision_required`. Any additional P2 behavior remains `ask_user_for_decision` unless a new scenario names one owner, changed TypeScript artifact, execution flow, runtime/public impact, conflict rule, and focused validation.

## Execution Input Gate

Before running the P2 intake runner, confirm that the CLI evidence record can contain the material field the runner reads.

For the current `skill_packages` candidate, the required evidence is:

| Required Input | Why It Is Required |
|---|---|
| Scenario prompt | The intake must be tied to one prompt-run/runtime scenario, not to a static artifact inventory. |
| Workspace path | The workspace must load the approved artifact material through the real prompt-run runtime manifest path. |
| Provider and model | The CLI run must create runtime manifest evidence for the same execution surface that would later own behavior. |
| CLI evidence JSON | The file must include `capturedEvidence.runtimeManifestSummary.artifactAssetSummary.skillPackageRefCount > 0` for `--material skill_packages`. |
| Behavior target | The material must be tied to exactly one target: artifact readiness, routing-context mediation, stronger runtime policy beyond review-required package decisions, planning-decision behavior beyond continuity, tool grant policy, hook loading boundary, or driver-facing diagnostics. Advisory runtime preparation readiness conditions, structured `policyInputs`, and review-required package decisions are already implemented and must not be selected again without a stronger scenario. |
| TypeScript consumer probe | Dynamic workflow/capability ref continuity is already implemented. If the proposed target is planning again, inspect what planning-decision behavior must change beyond preserving artifact refs. |
| Conflict rule | The decision must say what wins if artifact material conflicts with team settings, route expectations, or runtime policy. |

If the CLI evidence is missing `runtimeManifestSummary`, or if `skillPackageRefCount` is `0`, the runner should generate `reject_or_defer` and no product code should open. If the count is greater than `0`, the currently accepted product slices are dynamic workflow/capability continuity, count-only diagnostics, canonical planning evidence, advisory runtime preparation readiness conditions, structured policy input, review-required package decisions, and the internal artifact-readiness summary; any broader behavior target should remain `ask_user_for_decision` until owner, conflict rule, scenario, impact, and validation are named.

## Scenario Capture Commands

Use a scenario id that names the concrete artifact material being inspected.

```sh
mkdir -p tmp/harness/artifact-component
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "<scenario prompt>" \
  --workspace "<workspace path with approved artifact material>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>" \
  --plan "docs/plan/harness/artifact-component-behavior-target-evidence-task.md" \
  --evidence-json tmp/harness/artifact-component/cli-evidence.json \
  --json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js \
  --cli-evidence tmp/harness/artifact-component/cli-evidence.json \
  --material skill_packages \
  --output tmp/harness/artifact-component/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/artifact-component/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

The current local inventory selects `skill_packages`. Replace it with `artifact_policies`, `assistant_hooks`, or `mcp_capability_snapshots` only when a new artifact material is explicitly provided or observed by CLI evidence.

The selected P2 runner command is:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js \
  --cli-evidence tmp/harness/artifact-component/cli-evidence.json \
  --material skill_packages \
  --output tmp/harness/artifact-component/promotion-intake.json
```

Also keep the runner/source and document gates green:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/artifact-component-behavior-target-evidence-task.md
```

When the material-present evidence is already available and the remaining work is the behavior-target decision, start from the candidate template:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --plan-dir docs/plan/harness
```

The template includes `candidateGuidance` and `candidateDecisionChecklist` for the current P2 state. Fill the normal intake fields from those helper sections; remove both helper sections from a finalized intake draft before validation.

To start from a finalized draft shell that omits helper sections, use:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --bare --plan-dir docs/plan/harness
```

## Feature Slice Validator Gate

Even if P2 later moves from `evidence_gated` to a feature-ready state, a finalized `open_module_feature_slice` intake must still pass these P2-specific validator checks:

| Check | Required Meaning |
|---|---|
| One behavior target | Select exactly one target beyond implemented diagnostics/continuity: stronger runtime policy beyond review-required package decisions, tool grant policy, hook loading boundary, driver-facing diagnostics, a new artifact-readiness scenario, or routing-context mediation. Planning-decision behavior, advisory runtime preparation readiness conditions, structured policy input, and review-required package decisions are already implemented for the completed canonical loop-skill scenarios. |
| Conflict rule | Record what wins against team settings, route expectations, or runtime policy. |
| Owner alignment | `agent-runtime` owns planning-decision behavior, runtime preparation behavior, tool grant policy, hook loading boundary, and driver-facing diagnostics. `chat-gateway` owns artifact readiness and routing-context mediation. |
| Planning-decision behavior | If the target is planning-decision behavior, name the changed planning decision beyond preserving artifact refs, such as candidate selection, agent selection, workflow node choice, workflow decision, materialization decision, planning policy, planning rejection, rejected option, ranking, or prioritization. |
| Runtime preparation behavior | If the target is stronger runtime preparation behavior, name the runtime preparation artifact, such as runtime preparation input, `PrepareRuntimeExecution`, runtime manifest, runtime assembly, or policy enforcement input, plus the policy change beyond review-required package decisions. |
| Hook loading boundary | If the target is hook loading boundary, name the assistant hook evidence plus when the hook runs and what policy boundary prevents unsafe execution. |
| Driver-facing diagnostics | If the target is driver-facing diagnostics, name the diagnostic field or sink, the driver-facing/internal boundary, and the public payload guardrail. This keeps diagnostics from silently becoming a public contract change. |
| Artifact readiness | If the target is artifact readiness, name the readiness gap, the consumer flow that will use the readiness result, and the conflict boundary. This keeps readiness from silently becoming runtime policy, grant approval, or hook loading. |
| Routing-context mediation | If the target is routing-context mediation, name the routing context source, the projection consumer, and the route-meaning guardrail. `conversation` remains the source of route meaning; `chat-gateway` may mediate or project it. |
| Tool grant behavior | If the target is tool grant policy, bind to the selected-agent capability/grant path and name approval or denial behavior. |
| Grant guardrail | `runtimeGrantSourceSummary` and `runtime grant source evidence signal` are still evidence only; `toolGrantPolicyDecision = not_selected` keeps grant behavior closed until the policy slice explicitly selects approval or denial. |

## Evidence Decision Rules

| Observation | Decision |
|---|---|
| Selected material is absent from CLI evidence. | Reject or defer behavior promotion for that material. |
| Selected material is present, but no behavior target is named. | Ask a targeted user question for behavior target, owner, conflict rule, and test scope. |
| Selected material is present and current routing context or manifest diagnostics are insufficient. | Open a future module-owned feature slice only after the behavior target names owner, changed TypeScript artifact, flow binding, acceptance scenario, and focused validation. |
| The desired change would grant tools, load hooks, or execute package refs without policy boundaries. | Keep the task in evidence mode and require an `agent-runtime` policy slice. |
| The desired change would expose new public socket payload fields. | Stop and run the public contract gate. |

## Artifact Readiness Completion Record

The previously selected continuation target was `artifact readiness`. It is now completed for the internal `chat-gateway` readiness summary only.

| Field | Value |
|---|---|
| `selectedMaterial` | `skill_packages` |
| `behaviorTarget` | `artifact readiness` |
| `ownerBias` | `chat-gateway` |
| `promotionDecision` | `completed_module_feature_slice_closed` |
| `filledIntake` | `tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json` |
| `completedSlice` | [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md) |
| `productCodeAllowed` | `false` for the completed target; reopen only for a new artifact-readiness scenario beyond the implemented summary. |

This completion record says observed `skill_packages` may influence gateway-side prompt-run artifact readiness only through the implemented internal `artifactReadinessSummary`. It must not promote package refs into runtime policy, tool grants, hook loading, route meaning, lifecycle/A2A behavior, or public payloads.

The completed readiness run proved this outcome:

| Evidence | Result |
|---|---|
| `skill_packages` are present and the gateway runtime material readiness lacked an internal readiness summary for approved package material. | Implemented `PromptRunRuntimeMaterialReadiness.artifactReadinessSummary` and preserved it through `PromptRunRouteCollaborationReadiness`. |
| The desired behavior requires grants, hooks, runtime policy, route meaning, lifecycle/A2A, or public payload changes. | Still stopped; wrong target or wrong owner. |

The filled intake supplied these required fields:

| Field | Required Meaning |
|---|---|
| `readinessGap` | The exact gateway readiness state that is missing or ambiguous today. |
| `consumerFlow` | The prompt-run artifact/runtime readiness, preparation readiness, settlement, projection, CLI evidence, or stop/defer flow that will consume the result. |
| `changedArtifact` | One exact `apps/components/generic-sub-domain/chat-gateway` TypeScript artifact. |
| `conflictRule` | `runtime policy > selected target gate > team/canonical package > personal overlay > plan wording`, or a stricter project-specific rule. |
| `acceptanceScenario` | One prompt-run scenario where the current readiness behavior is insufficient and the expected behavior is a stop, defer, or clearer readiness report. |
| `validationCommands` | Focused gateway tests plus intake validation, packet checker, and link checks. |

Validated artifact-readiness drafts:

| Field | Value |
|---|---|
| `askDraft` | `tmp/harness/artifact-component-artifact-readiness/promotion-intake.json`; validated as `ask_user_for_decision` / `artifact_readiness_gap_decision_required`. |
| `filledIntake` | `tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json`; validated while P2 was `ready_for_intake` and opened the bounded readiness summary slice. |
| `ownerModule` | `chat-gateway` |
| `changedArtifact` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts` plus route collaboration preservation. |
| `validationCommand` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json --plan-dir docs/plan/harness --format json` |
| `validationResult` | Passed while P2 was `ready_for_intake`; current live board is closed after completion. |

This record confirms the target was selected and implemented. It does not authorize reopening product code while P2 remains `evidence_gated`.

Future execution flow for a new artifact-readiness scenario:

```text
capture or reuse prompt-run CLI evidence
-> generate P2 promotion intake for `skill_packages`
-> prove a new readiness gap beyond `artifactReadinessSummary`
-> validate a separate filled intake
-> open product code only if validation accepts `open_module_feature_slice`
```

Stop conditions:

- Stop if no new concrete readiness gap beyond the completed summary can be named.
- Stop if no prompt-run consumer flow will use the readiness result.
- Stop if the change requires selected-agent grant approval or denial.
- Stop if the change requires assistant hook loading.
- Stop if the change changes runtime policy enforcement.
- Stop if the change changes conversation route meaning.
- Stop if the change exposes new public socket payload fields.
- Stop if the proposal needs more than one product owner.

## Local Environment Probe

A local unavailable-team-service probe can verify that the P2 material-selection runner and validator preserve a non-promotion decision, but it is not artifact behavior evidence.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p2_skill_packages_environment_probe` |
| Selected material | `skill_packages` |
| CLI evidence status | `captured_by_chat_gateway_cli` |
| Prompt-run result | `chat_reply_error` with environment-level `fetch failed` evidence. |
| Runtime manifest observation | `runtimeManifestSummary_missing` |
| Intake decision | `reject_or_defer` for `artifact_component_promotion`. |
| TypeScript handoff target | `not_applicable_support_only` |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated draft. |

This result confirms the P2 capture -> intake -> validate path rejects behavior promotion when the selected material is not observed in CLI runtime manifest evidence. It does not contradict the static local inventory; it shows that static package presence is insufficient without prompt-run runtime manifest evidence and a behavior target.

## Local Material-Present Probe

A later local consumer-chain evidence fixture observes `skill_packages` in CLI runtime manifest diagnostics and validates the material-present decision path. This narrows P2 from "material not observed" to "material observed, behavior target still missing"; the additive decision classifier records this as `behavior_target_decision_required`.

| Field | Observed Result |
|---|---|
| `scenarioId` | `artifact-consumer-chain` |
| Selected material | `skill_packages` |
| CLI evidence file | `tmp/harness/artifact-component-consumer-chain/cli-evidence.json` |
| Runtime manifest observation | `capturedEvidence.runtimeManifestSummary.artifactAssetSummary.skillPackageRefCount = 1` |
| Intake draft | `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` |
| Intake decision | `ask_user_for_decision` for `artifact_component_promotion`. |
| Decision classification | `behavior_target_decision_required`; material presence is not behavior approval. |
| TypeScript handoff target | `agent-runtime` as a candidate owner after the behavior target is selected. |
| Intake validation | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-consumer-chain/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |

This opened only the bounded dynamic workflow/capability continuity feature slice because the consumer-chain gap was local, additive, and planning-only. It does not open selected-agent tool grant policy, hook loading boundary, policy enforcement, driver-facing diagnostics, or public payload behavior because the validated draft still asks for those broader target details and carries `decisionClassification = behavior_target_decision_required`.

## TypeScript Consumer-Chain Inspection

The priority run inspected the likely `skill_packages` TypeScript handoff before opening product code.

| Source | Observation | Decision Meaning |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts` | `runtimeExecutionPreparationInput` now preserves `skillRefs`, `mcpRefs`, and `assistantHookRefs` when projecting approved agent candidates for dynamic workflow planning. | The gateway handoff no longer drops artifact refs before planning. |
| `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.ts` | `DynamicWorkflowMaterializationAgentCandidate` and `DynamicWorkflowAgentCapabilityCard` now model optional `skillRefs`, `mcpRefs`, and `assistantHookRefs` with defensive cloning. | The contract-continuity gap is implemented as planning/capability evidence, not behavior approval. |
| `core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts` | Dynamic workflow planning uses `planningCandidates()` and materialization uses `materializationCapabilityCards()`. | A future dynamic workflow/capability slice must prove that planning or materialization needs richer refs, not merely that refs exist. |

Current source-based conclusion: the strongest local P2 targets are implemented for bounded scenarios: dynamic workflow/capability planning continuity, selected-agent grant narrowing, canonical planning evidence, count-only diagnostics, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal gateway artifact-readiness summary. The broader feature gate is still not satisfied because no accepted behavior target says that `skill_packages` should change stronger runtime policy beyond review-required package decisions, permission approval/denial beyond selected-agent grant narrowing, extension execution, routing-context mediation, ref-valued diagnostics, lifecycle/A2A behavior, public payload, or another readiness scenario.

### Runtime Capability Boundary Inspection

Continuation source inspection on 2026-07-10 found an important boundary that future P2 work must preserve.

| Flow | Source Observation | Decision Meaning |
|---|---|---|
| Selected agent runtime assembly | `RuntimeContextAssemblyInputMaterial.assemblyInput()` passes `request.agent` and `agentSource` into `ContextAssemblyPlanBuilder`, whose capability planner can derive `skillLoads` from selected-agent `skillRefs`. `DefaultRuntimeGrantSourceAssembler` then includes `skillLoads` when preparing grant sources. | This is an existing selected-agent runtime capability path. A future tool-grant slice must decide policy, approval, denial, and conflict behavior explicitly instead of assuming `skill_packages` evidence is new permission. |
| Dynamic workflow candidates | `chat-gateway` maps `request.agentCandidates` into `DynamicWorkflowAgentCandidate` values, and dynamic workflow planning consumes those candidates through `planningCandidates()` and `materializationCapabilityCards()`. | The implemented P2 continuity slice is candidate planning/capability evidence only. Candidate refs must not silently become runtime grants. |
| Conflict boundary | `claimedAgent` becomes the selected `agent`; `agentCandidates` remain planning candidates. | Future behavior must state whether it changes selected-agent runtime assembly, candidate planning decisions, or both. Mixing the two is a stop condition. |

Guardrail: if a future P2 proposal says "`skill_packages` should affect grants", it must open an `agent-runtime` policy slice against the selected-agent capability/grant path. If it says "`skill_packages` should affect planning", it must name a planning decision beyond ref continuity. If it cannot distinguish those paths, keep the work in evidence mode.

## Target To TypeScript Handoff Matrix

Use this matrix after `skill_packages` material is observed and before any broader P2 product slice opens. It translates each allowed behavior target into one owner, one candidate TypeScript surface, one execution flow, one evidence gap, and one validation direction.

This matrix does not approve product behavior. It only narrows the next slice after a plan packet or intake draft selects exactly one behavior target.

| Behavior Target | Owner | Candidate TypeScript Artifact | Execution Flow Binding | Evidence Still Needed | Validation Direction |
|---|---|---|---|---|---|
| `keep implemented dynamic workflow/capability continuity` | none for new product code | [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md), `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-manifest/runtime-execution-preparation-request.ts`, `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-materialization.ts` | `chat-gateway` runtime preparation candidate projection -> `agent-runtime` dynamic workflow planning/capability material | No new evidence needed; this is the current implemented continuity result. | Existing continuity tests only; no new product test unless continuity regresses. |
| `planning-decision behavior beyond continuity` | `agent-runtime` | [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md), `core-domain/agent-runtime/application/dynamic-workflow-planning.ts`, `core-domain/agent-runtime/domain/workflow-declaration/dynamic-workflow-plan.ts` | candidate `skillRefs` -> `DynamicWorkflowPlan.skillPackagePlanning` -> planning-only role hints and validation depth | Implemented for canonical `artifacts/loop-architecture/skill/*` refs. New planning behavior beyond `DynamicWorkflowPlan.skillPackagePlanning` still needs a separate scenario. | Existing planning tests for canonical loop-skill evidence; future planning changes need focused tests tied to the changed decision. |
| `runtime preparation behavior` | `agent-runtime` | [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md), [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md), [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md), `core-domain/agent-runtime/domain/runtime-preparation/runtime-preparation.ts`, `core-domain/agent-runtime/domain/runtime-preparation/runtime-package-readiness.ts`, `core-domain/agent-runtime/domain/runtime-preparation/preparation-policies.ts`, `core-domain/agent-runtime/application/use-cases/prepare-runtime-execution-use-case.ts` | runtime preparation input -> runtime package readiness/policy input -> runtime manifest preparation | Implemented for advisory readiness conditions, structured `policyInputs`, and review-required package decisions. A future runtime-preparation target must name permission approval/denial, hard readiness behavior, or another scenario beyond review-required package decisions, plus the conflict rule against runtime policy. | Existing runtime-preparation/readiness tests for advisory conditions, structured policy input, and review-required package decisions; future stronger policy changes need focused tests proving the changed behavior and unchanged behavior without selected material. |
| `tool grant policy` | `agent-runtime` | [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md), `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts`, `core-domain/agent-runtime/domain/execution-configuration/configuration-material.ts`, `core-domain/agent-runtime/application/runtime-preparation-lifecycle.ts` | selected `agent.skillRefs` -> runtime `skillLoads` -> `skill` grant sources -> selected-agent grant narrowing approval, denial, or approval-required decision | Implemented for selected-agent skill grant narrowing. Future stronger grant behavior needs a new grant scenario beyond selected-agent grant narrowing, conflict rule, no-permission-widening proof, and focused validation. | Existing execution-configuration tests for selected-agent grant narrowing; future stronger grant behavior needs focused tests tied to the new grant scenario. |
| `hook loading boundary` | `agent-runtime` | `core-domain/agent-runtime/domain/decision-gate/policy-hook-dispatch.ts`, `core-domain/agent-runtime/application/runtime-policy-hooks.ts`, `core-domain/agent-runtime/domain/runtime-session/runtime-agent-manifest-assets.ts` | assistant hook refs -> policy-controlled hook loading/dispatch timing -> runtime preparation or lifecycle event | Actual assistant hook evidence, when the hook runs, default decision, policy boundary, rollback, and proof that `skill_packages` presence is not hook permission. | Focused policy-hook dispatch/loading tests plus regression that no hook loads without accepted hook evidence. |
| `driver-facing diagnostics` | `agent-runtime` with `chat-gateway` handoff projection | [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md), `core-domain/agent-runtime/application/runtime-driver-session.ts`, `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/runtime-text/runtime-text-execution-context.ts` | `chat-gateway` runtime text handoff -> `AgentRuntimeDriverExecutionInput.dynamicWorkflowCapabilityCards` -> internal driver `model_trace` count summary | Count-only diagnostic implemented. Ref-valued diagnostics, grant/hook/policy diagnostics, public payloads, lifecycle, or A2A still need a new target decision. | Existing driver/gateway handoff tests for count-only diagnostics; public payload tests only after a separate public contract gate. |
| `artifact readiness` | `chat-gateway` | [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md), `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.ts`, `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.ts` | approved artifact bundle -> `PromptRunRuntimeMaterialReadiness.artifactReadinessSummary` -> route collaboration readiness handoff | Implemented for the selected `skill_packages` internal summary. A future readiness change needs a new readiness gap, consumer flow, conflict boundary, acceptance scenario, and validation. | Existing readiness summary and route collaboration tests; future readiness changes need focused tests tied to the new scenario. |
| `routing-context mediation` | `chat-gateway` with `conversation` route-meaning guardrail | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/prompt-route-context.ts`, `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/route/prompt-run-route-expectation-projection.ts`, `core-domain/conversation/domain/execution/agent-workflow-route-contract.ts` as meaning source | conversation route meaning -> gateway routing context/projection -> route execution handoff/readiness | The routing context source, projection consumer, and route-meaning guardrail proving `conversation` remains the source of route meaning. | Focused gateway route context/projection/handoff tests; conversation tests only if route meaning contract changes. |
| `keep manifest diagnostic/report-only` | none for new product code | [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md), [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md), [Artifact Behavior Target Decision Classifier Slice](./artifact-behavior-target-decision-classifier-slice.md) | runtime manifest diagnostic -> CLI evidence summary -> promotion intake decision classification | No new behavior evidence; this is the safe report-only result when no behavior target is selected. | Document/checker/validator tests only; no product tests unless diagnostic generation changes. |

Stop conditions:

- If the selected target cannot name one row from this matrix, keep P2 as `ask_user_for_decision`.
- If the target spans more than one row, split the work into ordered slices and implement only the first accepted owner-owned artifact.
- If the proposal uses `skill_packages` presence as permission for grants, hooks, public payloads, lifecycle, or A2A behavior, reject the promotion and ask for policy or hardening evidence.

## Behavior Target Checklist

A proven P2 target must name exactly one first behavior target:

| Target | Evidence Needed |
|---|---|
| `artifact readiness` | Implemented for the selected internal `skill_packages` summary. Future readiness work must name which approved material cannot be represented by the completed `artifactReadinessSummary` flow. |
| `routing-context mediation` | Which route-selection capability is missing from current entries, MCP server descriptors, or gateway route context projection while `conversation` remains route-meaning owner. |
| `runtime preparation behavior` | Implemented through advisory readiness conditions, structured policy input, and review-required package decisions. Future work must name a stronger runtime policy behavior beyond review-required package decisions. |
| `planning-decision behavior beyond continuity` | Implemented for canonical loop-skill planning evidence in [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md); future work must prove any planning decision change beyond `DynamicWorkflowPlan.skillPackagePlanning`. |
| `tool grant policy` | Which approved capability should affect grants, approvals, denial, or rejection reasons. |
| `hook loading boundary` | Which assistant hook should load, when it runs, and what policy prevents unsafe execution. |
| `driver-facing diagnostics` | Which driver-facing diagnostic is missing while public payloads remain unchanged. |
| `keep implemented dynamic workflow/capability continuity` | No broader behavior target is selected; keep the current implemented continuity slice as the only product result. |
| `keep manifest diagnostic/report-only` | No product behavior should change; keep CLI/manifest diagnostics and intake classification only. |

If none of these can be named, P2 remains evidence-gated and the loop should proceed to P3 rather than create more P2 support tooling.

## Current Tool Grant Policy Evidence Intake

This follow-up records the selected P2 target that opened and completed one bounded product slice.

| Field | Value |
|---|---|
| `filledIntake` | `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` |
| `validatedDecision` | `open_patch_evidence_task` |
| `consumedFeatureIntake` | `tmp/harness/artifact-component-tool-grant-policy-slice/promotion-intake.json`; validated as `open_module_feature_slice` while P2 was `ready_for_intake`. |
| `selectedTarget` | `tool grant policy` |
| `ownerModule` | `agent-runtime` |
| `changedArtifact` | `core-domain/agent-runtime/domain/execution-configuration/grant-preparation.ts`; possible follow-up selected-agent grant policy value object under `core-domain/agent-runtime/domain/execution-configuration/` |
| `consumerChain` | approved artifact material and selected agent refs survive into `agent-runtime`; selected `agent.skillRefs` become runtime `skillLoads`, and runtime `skillLoads` become `skill` grant sources. |
| `gap` | The current code exposes selected-agent grant-boundary visibility, but it does not yet record a selected-agent approval, denial, or approval-required decision for skill grant sources. |
| `conflictRule` | Candidate dynamic workflow refs, material presence, and `runtimeGrantSourceSummary` are evidence only. Team settings, route expectations, and runtime policy may narrow grants; selected skill package refs must not widen permissions by themselves. |
| `nextAllowedMove` | Keep P2 closed for selected-agent grant policy. Reopen only with a different target or new scenario beyond selected-agent grant narrowing. |

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Result: evidence intake passed, 2026-07-11; feature intake passed while P2 was `ready_for_intake`, 2026-07-11.

## P2 Local Behavior Target Triage

Local source inspection on 2026-07-09 checked whether the `skill_packages` material-present fixture can select one behavior target without additional user/project intent.

| Behavior Target | Local Observation | Decision |
|---|---|---|
| Artifact readiness | The later filled intake selected a bounded `chat-gateway` readiness gap for approved `skill_packages` material and implemented the internal `artifactReadinessSummary` handoff. | Implemented for the selected summary. Do not reselect without a new artifact-readiness scenario beyond the completed flow. |
| Routing context projection | Routing context already consumes approved artifact entries and MCP descriptors. Local evidence does not show `skill_packages` should alter route selection or route meaning. | Cannot select locally. Needs a route-selection capability gap; `conversation` must remain owner of route meaning. |
| Runtime preparation policy | Runtime manifest and tool capability provisioning can already preserve rich `skillRefs` when the selected `agent` carries them. The current continuity slice preserves refs on dynamic workflow `agentCandidates`, runtime-preparation slices record selected package evidence as advisory readiness `conditions` and structured `policyInputs`, and the runtime policy enforcement slice returns review-required package decisions for `readiness_review_required` inputs. None of these changes creates permission approval/denial or a hard readiness gate. | Cannot select locally for stronger policy. Needs a runtime preparation policy decision and conflict rule beyond review-required package decisions. |
| Dynamic workflow/capability planning | `dynamicWorkflowAgentCandidates`, `DynamicWorkflowMaterializationAgentCandidate`, and `DynamicWorkflowAgentCapabilityCard` now preserve optional `skillRefs`, `mcpRefs`, and `assistantHookRefs`. | Implemented as planning/capability continuity only. Future planning-decision behavior still needs a scenario and policy boundary. |
| Tool grant policy | Existing selected-agent runtime assembly can derive `skillLoads` from `agent.skillRefs`, and `DefaultRuntimeGrantSourceAssembler` can expose those loads as `skill` grant sources. The implemented continuity slice does not widen this path to dynamic workflow candidates. The follow-up intake at `tmp/harness/artifact-component-tool-grant-policy-evidence/promotion-intake.json` validated the evidence task, and [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md) implements selected-agent grant narrowing. | Implemented for selected-agent grant narrowing only. Future work must select a different grant/policy scenario before changing public contracts, assistant hook execution, lifecycle collaboration, A2A, provider tools, MCP execution, route behavior, or stronger runtime policy enforcement. |
| Hook loading boundary | The current `skill_packages` evidence has `assistantHookTriggerCount = 0` and `assistantHookPathCount = 0`; no hook ref or timing boundary is observed. | Reject for this material-present fixture. Needs assistant hook evidence before hook loading work. |
| Driver-facing diagnostic | Runtime manifest diagnostics and CLI `artifactAssetSummary.skillPackageRefCount` already expose material presence without public payload changes. No missing driver-facing diagnostic is named. | Keep as report-only unless a missing diagnostic is named. |
| Keep manifest diagnostic/report-only | Current TypeScript behavior and material-present intake support this path: `skill_packages` is observed, summarized, and validated as `ask_user_for_decision` without broader behavior promotion. | This remains valid for behavior beyond completed bounded targets. If no broader behavior target is selected, P2 stays evidence-gated and the loop may proceed to P3 patch evidence. |

Current conclusion: local evidence has already chosen and completed several bounded P2 targets: continuity, selected-agent grant narrowing, canonical planning, count-only diagnostics, advisory runtime preparation, structured policy input, review-required package decisions, and internal artifact readiness. The next valid P2 move is still a targeted behavior question, but only for a new scenario beyond those completed targets and only after `decisionClassification = behavior_target_decision_required` is treated as a decision gate rather than product permission. If that question is not answered with one target plus owner, flow, conflict rule, scenario, impact, and validation, do not open broader product behavior; continue to P3 patch evidence only when P2 is intentionally deferred or still missing project intent.

## Current Routing-Context Mediation Evidence Intake

This follow-up records the bounded P2 evidence lane after selected-agent grant narrowing was completed. It did not open `chat-gateway` product code. It opened a patch evidence task, then safe-deferred the lane because no concrete gateway projection gap was proven.

| Field | Value |
|---|---|
| `filledIntake` | `tmp/harness/artifact-component-routing-context-mediation-evidence/promotion-intake.json` |
| `validatedDecision` | `open_patch_evidence_task` |
| `safeDeferIntake` | `tmp/harness/artifact-component-routing-context-mediation-safe-defer/promotion-intake.json` |
| `safeDeferDecision` | `reject_or_defer` |
| `selectedTarget` | `routing-context mediation` |
| `ownerModule` | `chat-gateway` |
| `routingContextSource` | `core-domain/conversation/domain/execution/agent-workflow-route-contract.ts` / `AgentWorkflowRouteContract`; `conversation` remains route-meaning owner. |
| `projectionConsumer` | `PromptRouteContext`, `PromptRunRouteExpectationProjection`, and prompt-run route execution handoff / route collaboration readiness. |
| `routeMeaningGuardrail` | `chat-gateway` may mediate projection data only; it must not recalculate route meaning or move route ownership from `conversation`. |
| `conflictRule` | Route expectations win over artifact package hints; approved `skill_packages` may add gateway handoff evidence only if route meaning, public payloads, grants, hooks, lifecycle, and A2A remain closed. |
| `evidenceResult` | `PromptRunRoutingContextProjection` already projects artifact-bundle-derived `availableAgents` and `availableTools`; structured route readiness returns through `routeInstructionRequest`; route workflow expectation is reprojected from the conversation route contract. |
| `nextAllowedMove` | Keep routing-context mediation closed for this scenario. Reopen only with a new prompt-run scenario that proves a named missing gateway projection consumer field and preserves the route-meaning guardrail. |

Validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-routing-context-mediation-evidence/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Result: evidence intake passed, 2026-07-11.

Safe defer validation:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component-routing-context-mediation-safe-defer/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Result: safe defer intake passed, 2026-07-11.

## Information Needed If Local Evidence Is Insufficient

Ask only these targeted questions after the capture and intake draft are inspected:

| Question | Why It Is Needed |
|---|---|
| Which artifact material should be promoted first? | Prevents broad promotion of all artifact package content. |
| Which behavior target should that material affect? | Selects the changed TypeScript artifact and owner. |
| If the target is dynamic workflow/capability planning again, what decision changes beyond preserving artifact refs? | Distinguishes a new planning-decision slice from the already implemented ref-continuity slice. |
| What conflict rule applies against team settings, route expectations, or runtime policy? | Prevents wrong-owner behavior and hidden overrides. |
| Should the change remain diagnostic, affect runtime preparation, affect driver-facing behavior, or wait for hardening? | Keeps impact aligned with guardrails. |
| Which focused TypeScript test should protect the changed behavior? | Ensures tests are added only for new behavior or a proven regression. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not infer route meaning from artifact package material. |
| `chat-gateway` | Must not apply artifact policy, grant tools, load hooks, or change public payloads from this task. |
| `agent-runtime` | Must not enforce artifact diagnostics or execute package refs until a later owner policy slice satisfies the gate. |
| `resources/artifacts` | Must not be treated as executable runtime commands from evidence presence alone. |

## Current Status

This patch evidence task is open. It records the next allowed P2 action, but it does not prove the artifact behavior target yet.

Product code remains closed until the generated intake and scenario evidence can fill the promotion minimum.

Local material inventory on 2026-07-09 narrows the first P2 material candidate to `skill_packages`. That inventory does not prove a behavior target and does not authorize runtime preparation, tool grant, hook loading, driver, public payload, or product test changes.

Local environment probe on 2026-07-09 selected `skill_packages` and produced a validator-accepted P2 intake draft, but it classified the result as `reject_or_defer` because CLI evidence did not contain `runtimeManifestSummary`.

The local material-present probe at `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` validates `skill_packages` as observed and produced the implemented continuity slice. With the decision classifier applied, material-present drafts should carry `decisionClassification = behavior_target_decision_required`. The next P2 attempt should not repeat material discovery or ref-continuity work; it must choose a broader behavior target and owner, or keep P2 evidence-gated.

Continuation recheck on 2026-07-10 confirmed the same state with one clarified boundary: `skill_packages` remains the only locally observed P2 material, dynamic workflow/capability ref continuity is already implemented for `agentCandidates`, and the existing selected-agent capability path can already turn selected `agent.skillRefs` into runtime `skillLoads` and `skill` grant sources. Follow-up implementation on 2026-07-11 selected count-only driver-facing diagnostics through [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md), canonical loop-skill planning evidence through [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md), and the bounded internal readiness summary through [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md). The completed filled intake at `tmp/harness/artifact-component-artifact-readiness-filled/promotion-intake.json` must not be reopened. Runtime preparation policy, changed tool grant policy, hook loading boundary, ref-valued diagnostics, lifecycle, A2A, public payload, routing-context mediation, and any new artifact-readiness behavior remain closed until a separate target-specific intake names owner, changed artifact, flow, conflict rule, acceptance scenario, and focused validation.
