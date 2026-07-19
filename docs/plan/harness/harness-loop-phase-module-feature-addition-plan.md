# Harness Loop Phase Module Feature Addition Plan

## Purpose

Use this plan to add harness Loop/Phase functionality according to module responsibility instead of implementing the harness as one mixed workflow.

The current harness planning material already defines useful references, vocabularies, examples, and develop-loop documents. The next risk is that new functionality can be added in the wrong owner module:

- `conversation` accidentally choosing runtime agents or tools;
- `chat-gateway` recalculating route meaning or changing public socket payloads;
- `agent-runtime` owning user-facing coordination decisions;
- `harness-phase-contract / harness-engineering` report-only vocabulary becoming hidden runtime behavior;
- `resources/artifacts` package structure being treated as direct execution commands;
- patch work absorbing feature model changes without a feature contract gate.

This plan is intended for iterative work with bounded module lanes. Each lane owns one responsibility packet, reads the reference documents and current code anchors, produces a patch or audit result, and the main agent integrates and validates.

The target is not a single large refactor. The target is a repeatable feature-addition workflow where every new harness capability has:

- an owner module;
- a contract surface;
- a non-owner rule;
- a compatible migration path;
- a validation command;
- a patch regression handoff when execution evidence is required.

## Inputs

| Input | Path / State |
|---|---|
| harness reference index | [README.md](./README.md) |
| current AI response flow | [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md) |
| module extension reference | [Loop Phase Module Extension Reference](./loop-phase-module-extension-reference.md) |
| pre-route workflow reference | [Pre Route Agent Workflow Framework Reference](./pre-route-agent-workflow-framework-reference.md) |
| plan document loop profile reference | [Plan Document Loop Profile Reference](./plan-document-loop-profile-reference.md) |
| A2A communication policy reference | [Phase A2A Communication Policy Reference](./phase-a2a-communication-policy-reference.md) |
| loop registry binding reference | [Loop Registry Binding Reference](./loop-registry-binding-reference.md) |
| feature/patch collaboration workflow | [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) |
| feature development remediation | [Harness Feature Development Remediation](./harness-feature-development-remediation.md) |
| feature evidence discovery pattern | [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md) |
| current evidence discovery result | [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md) |
| current P2 TypeScript continuity result | [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md) |
| current P2 planning-decision result | [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md) |
| current P2 runtime-preparation condition result | [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md) |
| current P2 runtime-preparation policy-input result | [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md) |
| current P2 runtime-policy enforcement evidence task | [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md) |
| current P2 runtime-policy enforcement result | [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md) |
| current P2 artifact-readiness result | [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md) |
| report-only vocabularies | `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/*.json` |
| report-only examples and scripts | `artifacts/loop-architecture/package/harness-phase-contract/examples`, `artifacts/loop-architecture/package/harness-engineering/scripts` |
| reusable artifact packages | `resources/artifacts` |
| reusable agent loop packages | `artifacts/agents` |
| common loop architecture package | `artifacts/loop-architecture` |
| personal artifact overlay | `.collab.artifact/agents/personal` |
| conversation source | `core-domain/conversation` |
| chat gateway source | `apps/components/generic-sub-domain/chat-gateway` |
| agent runtime source | `core-domain/agent-runtime` |

## Module Responsibility Contract

Feature work must start by assigning the capability to exactly one owner and recording explicit non-owner rules.

| Concern | Owner | Allowed Output | Non-owner Rule |
|---|---|---|---|
| Route meaning, topology, route-level coordination meaning | `conversation` | route contract, route workflow expectation, coordination evidence read model | `chat-gateway` must preserve and project route meaning, not recalculate it. |
| User-facing coordination request and settlement meaning | `conversation` | control plane, surfaces, artifact expectations, coordination request evidence | `agent-runtime` must not own user-facing coordination settlement. |
| Prompt-run sequencing and request mediation | `chat-gateway` | application workflow, readiness handoff, route execution handoff | `conversation` and `agent-runtime` must not publish socket events or orchestrate prompt submission. |
| Public socket publication | `chat-gateway` | existing socket event envelopes and internal diagnostic trace payloads | Public event or payload shape changes require `public_contract_gate`. |
| Runtime preparation and execution policy | `agent-runtime` | runtime package, model/provider selection, tool policy, manifest, driver contract | `conversation` must not build runtime packages; `chat-gateway` may only pass prepared runtime material. |
| Phase capability, skill, hook, tool, and artifact binding | `agent-runtime` | report-only snapshot, runtime-owned policy, compatibility input when accepted | Other modules may reference evidence but must not select concrete runtime tools or skills. |
| A2A eligibility and communication policy | `agent-runtime` | policy snapshot, rejected reasons, required controls | A2A execution behavior is forbidden until lifecycle, cost, budget, aggregation, stop-condition, rollback, and tool-boundary policy is accepted. |
| Loop registry binding and framework references | module projections plus `resources/artifacts` | references, package ids, advisory evidence | Registry refs must not become executable commands in module code. |
| Vocabulary, examples, and report scripts | `harness-phase-contract / harness-engineering` | report-only vocabulary and advisory findings | These files must not silently become hard gates. |
| Reusable loop/agent/skill packages | `artifacts/loop-architecture` and `artifacts/agents` | common loop mechanics, agent loop packages, local skills, hooks, governance docs | Package material must be interpreted through module projection or explicit runtime policy. |
| Personal agent artifact overlay | `.collab.artifact/agents/personal` | active profile, installed personal agents, local artifact state, user-scoped preferences | Overlay material may select or personalize package-backed agents, but it must not replace canonical artifact package membership or grant runtime permissions by itself. |
| Feature/patch workflow management | `docs/plan/harness` current-state or develop-loop documents | current-state, classification, regression handoff | Patch evidence may not implement model changes without feature promotion. |

## Feature Addition Source Of Truth

Use the module responsibility packet as the source of truth before writing code.

Each proposed feature slice must include:

| Field | Required Meaning |
|---|---|
| `featureSliceId` | Stable id for the capability. |
| `ownerModule` | One of `conversation`, `chat-gateway`, `agent-runtime`, `harness-phase-contract / harness-engineering`, `resources/artifacts`, or `harness-plan-workflow`. |
| `acceptedBaseline` | Existing contract or reference that the slice extends. |
| `capabilityGap` | What cannot be represented today. |
| `contractChange` | New or changed type, read model, port, projection, policy, or document section. |
| `nonOwnerRules` | What other modules must not do. |
| `compatibilityPath` | How existing callers keep working. |
| `publicSurfaceImpact` | `none`, `diagnostic_only`, or `public_contract_gate_required`. |
| `runtimeBehaviorImpact` | `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`. |
| `patchEvidenceDependency` | Scenario or fixture evidence required before implementation, if any. |
| `validationCommands` | Focused tests, typechecks, builds, document checks, or scenario runs. |
| `regressionHandoff` | Patch scenario that proves the accepted feature in execution. |

Subagents or module lanes should never infer ownership from a broad prompt alone. They must read the packet, the relevant reference document, and the current code anchors before proposing edits.

## Meaningful Feature Gate

Do not start implementation until the slice can name the concrete functionality being added.

| Gate | Required Before Implementation |
|---|---|
| New capability | The slice states what becomes possible after the change. |
| Owner module | One module owns the changed contract surface. |
| Changed artifact | The slice names the type, read model, port, projection, policy, compatibility input, script, or artifact that will change. |
| Acceptance example | The slice gives a concrete scenario that fails, is missing, or cannot be represented today. |
| Test justification | Any new test maps to the changed artifact or to a proven regression. |

If the selected work only proves that an unchanged boundary still delegates to the same port, classify it as audit or patch evidence. Do not count it as feature development.

## Evidence Discovery Before User Questions

When a feature request lacks enough evidence, do not immediately guess and do not immediately ask broad questions.

First run the evidence discovery pattern:

```text
feature candidate
  -> fan_out_fan_in evidence review
  -> expert_pool perspective split
  -> local_phase_execution synthesis
  -> generator_validator check against meaningful feature gate
  -> open feature slice, open patch evidence task, or ask targeted user questions
```

Use [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md) as the source of truth.

The default pattern for the current harness situation is:

| Field | Selected Pattern |
|---|---|
| primary pattern | `fan_out_fan_in` |
| nested pattern | `expert_pool` |
| validation pattern | `generator_validator` |
| communication mode | `local_phase_execution` |
| A2A | rejected for discovery; reconsider only with explicit role-separated evidence and controls |

Required evidence perspectives:

| Perspective | Required Evidence |
|---|---|
| module ownership | owner module, changed artifact, non-owner risks |
| business flow | concrete before/after scenario and acceptance behavior |
| runtime policy | report-only/runtime-preparation/driver/lifecycle impact |
| resource/artifact | vocabulary, examples, package refs, promotion boundaries |
| patch/scenario | proven drift, missing evidence, regression handoff |
| validation | existing tests, justified new tests, no-test decision when no behavior changes |

Implementation may start only when the evidence discovery synthesis satisfies the triangulation rule in [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md):

- at least three perspectives agree on the same changed artifact;
- owner, scenario, runtime/public impact, and validation are named;
- unresolved conflicts are converted to patch evidence, targeted user questions, public contract gate, lifecycle hardening proposal, or rejection.

Ask the user only for unresolved decisions after these perspectives have been reviewed.

## Phase Requirement To Workflow Planning Handoff

When `runtime_phase_requirement_consumption` is the active candidate, phase requirements should first act as architecture-selection evidence for workflow creation, not as direct runtime behavior permission.

Required handoff:

```text
phase requirement material
  -> architecture selection evidence
  -> quality/speed/token trade-off
  -> bounded collaboration topology
  -> workflow generation decision
  -> runtime preparation output target
  -> TypeScript module-owned slice or targeted question
```

The current preferred output target is `dynamic workflow plan` when the evidence can name a selected architecture pattern, bounded parallelism or sequential topology, aggregation rule, synthesis owner, and anti-pattern guardrails. This target may produce planning output that runtime preparation can carry forward, but it must not silently change manifest assembly, guardrail decisions, tool grants, driver behavior, lifecycle state, or public payloads.

Pattern selection rules:

| Phase Evidence | Architecture Pattern | Allowed Next Work |
|---|---|---|
| Ordered dependencies or strict handoff order | `pipeline` | Sequential workflow plan or TypeScript planning read model. |
| Independent review perspectives | `fan_out_fan_in` | Bounded parallel review plan with aggregation and synthesis. |
| Specialist role or capability needs | nested `expert_pool` under an allowed top-level pattern | Role-specific evidence contracts with one owner synthesis. |
| Generated artifact that needs independent validation | `generator_validator` | Generated packet/scenario plus validator pass. |
| Delegated workers with budget/tool controls | `supervisor` | Planning-only worker topology unless lifecycle hardening is accepted. |
| Layered ownership areas | `hierarchical_delegation` | Area-lead summaries with escalation and synthesis. |

If the phase material cannot justify the pattern, output target, acceptance scenario, and validation scope, the next packet is `ask_user_for_decision` or `open_patch_evidence_task`. Do not add TypeScript tests for a phase planning change unless the slice names the changed TypeScript artifact or a proven regression.

`expert_pool` is not a top-level `selectedArchitecturePattern` in the promotion intake schema. Record it as nested role evidence under `fan_out_fan_in`, `generator_validator`, `supervisor`, `pipeline`, or `hierarchical_delegation`.

Next continuation rule:

| Current State | Continue With | Do Not Reopen |
|---|---|---|
| P1 trace visibility, gateway handoff preservation, CLI evidence, intake drafting, output-gap classification, and `dynamic workflow plan` architecture evidence are implemented. | Open a new P1 TypeScript slice only when a different runtime preparation output target is named with scenario, owner, changed `agent-runtime` artifact, impact, conflict rule, and focused validation. | Do not re-prove phase trace presence, re-run generic source audits, or add tests for unchanged phase material. |
| Phase requirement material needs to shape workflow generation. | Treat it as evidence for `DynamicWorkflowPlan.architecture`: selected pattern, nested collaboration pattern, quality/speed/token trade-off, token budget class, parallelism limit, aggregation rule, conflict rule, synthesis owner, workflow generation decision, runtime behavior boundary, and anti-pattern guardrails. | Do not let phase material directly change manifest assembly, guardrail policy, tool grants, driver behavior, lifecycle state, public payloads, or A2A execution. |
| Architecture evidence is incomplete. | Use `ask_user_for_decision` or `open_patch_evidence_task` with the missing field named. | Do not compensate with another support-only runner or broad boundary test. |

## AI-Operated Phase And Subagent Decision Record

Do not encode the active phase architecture or subagent layout as a fixed front matter setting. Front matter may route the plan to a loop, agent package, artifact ref, or profile, but the execution architecture must be inferred from the current plan text, prompt/chat instruction, evidence state, and open gate.

Each next work packet should therefore add a short decision record before implementation starts:

| Field | Required Meaning |
|---|---|
| `inferredPhase` | Evidence discovery, feature planning, implementation, validation, hardening, or A2A/lifecycle work. |
| `selectedArchitecturePattern` | The selected pattern for this phase: `pipeline`, `fan_out_fan_in`, `generator_validator`, `supervisor`, or `hierarchical_delegation`; `expert_pool` is nested role evidence only. |
| `subagentUse` | `allowed`, `limited`, `conditional`, or `rejected`, with the reason tied to owner boundaries and risk. |
| `parallelismLimit` | Maximum independent reviewers/workers, or `1` when the work must stay sequential. |
| `qualitySpeedTokenTradeoff` | Why the selected structure is worth the quality, latency, and token cost. |
| `aggregationRule` | How parallel or delegated outputs are merged into one accepted decision. |
| `synthesisOwner` | The module or plan owner that resolves conflicts and accepts the final decision. |
| `runtimeBehaviorBoundary` | Whether the result is planning evidence, runtime preparation, driver behavior, public contract gated, or lifecycle hardening. |
| `stopCondition` | The missing decision or failed guardrail that stops product code. |

Use this default phase mapping unless the packet records stronger evidence:

| Phase | Suitable Pattern | Subagent Use | Purpose |
|---|---|---|---|
| Evidence discovery | `fan_out_fan_in` plus nested `expert_pool` | allowed | Review module owner, runtime policy, artifact/package evidence, patch evidence, and test scope in parallel. |
| Feature planning | `pipeline` or `generator_validator` | limited | Convert evidence into one slice packet, validation checklist, and stop condition. |
| Implementation | module lane parallelism | conditional | Work in parallel only when `conversation`, `chat-gateway`, and `agent-runtime` edit separate contracts. |
| Validation | `generator_validator` | allowed | Separate builder and validator judgment for changed behavior or proven regression. |
| Hardening/A2A | `supervisor` or `hierarchical_delegation` | only after hardening approval | Coordinate lifecycle, budget, rollback, aggregation, and tool boundary work after gates are accepted. |

Subagent output is evidence, not runtime permission. It can propose an owner, target, scenario, or conflict rule, but it cannot directly approve manifest changes, guardrail decisions, tool grants, hook loading, driver behavior, lifecycle behavior, A2A execution, or public payload changes.

## Classification Before Implementation

Classify the requested work before selecting a code path.

| Classification | Meaning | Action |
|---|---|---|
| `module_feature_slice` | A module contract must evolve and owner is clear. | Open a bounded feature slice in the owner module. |
| `projection_only` | Existing contract exists; another surface needs a read-only projection or diagnostic trace. | Add projection/regression without changing source contract. |
| `patch_owned_drift` | Accepted contract exists but behavior, evidence capture, or tests drifted. | Demote to patch loop and add focused regression. |
| `needs_patch_evidence` | The gap is plausible but unproven. | Add scenario or fixture evidence before feature work. |
| `public_contract_change` | Socket/public payload or external contract shape changes. | Stop and run `public_contract_gate`. |
| `runtime_lifecycle_hardening` | Persisted LoopRun/PhaseRun, hard gates, A2A execution, or lifecycle state is requested. | Stop and write lifecycle hardening proposal. |
| `support_only` | Work belongs to docs, scripts, examples, artifacts, or checkers. | Keep outside module runtime behavior. |
| `out_of_scope` | The request violates guardrails or lacks actionable evidence. | Record rejection and required missing evidence. |

## Support Tool To TypeScript Handoff

Python report/checker/intake tools are allowed only as evidence and decision gates. They must not become the harness engineering implementation surface.

When a support-only tool produces enough evidence to continue, the next executable slice must switch to one of the TypeScript module lanes:

| Handoff Target | Required TypeScript Surface | Execution Flow To Bind |
|---|---|---|
| `conversation` | read model, route workflow expectation projector, coordination evidence contract, or route policy. | Route meaning, coordination settlement, or conversation-owned control-plane evidence. |
| `chat-gateway` | prompt-run workflow context, route handoff projection, readiness collaborator, diagnostic trace projector, or CLI/socket mediation contract. | Prompt opening, route collaboration, route execution handoff, submission trace, interruption/waiting projection, or publication. |
| `agent-runtime` | runtime preparation input, phase requirement read model, capability/artifact binding snapshot, collaboration policy, provider/model/tool policy, or runtime manifest projection. | Runtime preparation, model/provider resolution, artifact readiness, phase requirement aggregation, collaboration policy selection, or driver-facing diagnostics. |

The handoff packet must record:

- the selected TypeScript module;
- the exact changed TypeScript artifact;
- the existing execution flow where the artifact is consumed;
- whether the change is read-model/projection-only or changes runtime preparation/driver behavior;
- focused tests tied to the changed TypeScript behavior.

If the next work cannot name a TypeScript artifact in `chat-gateway`, `conversation`, or `agent-runtime`, keep it in support/patch evidence and do not call it feature implementation.

Current applied handoff:

| Candidate | TypeScript Surface | Flow Binding | Boundary |
|---|---|---|---|
| `artifact_component_promotion` / `skill_packages` | [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md) extends `agent-runtime` dynamic workflow candidates/capability cards and `chat-gateway` runtime preparation candidate projection. | `chat-gateway` prompt-run runtime preparation handoff -> `agent-runtime` dynamic workflow planning/capability material. Selected `agent.skillRefs` separately flow through existing runtime capability load planning into `skillLoads` and `skill` grant sources. | Candidate planning/capability continuity only. Any grant/policy change must open a separate `agent-runtime` selected-agent capability/grant policy slice; no hook loading, policy enforcement, driver behavior, public payload, lifecycle, or A2A execution is opened by continuity evidence. |
| `artifact_component_promotion` / selected-agent grant boundary | [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md) preserves `runtimeGrantSourceSummary` in `chat-gateway` CLI evidence and `artifact-manifest-promotion-intake` drafts. | Existing selected `agent.skillRefs` -> runtime `skillLoads` -> `skill` grant source boundary, carried as report-only evidence. | `toolGrantPolicyDecision = not_selected` is the guardrail. The summary is evidence for a future `agent-runtime` policy slice, not grant approval. |

## Artifact Agent Composition Contract

Harness feature work must treat `artifacts/agents/` as the canonical place where reusable loop-internal agent composition is expressed.
Plans under `resources/plan/refactor/` and `docs/plan/harness/` are allowed to operate, evidence, and gate that composition, but they must not create a separate membership model for agents or skills.

Use this ownership split when a slice needs loop agents, skills, hooks, or personal settings:

| Surface | Responsibility | Runtime Meaning |
|---|---|---|
| `artifacts/loop-architecture/` | Common loop mechanics, lifecycle, hook checkpoints, package checks, common skills. | Framework evidence only until projected by a module. |
| `artifacts/agents/<agent-context>/` | Canonical agent loop package, local skills, guardrails, package-specific governance. | Canonical source for package-backed agent/skill composition. |
| `.collab.artifact/agents/personal/` | User-scoped active profile, selected personal agents, installed/local artifact state. | Personal overlay and preference evidence; never a direct runtime grant. |
| `resources/plan/<context>/` | Active plan, evidence, selected slice, gate status, validation handoff. | Execution packet that binds artifact packages to the current work. |
| `conversation` | Route and coordination expectation. | May project selected `loopRef` or agent-package expectation; must not select concrete runtime tools. |
| `chat-gateway` | Prompt-run mediation and diagnostic projection. | May carry artifact package refs and overlay refs into runtime preparation; must not recalculate route meaning or approve grants. |
| `agent-runtime` | Runtime preparation, policy, capability binding, tool grants, hook loading, driver diagnostics. | Only module allowed to turn accepted artifact composition into runtime policy/tool/hook/diagnostic behavior. |

The next P2 behavior target should prefer this shape when the project wants `skill_packages` to affect real work:

```text
plan front matter or discovered plan context
  -> loop registry binding
  -> artifacts/agents/<agent-context>
  -> local skill package refs
  -> optional .collab.artifact personal overlay
  -> chat-gateway runtime preparation projection
  -> agent-runtime runtime policy or diagnostic decision
```

Required gate before implementation:

| Gate Field | Required Decision |
|---|---|
| `agentArtifactPackageRef` | Which package under `artifacts/agents/` is the canonical composition source? |
| `personalOverlayRef` | Whether `.collab.artifact` contributes an active profile or local installation state. |
| `skillPackageRefs` | Which package-backed skills are selected, and whether they are fixed package skills or discovered skills. |
| `behaviorTarget` | Exactly one selected target for the current slice. For `skill_packages`, use one of stronger `runtime preparation behavior`, `tool grant policy`, `hook loading boundary`, a new `artifact readiness` scenario, `routing-context mediation`, `driver-facing diagnostics`, or report-only/continuity. Existing continuity, selected-agent grant narrowing, canonical planning, advisory runtime preparation readiness conditions, structured policy input, review-required package decisions, count-only diagnostics, and internal readiness summary are already implemented for their current scenarios. |
| `ownerModule` | `agent-runtime` for policy/grant/hook/diagnostic decisions, `chat-gateway` only for handoff or diagnostic projection, `conversation` only for route expectation. |
| `conflictRule` | What wins when plan evidence, canonical artifact package, personal overlay, and runtime policy disagree. |
| `validation` | Focused test or document/package check tied to the changed artifact. |

Guardrails:

- A plan file cannot inline agent membership when a canonical agent package exists.
- `.collab.artifact` can personalize or select an agent, but it cannot override module runtime policy.
- `skill_packages` presence is not grant approval.
- Hook loading and tool grants require separate `agent-runtime` policy slices.
- Driver diagnostics may expose selected refs and rejected reasons, but public socket payload changes still require `public_contract_gate`.

### Loop Architecture Skill Material Consumption

The common skills under `artifacts/loop-architecture/skill/` are canonical loop skill material. Harness, refactor, and other loop packages should reuse these skills instead of duplicating their definitions in plan directories.

Current common skill packages include:

| Skill Package | Intended Loop Use |
|---|---|
| `loop-operation` | Operate a documented loop from current markdown evidence, current-state documents, validation rules, and stop conditions. |
| `loop-plan-generation` | Generate or update repeatable loop planning documents from current project evidence. |
| `loop-skill-improvement` | Improve reusable skills after repeated loop evidence shows a quality or reuse gap. |
| `skill-extraction` | Extract reusable skills from repeated loop work and validate their shape. |

These packages may be represented as `skill_packages` evidence across P2 behavior targets, but each target consumes the material through a different owner boundary:

| P2 Target | How `loop-architecture/skill` May Be Used | Owner Boundary | Still Forbidden Without A Target Gate |
|---|---|---|---|
| `planning-decision behavior beyond continuity` | Use skill package metadata as planning evidence for workflow shape, reviewer roles, phase architecture, validation depth, and handoff order. | `agent-runtime` dynamic workflow planning. | Tool grants, hook loading, runtime policy changes, and public payload changes. |
| `runtime preparation behavior` | Advisory readiness conditions, structured policy inputs, and review-required package decisions are implemented; future work may change only stronger runtime policy behavior after a new scenario is named. | `agent-runtime` runtime preparation/readiness policy. | Treating skill presence as execution permission, hard block, grant approval, or a policy gate without a separate filled intake. |
| `tool grant policy` | Use skill package refs only through the selected-agent capability/grant path where selected `agent.skillRefs` become runtime `skillLoads` and `skill` grant sources. | `agent-runtime` grant/tool policy. | Grant approval from candidate refs, plan front matter, personal overlay, or package presence alone. |
| `hook loading boundary` | Use hook-related skill/package evidence only after actual assistant hook material, load timing, policy boundary, default decision, and rollback are named. | `agent-runtime` policy hook dispatch/loading boundary. | Loading hooks from `skill_packages` observation alone. |
| `artifact readiness` | Use skill package refs to express whether the prompt-run has enough artifact material for a planned workflow without changing runtime grants or hooks. | `chat-gateway` readiness/settlement/projection. | Recalculating route meaning, approving runtime policy, or exposing public payload fields. |

Personal or team skill composition can contribute workflow planning evidence, but it is not runtime authority by itself:

```text
canonical loop skill package
  -> optional team package selection
  -> optional personal overlay/profile selection
  -> plan evidence for the current workflow
  -> chat-gateway projection or agent-runtime policy artifact only after target gate
```

Conflict rule:

| Conflict | Winner |
|---|---|
| Plan text vs canonical `artifacts/loop-architecture/skill` package shape | Canonical package shape wins; update the plan or open a skill-improvement task. |
| Personal overlay vs team/canonical package | Team/canonical package wins for package membership; personal overlay can select or prefer but cannot redefine membership. |
| Skill package evidence vs runtime policy | Runtime policy wins. Skill evidence cannot widen grants, load hooks, weaken guardrails, or bypass lifecycle gates. |
| Gateway readiness vs conversation route meaning | `conversation` route meaning wins; `chat-gateway` may only project or mediate readiness context. |

When a future slice selects one of the target behaviors above, the packet must name:

- `skillPackageSource`: `artifacts/loop-architecture/skill/<skill-id>` or a package-backed agent skill ref.
- `teamSkillSelection`: team package/profile ref when present, otherwise `not_applicable`.
- `personalOverlayRef`: `.collab.artifact/agents/personal/...` only when it contributes local selection or preference evidence.
- `workflowUse`: how the skill affects plan creation or plan-following work.
- `targetBoundary`: one selected P2 target and owner module.
- `permissionBoundary`: why this does not grant tools, load hooks, change runtime policy, or change public payload unless that exact target is selected.

## Conditional Evidence Before Next Slice

Use these targeted conditions before opening more code. They prevent the loop from producing another support artifact when the actual missing item is a module-owned decision.

| Candidate | Missing Decision | Required Evidence Before TypeScript Feature Work |
|---|---|---|
| P1 `runtime_phase_requirement_consumption` | Which runtime preparation output should consume phase requirements? | Name `runtimePreparationOutputTarget`, selected architecture pattern, workflow generation decision, quality/speed/token trade-off, bounded parallelism, aggregation/conflict rule, changed `agent-runtime` artifact, and focused validation. |
| P2 `artifact_component_promotion` | What behavior target should `skill_packages` influence beyond implemented planning/capability continuity? | Name behavior target, owner, consumer-chain proof, conflict rule, runtime/public impact, acceptance scenario, and validation. If the target is `tool grant policy`, record `selectedAgentGrantBoundary` inside the existing intake evidence fields and bind it to selected `agent.skillRefs` -> runtime `skillLoads` / `skill` grant sources. |
| P3 `downstream_websocket_parity` | Is there direct/repeated drift or only source-bound replay evidence? | Preserve `expectedBehaviorDecisionGate`, `SubmitPromptRequest`, public socket payload guardrail, comparison rule, scenario source, and patch validation before product publication changes. |
| P4 `a2a_runtime_behavior` | Is lifecycle hardening accepted? | Name lifecycle owner/root, budget, aggregation, stop condition, rollback, tool-boundary, repeated local-execution failure, and `agent-runtime` hardening proposal before runtime behavior changes. |

When a required evidence item is missing, update the decision packet or ask a targeted user question. Do not compensate by adding broad tests, new Python-only tools, or another generic audit.

## Normal Feature Mode And Hardening Mode

Use two modes so the harness can grow without prematurely hardening report-only material.

| Mode | Trigger | Allowed Work | Forbidden Work |
|---|---|---|---|
| normal feature mode | New capability can be represented as read model, projection, port, or compatibility input. | Type/read-model additions, diagnostic projections, focused tests, feature-to-patch handoff. | Public socket changes, persisted lifecycle roots, hard gates. |
| lifecycle hardening mode | Patch evidence repeatedly proves that report-only material must control execution. | Explicit lifecycle proposal, compatibility plan, owner review, regression scenarios. | Silent graduation from report-only to runtime gate. |

Default to normal feature mode. Enter lifecycle hardening mode only when the plan records owner, cost, risk, compatibility, rollback, and validation.

## Module Lane Packets

The main agent should create or update a packet for each active lane before dispatching work.

### Conversation Lane

| Field | Contract |
|---|---|
| Owns | Route meaning, topology, route workflow expectation, coordination meaning, artifact expectations as user-facing control-plane evidence. |
| Inputs | instruction signals, structured judgement, route request, control-plane needs. |
| Outputs | route contract, route execution expectation, route workflow expectation, coordination evidence. |
| May add | read-model projector, route expectation field, coordination evidence snapshot, focused route tests. |
| Must not add | runtime package construction, concrete tool/skill selection, socket publication. |
| Typical validation | `npm --prefix core-domain/conversation test -- route-execution-expectation-read-model.test.ts coordination-evidence-read-model.test.ts` and package typecheck. |

### Chat Gateway Lane

| Field | Contract |
|---|---|
| Owns | Prompt-run mediation, route projection bridge, readiness handoff, interruption projection, diagnostic trace envelope, client publication. |
| Inputs | conversation route contract, runtime readiness material, request/task refs, socket/CLI request. |
| Outputs | opening snapshot, route collaboration availability, route execution handoff, trace events, reply/error publication. |
| May add | application workflow context, handoff projection, diagnostic trace regression, CLI/socket evidence capture. |
| Must not add | route meaning recalculation, runtime agent/skill selection, public payload shape changes without gate. |
| Typical validation | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-opening-readiness.test.ts prompt-run-route-workflow-expectation.test.ts prompt-run-submission-workflow.test.ts` and package build/typecheck. |

### Agent Runtime Lane

| Field | Contract |
|---|---|
| Owns | Runtime preparation, model/provider resolution, tool policy, manifest, phase requirement, capability binding, collaboration policy, artifact integration. |
| Inputs | runtime settings, approved artifact bundles, route/runtime handoff evidence, model preferences, policy hooks. |
| Outputs | runtime manifest, executable model selection, report-only phase snapshots, collaboration policy, runtime diagnostics. |
| May add | report-only snapshot, compatibility input, provider/model resolution fix, runtime policy regression. |
| Must not add | user-facing coordination settlement, socket events, public route contract changes. |
| Typical validation | `npm --prefix core-domain/agent-runtime test -- phase-requirement-snapshot.test.ts phase-artifact-integration-snapshot.test.ts phase-collaboration-policy-snapshot.test.ts` and package build/typecheck. |

### Resource And Artifact Lane

| Field | Contract |
|---|---|
| Owns | Vocabulary, examples, reusable package structure, local skills, hooks, governance docs, report scripts. |
| Inputs | reference docs, package conventions, validation scripts, artifact fitness evidence. |
| Outputs | report-only evidence, artifact binding candidates, skill/hook improvement candidates. |
| May add | vocabulary field, example fixture, checker script, package documentation. |
| Must not add | module-owned runtime behavior, hidden project-specific runtime rules, hard gates without hardening proposal. |
| Typical validation | JSON parse, script compile, artifact/package checker, document link check. |

## Parallel Dispatch Rules

Feature work may run in parallel when lanes do not edit the same contract surface.

Architecture and subagent decisions are inferred during the phase from the current plan packet, prompt/chat intent, evidence, and gate status. Do not require front matter to preselect the pattern. Use [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md)'s `AI-Operated Phase Architecture Policy` to record the decision in the body of the active phase or slice packet.

Parallel-safe examples:

- `conversation` read-model review while `agent-runtime` report-only snapshot review runs;
- `chat-gateway` diagnostic projection test while `harness-phase-contract / harness-engineering` vocabulary documentation is updated;
- patch evidence capture while feature lane writes compatibility options;
- read-only audits across all three modules.

Serialize these:

- same file or same current-state section edits;
- public socket event or payload changes;
- `AgentWorkflowRouteContract` shape changes;
- `PrepareRuntimeExecution` input/output changes;
- runtime lifecycle hardening;
- A2A execution behavior;
- patch slice selection after feature promotion.

When subagents are used, record:

| Field | Required Decision |
|---|---|
| `phaseIntent` | Evidence discovery, feature planning, implementation, validation, or hardening. |
| `selectedPattern` | `fan_out_fan_in`, `pipeline`, `generator_validator`, `supervisor`, or `hierarchical_delegation`; `expert_pool` only as nested evidence role. |
| `subagentRoles` | Reviewer roles and their evidence surfaces. |
| `parallelismLimit` | Maximum reviewers/workers, or `1` for local/sequential work. |
| `aggregationRule` | How parallel outputs become one accepted decision. |
| `synthesisOwner` | Who resolves conflicts and writes the final packet. |
| `runtimeBehaviorBoundary` | Planning/evidence only unless an owner-approved feature or hardening gate opens behavior. |
| `stopConditions` | The conditions that stop parallel work and force a targeted question, patch task, or defer decision. |

## Priority And Parallel Execution Contract

The harness loop should optimize for the shortest path to a real module-owned decision. Priority controls where to look first; readiness controls what may change.

The main optimization is to reduce planning surface area before increasing parallelism. A parallel agent architecture helps only when each lane answers a bounded field. It makes the loop worse when each lane writes another broad plan, support tool request, or historical recap.

| Priority | Candidate | Fastest Valid Outcome | Do Not Repeat |
|---|---|---|---|
| P2 | `artifact_component_promotion` / `skill_packages` | Select exactly one behavior target with owner/artifact/flow/scenario/impact/conflict/validation, or accept continuity/report-only defer. | Material presence, dynamic workflow/capability continuity, selected-agent grant-boundary visibility, selected-agent grant narrowing, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and the completed internal artifact-readiness summary. |
| P3 | `downstream_websocket_parity` | Capture direct same-run or repeated-stable CLI/socket evidence, or keep source-bound replay as classifier-only evidence. | Source-bound replay as if it were product publication permission. |
| P4 | `a2a_runtime_behavior` | Open lifecycle hardening evidence only with repeated local-execution failure or insufficiency plus controls. | Lifecycle eligibility review without failure/insufficiency evidence. |
| P1 | Strong runtime target beyond planning evidence | Reopen only when a new scenario names a runtime output beyond `DynamicWorkflowPlan.architecture` and a changed `agent-runtime` artifact. | Trace presence, handoff preservation, CLI visibility, planning evidence, or driver diagnostic visibility. |

Use this parallel structure when a phase needs speed:

| Phase | Pattern | Parallel Roles | Serialization Point |
|---|---|---|---|
| Evidence discovery | `fan_out_fan_in` with nested `expert_pool` | Module owner reviewer, runtime policy reviewer, artifact/package reviewer, patch evidence reviewer, validation reviewer. | One synthesis owner selects the active decision or safe defer. |
| Feature planning | `pipeline` or `generator_validator` | Usually sequential; a validator reviewer may inspect the packet while the planner drafts it. | Packet must name owner/artifact/flow/scenario/validation before implementation. |
| Implementation | Module lane parallelism only when files and contracts are independent. | `conversation`, `chat-gateway`, and `agent-runtime` lanes may run separately only if they do not edit the same contract or public boundary. | One TypeScript owner accepts the changed behavior and focused tests. |
| Validation | `generator_validator` | Implementation agent and independent validator may run separate focused checks. | Validation result updates the active packet and live board. |
| Hardening/A2A | `supervisor` or `hierarchical_delegation` only after hardening gate. | Lifecycle, budget, rollback, tool-boundary, and A2A reviewers may inspect controls. | Hardening proposal must be accepted before runtime behavior opens. |

Parallel reviewer output must be compact and decision-shaped:

```text
owner:
changedArtifact:
executionFlow:
acceptanceScenario:
runtimeImpact:
publicSurfaceImpact:
conflictRule:
validation:
stopOrDeferReason:
```

If parallel reviewers cannot fill these fields, the synthesis owner must stop with `asked_targeted_question`, `accepted_safe_defer`, or `rejected_repeated_no_progress`. Do not add a new plan packet, Python support field, or checker just to postpone the same missing decision.

Completed slice packets are immutable records for operational purposes. Their validation matrix, completion audit, and historical `Next Action` can be cited as evidence, but only the live board may make them active again.

## Document Budget And Fast Parallel Runbook

Harness engineering must treat documents as routing and evidence, not as the implementation surface. A run has a small document budget so the agent can spend attention on source anchors, behavior targets, and validation.

Default document budget:

| Budget Slot | Document Type | Purpose |
|---|---|---|
| 1 | [README.md](./README.md) | Entry point and command selection rules. |
| 2 | [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md) | Live priority, active packet, repeat-stop state, and parallel workboard. |
| 3 | One active decision/evidence/hardening packet selected by the live board. | The current gate and missing decision. |
| 4 | One completed slice packet only when cited by the active packet. | Historical proof for a specific field. |

If more than these documents seem necessary, the synthesis owner must name the missing field before opening them. Valid missing fields are owner, changed artifact, consumer flow, acceptance scenario, runtime/public impact, conflict rule, validation, rollback, or stop/defer reason.

Fast parallel runbook:

| Step | Action | Output |
|---|---|---|
| 1 | Compute the active priority from the live board. | P2, P3, P4, or a reopened P1 strong target. |
| 2 | Decide whether the current fingerprint changed. | `newEvidenceDelta`, `changedArtifactDelta`, `decisionDelta`, or no-progress. |
| 3 | If evidence is needed, dispatch read-only reviewers by independent surface. | Compact reviewer outputs, not new active plan documents. |
| 4 | Synthesize to exactly one result. | `opened_module_feature_slice`, `opened_patch_evidence_task`, `accepted_safe_defer`, `asked_targeted_question`, `validated_existing_draft`, or `rejected_repeated_no_progress`. |
| 5 | Implement only if one owner module and changed TypeScript artifact are named. | Focused code change and focused validation. |

Recommended reviewer lanes:

| Lane | Use For | Must Return |
|---|---|---|
| `agent_runtime_policy_lane` | P1 runtime outputs, P2 policy/grant/hook/driver target, P4 lifecycle/A2A. | Runtime owner artifact, behavior boundary, rollback/defer reason, focused validation. |
| `chat_gateway_flow_lane` | P2 readiness/routing mediation, P3 CLI/socket evidence, prompt-run handoff. | Gateway flow, public payload boundary, scenario, validation. |
| `conversation_boundary_lane` | Route meaning, coordination evidence, non-owner checks. | Whether conversation owns the meaning or only supplies evidence. |
| `artifact_resource_lane` | `artifacts/agents`, loop architecture, `.collab.artifact` overlay. | Canonical package ref, personal overlay boundary, permission guardrail. |
| `validation_lane` | Test and command scope. | Minimal focused commands and skipped-command rationale. |

Parallel review must stay read-only unless the synthesis result selects implementation. Parallel implementation is allowed only for independent TypeScript contracts; it is not allowed for public payload, lifecycle, A2A, tool grant, hook loading, or guardrail policy changes.

Do not create another plan document when the correct next action is a targeted question, safe defer, or repeated-no-progress rejection. New documents are allowed only for a selected feature slice, patch evidence task, or hardening proposal with owner, scenario, and validation.

## Conflict And Gate Matrix

| Conflict | Gate | Required Decision |
|---|---|---|
| Patch evidence shows accepted behavior failed. | `classification_gate` | Patch-owned drift or feature model gap. |
| Existing model cannot express evidence. | `feature_contract_gate` | Accepted feature slice, more evidence, or rejection. |
| Public socket payload must change. | `public_contract_gate` | Public contract proposal accepted or rejected. |
| Report-only material should affect runtime decisions. | `feature_contract_gate` then lifecycle hardening if needed | Compatibility path and runtime impact. |
| A2A behavior is requested. | lifecycle hardening gate | Policy, cost, budget, aggregation, stop condition, rollback, tool boundary, and regression plan. |
| Artifact package content appears executable. | `classification_gate` | Projection-only, runtime policy, or support-only artifact. |
| Multiple module owners must change in one request. | coordinator merge gate | Split into module slices and define integration order. |

## Feature Slice Workflow

```text
request or patch finding
  -> classify responsibility
  -> write module responsibility packet
  -> inspect owner module anchors
  -> pass meaningful feature gate
  -> decide normal feature or hardening mode
  -> implement smallest owner-module contract change
  -> run focused validation
  -> update harness current state
  -> hand accepted feature to patch regression when execution evidence is needed
```

No slice may close on code changes alone. It closes only when the current-state document records owner, validation, regression handoff, and remaining risk.

No slice may close on tests alone. Tests are evidence for changed functionality, not a substitute for changed functionality.

## Required Document Sections For New Harness Feature Plans

Any future feature plan under `docs/plan/harness/` should contain these sections:

| Section | Purpose |
|---|---|
| `Purpose` | State the capability and the wrong-owner risks. |
| `Inputs` | List references, source modules, scripts, scenario evidence, and artifact packages. |
| `Phase Architecture Decision` | Record the AI-inferred phase, selected pattern, rationale, parallelism limit, trade-off, synthesis owner, runtime boundary, missing decision, and next packet. |
| `Subagent Role Assignment` | Record reviewer/subagent roles, evidence surfaces, outputs, and non-owner constraints. |
| `Parallel Execution Rule` | State when parallel review or module-lane implementation is allowed, serialized, or stopped. |
| `Prompt Decision Capture` | Record prompt/chat intent, inferred phase, candidate patterns, selected pattern, reasoning summary, missing decision, and next packet. |
| `Synthesis Gate` | Require perspective agreement, owner boundary, runtime/public impact, conflict rule, validation scope, and unresolved-disagreement handling. |
| `Module Responsibility Contract` | Assign the owner and non-owner rules. |
| `Feature Addition Source Of Truth` | Define packet fields and evidence requirements. |
| `Classification Before Implementation` | Decide feature, patch, support, hardening, or out-of-scope. |
| `Module Lane Packets` | Bound each module lane and validation command. |
| `Anti-Pattern Guardrails` | Block documentation churn, runtime-A2A leakage, non-owned module edits, tests without behavior, and artifact refs as permission. |
| `Conflict And Gate Matrix` | Name merge gates and stop conditions. |
| `Validation Matrix` | Map each requirement to focused proof. |
| `Completion Audit` | Prove every explicit requirement before marking complete. |
| `Next Action` | Select one next slice or evidence-gathering step. |

## Test Introduction Policy

New tests should be added only when functionality is added or behavior changes.

| Case | Policy |
|---|---|
| New module contract, read model, projection, port, policy, compatibility input, checker, or script. | Add focused tests for the new behavior. |
| Accepted bug or drift evidence. | Add a regression test that protects the fix. |
| Documentation-only slice. | Do not add product tests; run document/link validation only. |
| Boundary audit with no code change. | Run existing tests if needed; do not add new tests. |
| Fixture parity with fake events on both sides. | Do not treat as feature evidence. Keep it out of product tests unless a changed contract requires it. |
| Live scenario evidence. | Capture scenario evidence first; promote to product tests only when it exposes a stable contract or regression. |

Each new test must name the changed artifact it protects. If no changed artifact exists, the test is not justified.

## Validation Matrix

Use focused validation based on the owner module.

| Requirement | Evidence |
|---|---|
| Conversation route or coordination contract changed safely. | Focused conversation tests plus `core-domain/conversation` typecheck. |
| Gateway handoff/publication behavior changed safely. | Focused chat-gateway workflow tests plus chat-gateway build or typecheck. |
| Agent runtime preparation or policy changed safely. | Focused agent-runtime domain/application tests plus build/typecheck. |
| Report-only vocabulary changed safely. | JSON parse and any vocabulary/report script checks. |
| Artifact package or checker changed safely. | Artifact checker or script compile command. |
| Feature/patch workflow document changed safely. | Link check for affected harness docs and current-state synchronization. |
| Public contract changed intentionally. | `public_contract_gate` record plus compatibility and regression evidence. |
| Lifecycle hardening was selected. | Hardening proposal, rollback path, regression scenario, and owner review. |

Suggested command set:

```sh
npm --prefix core-domain/conversation test -- route-execution-expectation-read-model.test.ts coordination-evidence-read-model.test.ts
npm --prefix core-domain/agent-runtime test -- phase-requirement-snapshot.test.ts phase-artifact-integration-snapshot.test.ts phase-collaboration-policy-snapshot.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-opening-readiness.test.ts prompt-run-route-workflow-expectation.test.ts prompt-run-submission-workflow.test.ts
npm --prefix core-domain/conversation run typecheck
npm --prefix core-domain/agent-runtime run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/harness-loop-phase-module-feature-addition-plan.md
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
```

Run only the commands that match the selected slice, then record why skipped commands were not relevant.
For broader harness directories, run the link checker only after known placeholder links have been resolved or after selecting an active current-state subdirectory.

## Completion Audit

Before marking a harness feature addition complete, verify each item below with current evidence.

| Audit Item | Completion Evidence |
|---|---|
| Owner module is named. | Responsibility packet has one owner and explicit non-owner rules. |
| Contract impact is explicit. | Contract change says none, read-model, projection, port, public, runtime, or lifecycle. |
| Wrong-owner risk is addressed. | Non-owner rules map to current source boundaries. |
| Compatibility path exists. | Existing callers or documents remain valid, or migration is documented. |
| Validation matches scope. | Focused tests/typechecks/docs checks cover the changed surface. |
| Patch regression need is decided. | Regression handoff is recorded or explicitly not applicable. |
| Current state is synchronized. | Feature/patch current-state docs record status, evidence, and next action when applicable. |
| Guardrails are preserved. | No hidden public contract, persisted lifecycle, A2A behavior, or hard gate was introduced. |
| Meaningful feature gate passed. | The slice changed or intentionally selected a module-owned artifact, or it is explicitly classified as audit/support only. |

If any item is uncertain, leave the feature slice open and record the missing evidence.

## Priority Work Selection

When multiple harness candidates remain open, choose work by importance and evidence readiness together.

Starting work means selecting the highest-priority candidate whose start condition can be tested with current evidence. It does not mean opening code immediately. For each candidate, run this sequence:

| Step | Required Action | Stop Condition |
|---|---|---|
| 1 | Read the candidate packet and current-state gate. | Stop if the candidate has no owner, changed artifact, or execution flow. |
| 2 | Inspect the TypeScript consumer path before adding fields or tests. | Stop if the material appears only in resources, fixtures, diagnostics, or Python support output. |
| 3 | Compare evidence quality against the promotion intake minimum. | Stop if the evidence is only a local environment smoke, synthetic fixture, or material-presence proof without behavior target. |
| 4 | Decide feature, patch evidence, targeted user decision, hardening proposal, or reject/defer. | Stop product code unless one module-owned TypeScript artifact and focused validation are named. |
| 5 | Add tests only for the changed artifact or accepted regression. | Stop if the planned test only proves unchanged delegation or document wording. |

| Priority | Candidate | Work Type | Start Condition |
|---|---|---|---|
| P1 | `runtime_phase_requirement_consumption` | `agent-runtime` TypeScript feature only if evidence proves a runtime preparation gap. | One phase requirement names the insufficient runtime output, changed artifact, flow binding, acceptance scenario, and validation. |
| P2 | `artifact_component_promotion` | `agent-runtime` TypeScript feature plus support evidence only if a named artifact is allowed to affect runtime behavior. | Dynamic workflow/capability continuity is implemented for candidates; selected-agent `skillRefs` already have a runtime load/grant-source path, so broader behavior still needs one artifact material naming policy impact, consumer flow, compatibility path, conflict rule, and focused validation. |
| P3 | `downstream_websocket_parity` | Patch evidence before feature code. | Production-like socket evidence or selected value-free live-derived replay plus comparable CLI evidence produce a validated comparison/intake draft. Source-bound replay defaults to classifier acceptance and cannot open product publication/capture changes without direct/repeated evidence or an explicit public contract gate. |
| P4 | `a2a_runtime_behavior` | Lifecycle hardening proposal before runtime code. | Repeated evidence names lifecycle controls, budget, aggregation, stop condition, rollback, tool boundary, and validation. |

If a higher-priority item lacks its start condition, record the missing information and move to the next candidate with evidence. Do not spend another loop creating support-only tooling unless the selected intake decision is explicitly `support_only`.

Every selected slice must also answer:

- Which existing TypeScript flow consumes the changed artifact?
- Is the impact report-only, runtime preparation, driver-facing, public surface, or lifecycle?
- What current behavior is missing or failing?
- Does the selected material survive the full TypeScript consumer chain, or is it only present in static resources or an earlier projection?
- Which test is justified by newly added functionality or a validated regression?
- Which compatibility and rollback concerns remain?

## Phase Requirement Architecture Workflow Rule

When `runtime_phase_requirement_consumption` or a later phase-planning slice uses phase requirement material, treat the material as architecture-selection evidence first. It must not immediately become runtime behavior, tool selection, public payload, or lifecycle execution.

Required decision path:

```text
phase requirement evidence
  -> select architecture pattern
  -> record quality/speed/token trade-off
  -> select sequential or bounded parallel topology
  -> name aggregation rule and synthesis owner
  -> apply anti-pattern guardrails
  -> emit or update the TypeScript workflow-planning artifact
  -> add focused tests only for that changed artifact
```

The selected TypeScript artifact must live in one of the module-owned surfaces:

| Owner | Allowed Planning Artifact | Flow Binding |
|---|---|---|
| `agent-runtime` | `DynamicWorkflowPlan.architecture`, runtime preparation planning input, phase requirement read model, capability material. | Runtime preparation and dynamic workflow planning. |
| `chat-gateway` | Prompt-run handoff projection, diagnostic evidence projection, CLI/socket evidence comparator or intake runner. | Prompt opening, route execution handoff, submission trace, or publication evidence. |
| `conversation` | Route workflow expectation, coordination evidence read model, route/control-plane policy evidence. | Route meaning, coordination settlement, and conversation-owned workflow expectation. |

Parallel structure is allowed only when all of these are true:

- outputs are independent before synthesis;
- a worker/reviewer cap is recorded;
- token budget class or cost limit is recorded;
- aggregation and conflict rules are recorded;
- one synthesis owner is named;
- lifecycle, A2A, public contract, and tool-grant guardrails remain closed unless a separate hardening gate accepts them.

Use [Harness Feature Evidence Discovery Pattern](./harness-feature-evidence-discovery-pattern.md) for the full phase-to-workflow generation gate. If a slice cannot name the selected pattern, evidence signal, trade-off, parallelism limit, aggregation rule, synthesis owner, and runtime behavior boundary, keep it in evidence discovery or ask the targeted missing-field question before implementation.

## P1 Strong Runtime Output Target Plan

The implemented P1 baseline is `DynamicWorkflowPlan.architecture` with `runtimeBehaviorBoundary = planning_output_only`.
Any stronger output target must open a separate packet and must prove why planning evidence is insufficient.

```text
implemented P1
  phase requirement material
  -> workflow planning evidence
  -> DynamicWorkflowPlan.architecture
  -> planning_output_only

stronger P1 target
  phase requirement material
  -> named runtime output target
  -> owner TypeScript artifact
  -> scenario evidence
  -> compatibility and rollback
  -> focused validation
```

Use this target plan before implementation:

| Target | Classification | Required Changed Artifact | Required Scenario Evidence | Validation Direction | Closed Until |
|---|---|---|---|---|---|
| `confidence decision` | `module_feature_slice` if bounded to confidence/readiness; otherwise `needs_patch_evidence`. | Confidence evaluation input, confidence gate material, low-confidence transition, dynamic workflow decision policy, or runtime preparation confidence projection. | Existing confidence decision misses a phase-specific review, fallback, approval, or interruption need that `DynamicWorkflowPlan.architecture` only explains but cannot decide. | Focused `agent-runtime` confidence/gate tests plus compatibility tests for unchanged confidence inputs. | Target cannot name confidence dimension, decision artifact, and before/after decision. |
| `guardrail decision` | `needs_patch_evidence` before `module_feature_slice`; may require hardening if it blocks execution. | Guardrail material, gate guardrail posture, runtime preparation lifecycle gate, policy priority resolver, or guardrail trace decision. | A safety, ownership, permission, or public contract gap is repeatedly observed and cannot be handled by planning diagnostics. | Focused `agent-runtime` guardrail/policy tests plus regression proving no unintended block or policy weakening. | Fail-open/fail-closed rule, priority order, rollback path, or regression is missing. |
| `lifecycle behavior` | `runtime_lifecycle_hardening`. | Lifecycle root/proposal first, then start/stop/resume/cancel/rollback state, lifecycle observation, or runtime preparation lifecycle port. | Planning-only workflow cannot safely manage repeated interruption, resume, cancellation, retry, rollback, or persistence needs. | Hardening proposal validation first; product tests only after concrete lifecycle artifact is accepted. | Lifecycle owner/root, transitions, rollback, observation, and compatibility are missing. |
| `A2A behavior` | `runtime_lifecycle_hardening`; never a normal feature slice by itself. | A2A lifecycle hardening proposal first, then collaboration policy execution, role contract enforcement, lifecycle-controlled runtime execution, and gateway projection if needed. | Local phase execution repeatedly fails or is insufficient, and bounded A2A improves quality/safety under accepted controls. | Hardening proposal, policy tests, scenario regression, cost/latency/quality observation, and tool-boundary regression. | Repeated local-execution failure, role contracts, budget, aggregation, stop condition, rollback, or tool-boundary proof is missing. |

Perspective requirements:

| Perspective | `confidence decision` | `guardrail decision` | `lifecycle behavior` | `A2A behavior` |
|---|---|---|---|---|
| Business flow | Names the missed confidence/fallback/review decision. | Names the unsafe execution or boundary breach. | Names repeated lifecycle failure or resume/rollback need. | Names repeated local-execution insufficiency. |
| Runtime policy | Defines advisory vs decision behavior. | Defines allow/warn/block and policy priority. | Defines lifecycle state and transition ownership. | Defines policy-controlled multi-agent execution. |
| Module boundary | `agent-runtime` owns decision; gateway only projects. | `agent-runtime` owns guardrail; conversation/gateway do not enforce. | `agent-runtime` owns lifecycle root; gateway projects only. | `agent-runtime` owns execution; conversation owns route meaning; gateway projects only. |
| Compatibility | Existing confidence remains unchanged when phase evidence is absent. | Existing guardrails remain stable without phase evidence. | Existing local execution remains default and rollback target. | Existing `local_phase_execution` remains default and fallback. |
| Security/tooling | Does not widen tool/hook/MCP grants. | Explicitly prevents policy weakening and personal overlay override. | Defines rollback and no hidden runtime roots. | Proves A2A cannot widen tool, skill, hook, MCP, or sandbox grants. |
| Observability | Records confidence reason internally. | Records rejected/blocked/warn reason internally. | Records lifecycle transition and rollback observation. | Records quality, cost, latency, disagreement, synthesis loss, and governance observations. |
| Validation | Confidence decision tests. | Guardrail policy and regression tests. | Hardening proposal first, lifecycle tests later. | Hardening proposal first, A2A lifecycle/regression tests later. |

Target-specific execution planning:

| Target | First Inspection Path | Gate To Open | Required Runtime Boundary | Allowed First Slice |
|---|---|---|---|---|
| `confidence decision` | Inspect `agent-runtime` confidence/readiness inputs, dynamic workflow planning decision, gate progress decision, and runtime preparation confidence projection. | One missed phase-specific review/fallback/approval decision is named with before/after behavior. | Advisory or readiness decision only; no hard block unless a separate guardrail/lifecycle gate accepts it. | Bounded `agent-runtime` confidence/readiness feature slice, or driver-facing diagnostic if behavior impact is unclear. |
| `guardrail decision` | Inspect decision-gate signals, policy hook dispatch, runtime preparation issues, guardrail traces, and existing allow/warn/block semantics. | Proven safety, ownership, permission, public-contract, or tool-boundary gap with fail-open/fail-closed rule and rollback. | Policy target; must not weaken existing guardrails or widen tools/hooks/MCP/sandbox. | Patch evidence or `agent-runtime` policy proposal before product code. |
| `lifecycle behavior` | Inspect runtime preparation state, prompt-run lifecycle/projection/cancellation, dynamic workflow status, and candidate LoopRun/PhaseRun root. | Repeated lifecycle failure or insufficiency plus lifecycle owner/root, transitions, rollback, observation, and compatibility. | Lifecycle hardening only; existing local execution remains fallback. | Lifecycle hardening proposal; product tests only after a concrete lifecycle artifact is accepted. |
| `A2A behavior` | Inspect collaboration policy snapshot, A2A rejected reasons, dynamic workflow delegation/companion concepts, policy hook dispatch, and prompt-run sub-agent lifecycle. | Repeated local-execution failure plus role contracts, budget, worker cap, aggregation, stop condition, rollback, and tool-boundary proof. | A2A lifecycle hardening only; `local_phase_execution` remains default and rollback target. | A2A lifecycle hardening proposal; normal feature slices are insufficient. |

Runtime implementation handoff matrix:

| Target | Candidate TypeScript Anchors | First Implementable Output | Evidence Search Perspectives | Required Tests After Artifact Selection | Must Not Do |
|---|---|---|---|---|---|
| `confidence decision` | `core-domain/agent-runtime/domain/decision-gate/gate-material.ts`, `core-domain/agent-runtime/domain/decision-gate/signal.ts`, `core-domain/agent-runtime/domain/decision-gate/gate-policies.ts`, `core-domain/agent-runtime/domain/confidence/runtime-task-profile.ts`, `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts`, gateway pre-execution projection only as consumer evidence. | A bounded confidence/readiness material field or decision policy that can explain review, fallback, approval, interruption, or request-context posture. | Scenario failure, confidence dimension, before/after decision, compatibility when phase evidence is absent, driver diagnostic usefulness, public payload boundary. | Focused `agent-runtime` decision-gate/confidence tests; gateway tests only when a gateway-owned projection changes. | Do not convert low score or phase complexity into a block; do not widen guardrails, tools, hooks, or lifecycle state. |
| `guardrail decision` | `core-domain/agent-runtime/domain/decision-gate/gate-material.ts`, `core-domain/agent-runtime/domain/decision-gate/policy-hook-dispatch.ts`, `core-domain/agent-runtime/application/runtime-policy-hooks.ts`, `core-domain/agent-runtime/domain/runtime-preparation/preparation-issue.ts`, `core-domain/agent-runtime/application/runtime-preparation-trace-projector.ts`, gateway pre-execution block projection only as consumer evidence. | A policy proposal or guardrail posture rule that names warn/block/modify/approval behavior, priority, fail-open/fail-closed rule, and rollback. | Safety gap, permission boundary, ownership boundary, public contract risk, hook/tool/sandbox risk, existing guardrail compatibility, regression scenario. | Policy-hook/decision-gate tests plus regression proving no unintended block and no policy weakening. | Do not turn report-only trace presence into a hard block; do not let `.collab.artifact`, plan front matter, or skill package presence override runtime policy. |
| `lifecycle behavior` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/lifecycle/*` for existing prompt-run projection evidence, `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/lifecycle/prompt-run-cancellation*.ts` for cancellation evidence, `core-domain/agent-runtime/domain/runtime-preparation/*` for preparation state, future `agent-runtime` lifecycle root only after hardening acceptance. | A lifecycle hardening proposal naming owner/root, state transitions, start/stop/resume/cancel/retry/rollback semantics, persistence boundary, observation, and compatibility. | Repeated interruption/resume/cancel/rollback failure, fallback to local execution, ownership split between gateway projection and runtime root, persistence risk, recovery path. | Proposal/checker validation first; focused lifecycle tests only after a concrete lifecycle artifact is accepted. | Do not add a persisted runtime root just because phase material exists; do not make gateway lifecycle projection the owner of agent-runtime lifecycle behavior. |
| `A2A behavior` | `core-domain/agent-runtime/domain/runtime-collaboration/*`, `core-domain/agent-runtime/test/runtime-collaboration.test.ts`, `core-domain/agent-runtime/application/dynamic-workflow-planning.ts`, `core-domain/agent-runtime/domain/workflow-declaration/*`, `core-domain/agent-runtime/application/runtime-policy-hooks.ts`, gateway sub-agent output/projection only as read-side evidence. | An A2A lifecycle hardening proposal with role contracts, worker cap, budget, aggregation/synthesis owner, stop condition, rollback, tool-boundary proof, and local fallback. | Repeated local-execution insufficiency, quality/speed/token trade-off, bounded parallelism, role contract coverage, disagreement aggregation, cost/latency, tool grant and hook boundaries. | Hardening proposal validation first; then collaboration policy, role contract, aggregation, rollback, cost/latency/quality observation, and tool-boundary regression tests. | Do not treat `fan_out_fan_in`, `expert_pool`, or parallel evidence review as runtime A2A permission; do not open multi-agent execution without lifecycle controls. |

This matrix is a handoff aid, not approval. A slice may use a listed TypeScript anchor only after the plan packet names the owner, changed artifact, scenario, runtime/public impact, conflict rule, rollback or fallback, and validation.

P1 strong target implementation backlog:

| Target | Phase 0 Evidence Work | Phase 1 Design Work | Phase 2 Implementable Work | Required Deferral Rule |
|---|---|---|---|---|
| `confidence decision` | Capture a before/after example where phase evidence should change review, fallback, approval, request-context, or stop posture. | Select one `agent-runtime` confidence/readiness artifact and define the compatibility default when phase evidence is absent. | Add a bounded confidence/readiness field or decision policy, then focused `agent-runtime` tests for the changed decision. | Defer if the packet only says the phase is complex, or if the proposed behavior blocks execution, grants tools, loads hooks, or creates lifecycle state. |
| `guardrail decision` | Capture repeated safety, ownership, permission, public-contract, or tool-boundary evidence that planning diagnostics cannot protect. | Define warn/block/modify/approval posture, policy priority, fail-open/fail-closed rule, rollback, and no-permission-widening proof. | Open an `agent-runtime` policy slice only after patch evidence and add policy/guardrail regression tests. | Defer if report-only trace presence is the only evidence, or if artifact/package/personal overlay material would override runtime policy. |
| `lifecycle behavior` | Capture repeated interruption, resume, cancel, retry, rollback, persistence, or observation failure that planning output cannot handle. | Write a lifecycle hardening proposal with owner/root, state transitions, persistence boundary, rollback, observation, compatibility, and non-owner rules. | After proposal acceptance, implement one concrete `agent-runtime` lifecycle artifact and focused lifecycle tests. | Defer if the lifecycle root is unnamed, if gateway projection is treated as runtime ownership, or if local execution fallback is missing. |
| `A2A behavior` | Capture repeated local-execution insufficiency where bounded A2A improves quality or safety under controls. | Write an A2A lifecycle hardening proposal with role contracts, worker cap, budget, stop condition, aggregation, rollback, observation, and tool-boundary proof. | After hardening acceptance, implement lifecycle-controlled `agent-runtime` collaboration behavior and regression for role, aggregation, cost/latency, rollback, and tool boundary. | Defer if `fan_out_fan_in`, `expert_pool`, policy visibility, or companion planning evidence is treated as runtime A2A permission. |

Implementation work must stay single-targeted. If a candidate appears to require both `guardrail decision` and `lifecycle behavior`, open the guardrail policy question first unless execution state transitions are the actual missing behavior. If a candidate appears to require both `lifecycle behavior` and `A2A behavior`, open lifecycle hardening first and keep A2A execution closed until local-execution insufficiency and A2A controls are accepted.

Target-specific owner and consumer boundaries:

| Target | Owner Artifact Boundary | Allowed Consumers | Non-Owner Rule |
|---|---|---|---|
| `confidence decision` | `agent-runtime` confidence/readiness material, decision-gate signal, dynamic workflow planning choice, or preparation diagnostic. | `chat-gateway` may project internal readiness or pre-execution state if a gateway artifact is explicitly selected. | `conversation` must not infer runtime confidence from route meaning; `chat-gateway` must not recalculate runtime confidence. |
| `guardrail decision` | `agent-runtime` guardrail material, policy hook dispatch, preparation issue, decision-gate posture, or trace projector. | `chat-gateway` may project block/review state as prompt-run pre-execution evidence. | Plan front matter, artifact package refs, and personal overlays cannot weaken or override runtime policy. |
| `lifecycle behavior` | Lifecycle hardening proposal first, then an accepted `agent-runtime` lifecycle root, transition policy, or observation artifact. | `chat-gateway` may keep prompt-run lifecycle projection/cancellation as read-side compatibility evidence. | Gateway lifecycle projection is not the runtime lifecycle owner. |
| `A2A behavior` | A2A lifecycle hardening proposal first, then `agent-runtime` collaboration policy execution, role contract enforcement, aggregation, or lifecycle-controlled execution port. | `conversation` may provide route/coordination meaning; `chat-gateway` may project waiting/interruption/output state after gates. | No module may execute A2A from planning parallelism, policy snapshot eligibility, or skill package presence alone. |

Runtime impact escalation rules:

| From | To | Required Before Escalation |
|---|---|---|
| `planning_output_only` | `confidence decision` | One confidence/readiness artifact, before/after decision, compatibility when phase evidence is absent, and focused tests. |
| `planning_output_only` | `guardrail decision` | Patch/scenario evidence, policy priority, fail-open/fail-closed rule, rollback path, no-permission-widening proof, and regression. |
| `planning_output_only` | `lifecycle behavior` | Lifecycle hardening proposal with owner/root, transitions, stop/resume/cancel/rollback semantics, observation plan, and fallback. |
| `planning_output_only` | `A2A behavior` | Accepted lifecycle hardening plus repeated local-execution insufficiency, role contracts, budget, aggregation, stop condition, rollback, and tool-boundary regression. |

Information to request when evidence is still missing:

| Missing Area | Targeted Question |
|---|---|
| Confidence scenario | Which phase-specific review, fallback, approval, or interruption decision is wrong or impossible today? |
| Guardrail severity | Should the behavior warn, block, modify, or require approval, and what rollback keeps existing executions safe? |
| Lifecycle root | Which runtime root owns start, stop, resume, cancellation, rollback, and persistence for this phase behavior? |
| A2A necessity | Which repeated local-execution failure should A2A solve, and why bounded local `fan_out_fan_in` planning is insufficient? |
| Tool boundary | Which tools, MCP descriptors, skills, hooks, sandbox permissions, or personal overlays must remain unchanged? |
| Validation | Which changed TypeScript artifact should a future test protect? |

Recommended order when multiple stronger P1 targets are plausible:

1. Prefer `driver-facing diagnostic` if the project only needs visibility into architecture evidence.
2. Consider `confidence decision` when phase evidence should alter review, fallback, approval, or interruption posture without hard blocking.
3. Consider `guardrail decision` only with proven safety/boundary gap evidence and rollback.
4. Consider `lifecycle behavior` only through hardening when start/stop/resume/rollback semantics are required.
5. Consider `A2A behavior` last, after lifecycle hardening and repeated local-execution insufficiency evidence.

Do not open any of these from phase trace presence alone. The packet must name the runtime output target, changed TypeScript artifact, execution flow, conflict rule, compatibility path, validation, and rollback or defer reason.

## Next Continuation Execution Contract

Use this contract when continuing the current work from documentation or support evidence into an executable next slice. It prevents the loop from repeating generic evidence work after the useful blocker has already been identified.

The next continuation must start by choosing one of these lanes:

| Lane | Use When | Required Before Work Starts | Allowed Work |
|---|---|---|---|
| P1 phase workflow planning | Phase requirements should affect how a workflow is planned. | Name `runtimePreparationOutputTarget`, selected architecture pattern, trade-off, token budget class, parallelism cap, aggregation rule, conflict rule, synthesis owner, workflow generation decision, runtime behavior boundary, guardrails, and changed `agent-runtime` artifact. | `DynamicWorkflowPlan.architecture` or another explicitly selected `agent-runtime` planning artifact. |
| P2 artifact behavior target | Observed artifact material should influence behavior beyond implemented diagnostics and continuity. | Name exactly one behavior target, owner, changed TypeScript artifact, execution flow, consumer-chain proof, conflict rule, runtime/public impact, acceptance scenario, and validation. | One `agent-runtime` or `chat-gateway` feature slice, depending on the selected target. |
| P3 downstream parity evidence | Socket/CLI behavior may drift but direct/repeated evidence is still missing. | Name comparable evidence source, decision gate, public payload boundary, and patch validation. | Patch evidence or classifier work only; product publication changes require direct/repeated evidence or public contract gate. |
| P4 A2A lifecycle hardening | Runtime multi-agent execution is desired. | Name repeated local-execution failure, lifecycle owner/root, budget, aggregation, stop condition, rollback, tool boundary, and regression plan. | Hardening proposal first; no runtime A2A behavior until accepted. |

For the user-requested phase workflow direction, the default next lane is P1 only when a new planning behavior is being added. The currently accepted P1 target is `DynamicWorkflowPlan.architecture`; therefore a new P1 slice must either extend that artifact with a named missing planning decision or name a different runtime preparation output target. Do not reopen trace projection, gateway handoff preservation, CLI evidence summary, or dynamic workflow architecture carriage unless the new slice names a different changed artifact.

For the current artifact promotion direction, P2 remains the next priority gate only when the project selects one behavior target or new scenario beyond implemented dynamic workflow/capability ref continuity, selected-agent grant narrowing, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal artifact-readiness summary. The existing material-present intake at `tmp/harness/artifact-component-consumer-chain/promotion-intake.json` validates as `ask_user_for_decision`, so it is supporting evidence for the active targeted decision, not permission to change product behavior or a second active ask.

Before selecting that P2 target, run [Harness Next Action Report Slice](./harness-next-action-report-slice.md) and inspect both `p2BehaviorTargetReadiness` and `decisionGateSummary.availableDeferDecision`. Treat completed statuses such as `implemented_report_only`, `implemented_planning_only`, `implemented_count_only`, `implemented_runtime_preparation_policy_input`, `implemented_runtime_preparation_review_required`, `implemented_selected_agent_grant_narrowing`, and `implemented_internal_readiness_summary` as already handled for their current scenario. If `availableDeferDecision` points at a validator-accepted continuity/report-only draft, that is the safe non-promotion option for the current evidence; it does not authorize product code. Treat statuses such as `requires_hook_evidence`, `requires_diagnostic_gap`, or `requires_gateway_route_boundary` as missing evidence to be filled in the plan packet or prompt-run evidence, not as permission to implement. A future artifact-readiness target must name a new readiness scenario beyond the implemented internal summary; a future runtime-preparation target must name behavior beyond review-required package decisions.

Use `candidateGuidance.allowedPromotionDecisions`, not `candidateGuidance.possiblePromotionDecision`, as the live stop/go signal. `possiblePromotionDecision` records the eventual promotion class for a later ready gate; `allowedPromotionDecisions` is narrowed by current `Priority Gate Status`. While P2 remains `evidence_gated`, `open_module_feature_slice` must not be treated as allowed even if it is structurally possible after a behavior target, owner, flow, scenario, impact, conflict rule, and validation are selected.

When P2 selects a `chat-gateway` target, record `chatGatewayArtifactTargetBoundary` before implementation: `artifact readiness` needs a readiness gap, readiness consumer flow, and conflict boundary; `routing-context mediation` needs a routing context source, projection consumer, and route-meaning guardrail that keeps `conversation` as the source of route meaning. These requirements prevent artifact evidence from becoming a broad gateway rewrite or public payload change.

When P3 selects downstream parity work, separate source-bound replay from direct/repeated evidence. Source-bound or live-evidence-derived replay must keep `expectedBehaviorDecisionGate = defer_product_patch_until_direct_or_repeated_evidence`; product parity work must record `directDownstreamParityEvidence` with same scenario identity, direct same-run or repeated-stable evidence, comparison classification, `SubmitPromptRequest` preservation, and public socket payload guardrails.

When P4 selects lifecycle hardening, record `lifecycleControlBoundary`: the proposal must prove repeated local-execution failure or insufficiency in addition to lifecycle controls. Repeated review of lifecycle controls, policy visibility, or A2A eligibility is not enough to open an `agent-runtime` hardening proposal.

When the next lane selects parallel work, record these fields before execution:

| Field | Required Decision |
|---|---|
| `parallelismLimit` | Maximum reviewers/workers; use `1` for local sequential work. |
| `tokenBudgetClass` | `low`, `medium`, `high`, or explicit budget if the runner supports it. |
| `independentOutputs` | Why parallel outputs can be produced without depending on each other. |
| `aggregationRule` | How outputs merge into one decision. |
| `conflictRule` | What wins when module, route, runtime policy, or artifact evidence disagrees. |
| `synthesisOwner` | The owner that accepts, rejects, or narrows the result. |
| `stopCondition` | The point where the loop must ask a targeted question or defer instead of adding more tooling. |

The continuation should end in exactly one of these results:

| Result | Meaning |
|---|---|
| `open_module_feature_slice` | One TypeScript owner, changed artifact, flow binding, scenario, impact, conflict rule, and focused validation are named. |
| `open_patch_evidence_task` | The behavior is plausible but needs execution evidence before product code. |
| `ask_user_for_decision` | A project/business decision is missing and cannot be derived from local source evidence. |
| `support_only` | The work improves report/check/intake tooling and must not be counted as product feature implementation. |
| `reject_or_defer` | The evidence is absent, unsafe, or blocked by public contract/lifecycle/tool-policy gates. |

## Loop Progress And Repeat-Stop Contract

Harness feature-addition loops must prove progress by changing the decision state, not by repeating the same audit with different wording.

Every continuation must end in exactly one action result:

| Result | Meaning |
|---|---|
| `opened_module_feature_slice` | One TypeScript owner, changed artifact, execution flow, scenario, runtime/public impact, conflict rule, and focused validation are named. |
| `opened_patch_evidence_task` | A behavior is plausible but the missing evidence is concrete and assigned to a patch/evidence packet. |
| `accepted_safe_defer` | A validator-accepted defer draft records that the safe current result is report-only, continuity-only, or no product change. |
| `asked_targeted_question` | One unresolved business or owner decision is asked; the loop does not ask broad exploratory questions. |
| `validated_existing_draft` | An existing intake or decision draft is revalidated and selected as the continuity point for the next loop. |
| `rejected_repeated_no_progress` | The same gate was reached again without new evidence, changed artifact, or decision movement. |

The loop must not end with only these outcomes:

- re-read the same source files;
- re-ran a broad audit;
- generated another generic support template;
- added tests for unchanged delegation;
- repeated an already answered P1 or P2 decision question.

Use this decision-state fingerprint before starting another broad inspection:

| Fingerprint Field | Source |
|---|---|
| `productCodeAllowed` | `decisionGateSummary.productCodeAllowed` from [Harness Next Action Report Slice](./harness-next-action-report-slice.md). |
| `nextDecision` | `decisionGateSummary.nextDecision`. |
| `availableDeferDecision` | `decisionGateSummary.availableDeferDecision`, if present. |
| `p2BehaviorTargetReadiness` | Current P2 readiness statuses and missing evidence. |
| `validatedAskDecisionDrafts` | Validator-accepted ask-decision drafts. |
| `validatedDeferDecisionDrafts` | Validator-accepted safe non-promotion drafts. |
| `activeDecisionPackets` | Active decision packets and their next action text. |

If the fingerprint is unchanged from the prior loop and there is no `newEvidenceDelta`, `changedArtifactDelta`, or `decisionDelta`, the loop must stop broad discovery. It must then choose the first applicable exit:

| Condition | Required Exit |
|---|---|
| A validator-accepted defer draft exists for the active gate. | Record `accepted_safe_defer` and keep product code closed. |
| The next decision can be answered only by the project owner. | Ask one targeted question and record `asked_targeted_question`. |
| The missing evidence is concrete and executable. | Open one patch evidence task and record `opened_patch_evidence_task`. |
| A TypeScript owner, artifact, flow, scenario, impact, conflict rule, and validation are all named. | Open one module-owned feature slice and record `opened_module_feature_slice`. |
| None of the above changed since the last loop. | Record `rejected_repeated_no_progress`; do not add more tooling or tests. |

Repeat budget:

| Work Type | Budget Per Candidate And Fingerprint |
|---|---|
| Broad evidence discovery | At most once. |
| Support-only report/check/intake improvement | At most once after the broad discovery, and only when it changes a reusable gate. |
| Source audit of the same TypeScript flow | At most once unless a new evidence signal names a different artifact. |
| Template generation | At most one helper-guided draft and one finalized draft shell. |
| User question | At most one targeted question for the same missing decision. |

Three-repeat correction:

| Trigger | Required Plan Action |
|---|---|
| The same candidate, active packet, `productCodeAllowed` value, next decision, safe defer draft, and readiness statuses repeat for three loops without new evidence, changed artifact, or decision movement. | Stop the current framing and record `rejected_repeated_no_progress`. |
| The repeated loop was caused by completed slices being read as active work. | Move the completed slice back to evidence/archive status and make the live board the only queue owner. |
| The repeated loop was caused by material presence being treated as behavior permission. | Rewrite the active question to require one owner, changed TypeScript artifact, consumer flow, acceptance scenario, runtime/public impact, conflict rule, and validation. |
| The repeated loop was caused by support tooling becoming the work product. | Do not add another support field. Either accept safe defer, ask the targeted decision, open one concrete patch evidence task, or open one module-owned feature slice if the gate is filled. |

The correction must name `wrongProblem`, `rootCause`, `planCorrection`, and `nextAllowedMove` before any further source inspection or implementation. This rule exists so a loop can recover from a bad problem statement instead of politely re-running the same checks.

Current implicit application:

| Candidate | Repeat-Stop Rule |
|---|---|
| P1 `runtime_phase_requirement_consumption` | Do not reopen trace visibility, gateway handoff preservation, CLI evidence, intake drafting, classifier work, or `DynamicWorkflowPlan.architecture` planning output. New P1 work must name a different runtime output target or a missing field in the implemented planning artifact. |
| P2 `artifact_component_promotion` | Do not re-prove `skill_packages` material presence, dynamic workflow/capability continuity, selected-agent grant-boundary visibility, selected-agent grant narrowing, count-only diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, or internal artifact-readiness summary. Choose one new behavior target/scenario, accept the continuity defer draft, or ask the one target question. |
| P3 `downstream_websocket_parity` | Do not repeat source-bound replay as product evidence. Continue only with direct same-run evidence, repeated-stable evidence, or an explicit public contract gate. |
| P4 `a2a_runtime_behavior` | Do not repeat lifecycle/A2A eligibility review. Continue only with repeated local-execution failure or insufficiency plus lifecycle controls, or keep the policy material report-only. |

This contract is implicit for all future harness engineering feature additions. A plan packet does not need to repeat the full table, but it must record the selected result, the changed decision-state field, and the next stop condition.

## Support Tool Expansion Stop Rule

Do not solve a blocked harness feature loop by adding another report field, checker rule, intake helper, or routing layer unless the selected decision is explicitly `support_only` and the new tool changes a reusable gate that is currently failing.

Before extending `artifacts/loop-architecture/package/harness-engineering/scripts` or adding another support-only plan packet, answer this stop check:

| Question | Required Answer |
|---|---|
| Which `chat-gateway`, `conversation`, or `agent-runtime` artifact would this unblock? | Name the concrete TypeScript artifact, or do not add the support tool. |
| Which current validator/checker/report failure makes the support change necessary? | Name the failing command or missing machine-readable field. |
| What new decision-state delta will exist after the support change? | Must be one of selected behavior target, changed readiness status, concrete patch evidence packet, targeted user answer, or accepted defer. |
| Can the next action instead be a targeted question or module-owned slice? | If yes, do that instead of support tooling. |
| Does this merely route from one already-closed gate to another gate? | If yes, reject the support change as meta-routing. |

Forbidden support-only continuations:

- adding a "next candidate after defer" routing field to the report;
- adding another broad candidate summary after `decisionStateFingerprint` and `repeatStopRecommendation` already identify no progress;
- creating another Python runner to restate evidence already present in a TypeScript runner, intake draft, or decision packet;
- adding document-only tests or checkers for behavior that has no selected module-owned artifact;
- extending report output because the project has not selected a behavior target.

Accepted support-only continuations:

- a current strict checker fails and the failure blocks valid existing packets;
- a TypeScript evidence runner emits a new value-free signal that intake validation cannot yet preserve;
- a selected module-owned slice needs a narrow report/check field to verify handoff readiness;
- a support tool removes an ambiguity that would otherwise allow product code without owner/artifact/flow/scenario/validation.

## Initial Feature Queue

| Slice | Owner | Classification | Current Action |
|---|---|---|---|
| `route_workflow_expectation_single_source` | `conversation` / `chat-gateway` | `projection_only` unless drift proves model gap | Current packet: [Route Workflow Expectation Slice](./route-workflow-expectation-slice.md). |
| `structured_route_workflow_expectation_refresh` | `chat-gateway` | `module_feature_slice` / `projection_only` | Current packet: [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md). |
| `harness_plan_packet_shape_checker` | `harness-phase-contract / harness-engineering` | `support_only` | Current packet: [Harness Plan Packet Shape Checker Slice](./harness-plan-packet-shape-checker-slice.md). |
| `harness_next_action_report` | `harness-phase-contract / harness-engineering` | `support_only` | Current packet: [Harness Next Action Report Slice](./harness-next-action-report-slice.md). |
| `harness_promotion_evidence_intake` | `harness-phase-contract / harness-engineering` | `support_only` | Current packet: [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md). |
| `trace_payload_contract_boundary` | `chat-gateway` | `projection_only` / `public_contract_change` if payload changes | Current packet: [Trace Payload Contract Boundary Slice](./trace-payload-contract-boundary-slice.md). |
| `runtime_phase_requirement_trace_projection` | `agent-runtime` | `module_feature_slice` / `projection_only` | Current packet: [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md). |
| `runtime_phase_requirement_cli_evidence_summary` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md). |
| `runtime_phase_requirement_handoff_preservation` | `chat-gateway` | `module_feature_slice` / `projection_only` | Current packet: [Runtime Phase Requirement Handoff Preservation Slice](./runtime-phase-requirement-handoff-preservation-slice.md). |
| `phase_requirement_promotion_intake` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md). |
| `runtime_phase_requirement_output_gap_decision_classifier` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Implemented packet: [Runtime Phase Requirement Output Gap Decision Classifier Slice](./runtime-phase-requirement-output-gap-decision-classifier-slice.md); trace-present evidence emits `decisionClassification = runtime_output_gap_decision_required` before direct consumption work can open. |
| `chat_prompt_cli_failure_evidence_capture` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Chat Prompt CLI Failure Evidence Capture Slice](./chat-prompt-cli-failure-evidence-capture-slice.md). |
| `chat_gateway_business_framework_plan_evidence` | `harness-plan-workflow` with `chat-gateway` evidence lane | `support_only` / `needs_patch_evidence` | Selected evidence task: [Chat Gateway Business Framework Plan Evidence Task](./chat-gateway-business-framework-plan-evidence-task.md); validates `resources/plan/chat-gateway/` plus non-harness cross-module plans against actual `apps/components/generic-sub-domain/chat-gateway/` business logic before another product feature is chosen. |
| `chat_gateway_route_workflow_trace_publisher_boundary` | `chat-gateway` | `module_feature_slice` / `projection_only` | Implemented packet: [Chat Gateway Route Workflow Trace Publisher Boundary Slice](./chat-gateway-route-workflow-trace-publisher-boundary-slice.md); moves route workflow expectation diagnostic publication from direct application `client.emit` to the existing `TraceEventPublisher` port without changing public payload or runtime behavior. |
| `runtime_phase_requirement_consumption` | `agent-runtime` | `needs_patch_evidence` | Follow-up packet: [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md). |
| `runtime_phase_requirement_output_gap_evidence` | `harness-plan-workflow` / patch loop | `needs_patch_evidence` | Open patch evidence task: [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md). |
| `runtime_phase_requirement_dynamic_workflow_planning` | `agent-runtime` | `module_feature_slice` / `projection_only` | Implemented packet: [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md). |
| `dynamic_workflow_driver_diagnostic` | `agent-runtime` | `module_feature_slice` / `projection_only` | Implemented packet: [Dynamic Workflow Driver Diagnostic Slice](./dynamic-workflow-driver-diagnostic-slice.md); emits an internal driver `model_trace` summary when a materialized dynamic workflow reaches driver initial events, without exposing capability refs or changing grants/hooks/policy/public payloads. |
| `artifact_component_projection` | `agent-runtime` plus resource/artifact lane | `support_only` or `projection_only` | Accepted responsibility packet: [Artifact Component Projection Slice](./artifact-component-projection-slice.md). |
| `artifact_policy_manifest_diagnostic` | `agent-runtime` with `chat-gateway` handoff preservation | `module_feature_slice` / `projection_only` | Current packet: [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md). |
| `artifact_manifest_cli_evidence_summary` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md). |
| `artifact_manifest_promotion_intake` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md). |
| `artifact_behavior_target_decision_classifier` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Implemented packet: [Artifact Behavior Target Decision Classifier Slice](./artifact-behavior-target-decision-classifier-slice.md); material-present evidence emits `decisionClassification = behavior_target_decision_required` before behavior work can open. |
| `artifact_component_promotion` | `agent-runtime` plus `chat-gateway` mediation evidence | `needs_patch_evidence` | Follow-up packet: [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md). |
| `artifact_component_behavior_target_evidence` | `harness-plan-workflow` / patch loop | `needs_patch_evidence` | Open patch evidence task: [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md). |
| `artifact_component_behavior_target_decision` | `harness-plan-workflow` | `support_only` / `needs_patch_evidence` | Follow-up decision packet: [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md); narrows the current P2 `skill_packages` blocker to exactly one behavior target or report-only/continuity. |
| `artifact_skill_package_dynamic_workflow_continuity` | `agent-runtime` with `chat-gateway` projection handoff | `module_feature_slice` / `projection_only` | Implemented packet: [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md). |
| `artifact_selected_agent_grant_boundary_cli_summary` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Implemented packet: [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md); preserves selected-agent grant-boundary evidence while keeping `toolGrantPolicyDecision = not_selected`. |
| `artifact_selected_agent_grant_policy` | `agent-runtime` | `module_feature_slice` | Implemented packet: [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md); closes the P2 `tool grant policy` target only for selected-agent skill grant narrowing while candidate refs, public contracts, assistant hook execution, lifecycle/A2A, provider tools, MCP execution, route ownership, and route meaning stay closed. |
| `artifact_skill_package_driver_diagnostic` | `agent-runtime` with `chat-gateway` handoff projection | `module_feature_slice` / `projection_only` | Implemented packet: [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md); closes the P2 `driver-facing diagnostics` target only for count-only internal visibility while grants, hooks, policy, lifecycle, A2A, and public payload stay closed. |
| `artifact_skill_package_planning_decision` | `agent-runtime` | `module_feature_slice` / `projection_only` | Implemented packet: [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md); closes the P2 `planning-decision behavior beyond continuity` target only for canonical loop-architecture skill package evidence while grants, hooks, runtime policy, gateway readiness/routing, lifecycle, A2A, driver ref exposure, and public payload stay closed. |
| `artifact_skill_package_runtime_preparation_readiness_condition` | `agent-runtime` | `module_feature_slice` | Implemented packet: [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md); closes the P2 `runtime preparation behavior` target only for advisory readiness condition evidence while grants, hooks, stronger runtime policy, route meaning, lifecycle, A2A, and public payload stay closed. |
| `artifact_skill_package_runtime_preparation_policy_input` | `agent-runtime` | `module_feature_slice` | Implemented packet: [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md); closes the P2 stronger runtime-preparation policy-input scenario only for structured `policyInputs` while permission approval/denial, extension execution, stronger runtime policy beyond review-required package decisions, route meaning, lifecycle, A2A, and public payload stay closed. |
| `artifact_runtime_policy_enforcement_evidence` | `harness-plan-workflow` / patch loop | `needs_patch_evidence` | Completed patch evidence task: [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md); produced the filled intake for the review-required runtime preparation package decision. |
| `artifact_runtime_policy_enforcement` | `agent-runtime` | `module_feature_slice` | Implemented packet: [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md); closes the P2 runtime policy enforcement target only for review-required package decisions from `readiness_review_required` policy inputs while public payload, route behavior, external invocation, and runtime collaboration stay closed. |
| `artifact_skill_package_readiness_summary` | `chat-gateway` | `module_feature_slice` / `projection_only` | Implemented packet: [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md); closes the P2 `artifact readiness` target only for internal prompt-run readiness summary while grants, hooks, runtime policy, route meaning, lifecycle, A2A, and public payload stay closed. |
| `websocket_parity` | `chat-gateway` / patch loop | `projection_only` for code-level boundary; `needs_patch_evidence` for live socket scenario | Current packet: [Websocket Parity Slice](./websocket-parity-slice.md). |
| `downstream_websocket_parity` | `chat-gateway` / patch loop | `needs_patch_evidence` | Follow-up packet: [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md). |
| `downstream_websocket_parity_event_envelope_evidence` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md). |
| `downstream_websocket_parity_socket_capture_evidence` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md). |
| `downstream_websocket_parity_socket_evidence_runner` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Downstream Websocket Parity Socket Evidence Runner Slice](./downstream-websocket-parity-socket-evidence-runner-slice.md). |
| `downstream_websocket_parity_evidence_comparison_runner` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md); shared replay evidence can be generated from either a fixture or value-free stored live evidence summaries, and source-bound replays now carry `expectedBehaviorDecisionGate`. |
| `downstream_websocket_parity_production_evidence` | `chat-gateway` / patch loop | `needs_patch_evidence` | Open patch evidence task: [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md); live-evidence-derived replay is selected as triage evidence, while source-bound classifier acceptance remains the current safe result before direct/repeated evidence. |
| `downstream_websocket_parity_live_derived_replay_regression` | `chat-gateway` / patch loop | `patch_owned_drift` / `needs_patch_evidence` | Current packet: [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md); generated comparison/intake carries `expectedBehaviorDecisionGate`, whose default is to defer product publication changes until direct or repeated evidence exists. |
| `downstream_websocket_parity_source_bound_replay_classifier` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Implemented packet: [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md); source-bound replay keeps raw `patch_owned_drift` evidence but exposes `decisionClassification = source_bound_replay_decision_required`, making classifier acceptance the current P3 result before product patch selection. |
| `a2a_runtime_behavior` | `agent-runtime` | `runtime_lifecycle_hardening` | Follow-up packet: [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md). |
| `a2a_runtime_policy_cli_evidence_summary` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md). |
| `a2a_runtime_policy_hardening_intake` | `chat-gateway` | `projection_only` / `needs_patch_evidence` | Current packet: [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md). |
| `a2a_lifecycle_hardening_decision_classifier` | `chat-gateway` | `projection_only` / `runtime_lifecycle_hardening` | Implemented packet: [A2A Lifecycle Hardening Decision Classifier Slice](./a2a-lifecycle-hardening-decision-classifier-slice.md); policy-present evidence emits `decisionClassification = lifecycle_hardening_decision_required` before hardening proposal work can open. |
| `a2a_runtime_lifecycle_hardening_evidence` | `harness-plan-workflow` / hardening lane | `runtime_lifecycle_hardening` / `needs_patch_evidence` | Open hardening evidence task: [A2A Runtime Lifecycle Hardening Evidence Task](./a2a-runtime-lifecycle-hardening-evidence-task.md). |
| `a2a_cli_evidence_summary_decision` | `harness-plan-workflow` | `support_only` | Consumed non-owner decision packet: [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md); selected count-only `chat-gateway` CLI evidence projection for internal `agent-runtime` lifecycle traces and was completed by [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md). It is no longer an active continuation and does not open runtime A2A behavior. |
| `a2a_reviewer_lifecycle_cli_evidence_summary` | `chat-gateway` | `module_feature_slice` / `projection_only` | Implemented packet: [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md); summarizes internal `a2a_reviewer_lifecycle` traces in CLI evidence as count-only diagnostics while runtime A2A, raw detail, public payloads, route behavior, and grants remain closed. |
| `a2a_reviewer_worker_synthesis_cli_evidence_summary` | `chat-gateway` | `module_feature_slice` / `projection_only` | Implemented packet: [A2A Reviewer Worker Synthesis CLI Evidence Summary Slice](./a2a-reviewer-worker-synthesis-cli-evidence-summary-slice.md); summarizes internal `a2a_reviewer_worker_synthesis` traces in CLI evidence as count/status diagnostics while raw reviewer detail, runtime A2A, public payloads, route behavior, and grants remain closed. |
| `a2a_worker_budget_stronger_target` | `agent-runtime` / hardening lane | `runtime_lifecycle_hardening` | Current packet: [A2A Worker Budget Stronger Target Slice](./a2a-worker-budget-stronger-target-slice.md); selects exactly one P4 stronger target, validates deterministic worker-budget stop and `local_phase_execution` rollback, and keeps all other stronger P4 behavior closed. |
| `a2a_rollback_stronger_target` | `agent-runtime` / hardening lane | `runtime_lifecycle_hardening` | Validated packet: [A2A Rollback Stronger Target Slice](./a2a-rollback-stronger-target-slice.md); records `validated_existing_rollback_stop` after the filled intake, focused lifecycle/boundary/driver/synthesis tests, typecheck, and link check passed. All other stronger P4 behavior remains closed. |
| `select_remaining_feature_promotion_target` | `harness-plan-workflow` | `support_only` / `needs_patch_evidence` | Follow-up packet: [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md). |

## Next Action

Use this plan as the intake template for future harness feature slices, and use the current-state document as the live queue for accepted packets and patch evidence.

Current state:

- [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md)

Current packets:

- [Artifact Component Projection Slice](./artifact-component-projection-slice.md)
- [Websocket Parity Slice](./websocket-parity-slice.md)
- [Route Workflow Expectation Slice](./route-workflow-expectation-slice.md)
- [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md)
- [Harness Plan Packet Shape Checker Slice](./harness-plan-packet-shape-checker-slice.md)
- [Harness Next Action Report Slice](./harness-next-action-report-slice.md)
- [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md)
- [Trace Payload Contract Boundary Slice](./trace-payload-contract-boundary-slice.md)
- [Runtime Phase Requirement Trace Projection Slice](./runtime-phase-requirement-trace-projection-slice.md)
- [Runtime Phase Requirement CLI Evidence Summary Slice](./runtime-phase-requirement-cli-evidence-summary-slice.md)
- [Runtime Phase Requirement Handoff Preservation Slice](./runtime-phase-requirement-handoff-preservation-slice.md)
- [Phase Requirement Promotion Intake Slice](./phase-requirement-promotion-intake-slice.md)
- [Runtime Phase Requirement Output Gap Decision Classifier Slice](./runtime-phase-requirement-output-gap-decision-classifier-slice.md)
- [Chat Prompt CLI Failure Evidence Capture Slice](./chat-prompt-cli-failure-evidence-capture-slice.md)
- [Chat Gateway Business Framework Plan Evidence Task](./chat-gateway-business-framework-plan-evidence-task.md)
- [Chat Gateway Route Workflow Trace Publisher Boundary Slice](./chat-gateway-route-workflow-trace-publisher-boundary-slice.md)
- [Runtime Phase Requirement Consumption Follow-Up](./runtime-phase-requirement-consumption-follow-up.md)
- [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md)
- [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md)
- [Dynamic Workflow Driver Diagnostic Slice](./dynamic-workflow-driver-diagnostic-slice.md)
- [Artifact Component Promotion Follow-Up](./artifact-component-promotion-follow-up.md)
- [Artifact Policy Manifest Diagnostic Slice](./artifact-policy-manifest-diagnostic-slice.md)
- [Artifact Manifest CLI Evidence Summary Slice](./artifact-manifest-cli-evidence-summary-slice.md)
- [Artifact Manifest Promotion Intake Slice](./artifact-manifest-promotion-intake-slice.md)
- [Artifact Behavior Target Decision Classifier Slice](./artifact-behavior-target-decision-classifier-slice.md)
- [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md)
- [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md)
- [Artifact Skill Package Dynamic Workflow Continuity Slice](./artifact-skill-package-dynamic-workflow-continuity-slice.md)
- [Artifact Selected-Agent Grant Boundary CLI Summary Slice](./artifact-selected-agent-grant-boundary-cli-summary-slice.md)
- [Artifact Selected-Agent Grant Policy Slice](./artifact-selected-agent-grant-policy-slice.md)
- [Artifact Skill Package Driver Diagnostic Slice](./artifact-skill-package-driver-diagnostic-slice.md)
- [Artifact Runtime Policy Enforcement Evidence Task](./artifact-runtime-policy-enforcement-evidence-task.md)
- [Artifact Runtime Policy Enforcement Slice](./artifact-runtime-policy-enforcement-slice.md)
- [Artifact Skill Package Planning Decision Slice](./artifact-skill-package-planning-decision-slice.md)
- [Artifact Skill Package Runtime Preparation Readiness Condition Slice](./artifact-skill-package-runtime-preparation-readiness-condition-slice.md)
- [Artifact Skill Package Runtime Preparation Policy Input Slice](./artifact-skill-package-runtime-preparation-policy-input-slice.md)
- [Artifact Skill Package Readiness Summary Slice](./artifact-skill-package-readiness-summary-slice.md)
- [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md)
- [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md)
- [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md)
- [Downstream Websocket Parity Socket Evidence Runner Slice](./downstream-websocket-parity-socket-evidence-runner-slice.md)
- [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md)
- [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md)
- [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md)
- [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md)
- [A2A Runtime Behavior Hardening Follow-Up](./a2a-runtime-behavior-hardening-follow-up.md)
- [A2A Runtime Policy CLI Evidence Summary Slice](./a2a-runtime-policy-cli-evidence-summary-slice.md)
- [A2A Runtime Policy Hardening Intake Slice](./a2a-runtime-policy-hardening-intake-slice.md)
- [A2A Lifecycle Hardening Decision Classifier Slice](./a2a-lifecycle-hardening-decision-classifier-slice.md)
- [A2A Runtime Lifecycle Hardening Evidence Task](./a2a-runtime-lifecycle-hardening-evidence-task.md)
- [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md)
- [A2A Reviewer Lifecycle CLI Evidence Summary Slice](./a2a-reviewer-lifecycle-cli-evidence-summary-slice.md)
- [A2A Reviewer Worker Synthesis CLI Evidence Summary Slice](./a2a-reviewer-worker-synthesis-cli-evidence-summary-slice.md)
- [A2A Worker Budget Stronger Target Slice](./a2a-worker-budget-stronger-target-slice.md)
- [A2A Rollback Stronger Target Slice](./a2a-rollback-stronger-target-slice.md)
- [Harness Next Feature Evidence Review](./harness-next-feature-evidence-review.md)
- [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md)

Current selected next work:

There is no open module-owned TypeScript implementation slice and no active decision/evidence/hardening packet. The latest selected P4 packet, [A2A Rollback Stronger Target Slice](./a2a-rollback-stronger-target-slice.md), is now historical evidence validated as `validated_existing_rollback_stop`; the filled intake and focused `agent-runtime` rollback tests passed, so no rollback product code is open. The controlling report state is `New Evidence Required`: select one different P2 target/new scenario, one concrete P3/P4 evidence lane, one explicit public contract gate, or keep the validated safe defer.

The current queue has completed the first local evidence review and implemented the first selected promotion target, [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md). P1 trace projection, gateway handoff preservation, CLI evidence summary, intake drafting, dynamic workflow planning evidence, and dynamic workflow driver diagnostic visibility are implemented. P2 artifact policy manifest, CLI evidence diagnostics, intake drafting, skill package dynamic workflow/capability continuity, selected-agent grant-boundary CLI summary, selected-agent grant narrowing, count-only skill package driver diagnostics, canonical loop-skill planning evidence, advisory runtime preparation readiness conditions, structured runtime preparation policy input, review-required package decisions, and internal gateway artifact-readiness summary are implemented. P3 event-envelope, socket-capture, stored evidence comparison runner with validator-ready `promotionIntakeDraft`, live-derived replay regression packet, source-bound classifier acceptance, paired direct evidence, and current safe defer are implemented. P4 runtime policy CLI evidence summary, hardening-intake drafting, lifecycle/boundary/scheduler/preflight policies, bounded local worker driver, report-only synthesis policy, internal synthesis trace projection, count-only CLI synthesis evidence summary, and current safe defer are implemented.

Use [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md) only as historical post-inspection evidence unless the next-action report lists it as an active decision packet. A new implementation may open only after a later intake selects one concrete feature, patch, or hardening target:

```text
workItemId: new_evidence_required
ownerModule: harness-plan-workflow
classification: no_active_work_item
sourcePacket: harness_next_action_report
selectedPattern: none until a new target/scenario is selected
communicationMode: none for implementation; read-only evidence lanes only when a concrete evidence question is selected
goal: select one different P2 target/new scenario, one concrete P3/P4 evidence lane, one public contract gate, or keep the validated safe defer
```

Do not add new tests until the selected feature names the functionality being added. If no promotion target can fill the post-inspection gate, ask only a targeted missing-field question, keep safe defer, or stop the repeated no-progress loop.

Operational command sequence:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --bare --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json
node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --content "<scenario prompt>" --provider "<provider-id>" --model "<model-id>" --workspace "<workspace path>" --scenario "<scenario-id>" --patch-run-id "<run-id>-socket" --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json --json
```

Use the `Priority Gate Status` from the report and guidance output as the live stop/go decision, and use `validate-listed-drafts` before trusting any previously listed validated ask/defer/evidence draft. A candidate may open implementation only after the intake can name one owner module, one changed TypeScript artifact, one TypeScript handoff target, one execution flow binding, one acceptance scenario, runtime/public impact, and focused validation. Otherwise, keep the candidate as evidence capture, patch scenario, hardening proposal, targeted question, or reject/defer.
Run `socket-evidence-cli.js` only when P3 downstream websocket parity is selected and the same scenario already has CLI evidence to compare. Treat the emitted JSON as patch evidence; do not use this command as approval to change public socket payloads or prompt-run runtime behavior.

Runner-generated intake drafts must preserve the matching value-free evidence signal so the next loop can see which observation produced the decision:

| Runner | Required Signal |
|---|---|
| `phase-requirement-promotion-intake.js` | `phase requirement evidence signal:` |
| `artifact-manifest-promotion-intake.js` | `artifact material evidence signal:` and `runtime grant source evidence signal:` when `runtimeGrantSourceSummary` is present. |
| `prompt-run-event-envelope-evidence-comparator.js` | `event envelope comparison signal:` |
| `a2a-runtime-policy-hardening-intake.js` | `a2a policy evidence signal:` and `lifecycleControlBoundary`. |

`runtime grant source evidence signal:` is report-only. It keeps selected-agent grant-boundary evidence visible for a later policy slice while `toolGrantPolicyDecision = not_selected` keeps tool grants closed.

`lifecycleControlBoundary` is report-only. It keeps A2A policy/interruption evidence visible while `runtimePermission=not_selected` or `fallback=local_phase_execution` keeps runtime A2A execution closed.
