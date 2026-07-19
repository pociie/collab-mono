# Harness Next Feature Evidence Review

## Purpose

Use this review after the harness feature queue looks active but no module-owned functionality is actually being added.

This document records the evidence search for the current harness situation and prevents the loop from repeating low-value boundary checks. It answers:

- which agent architecture pattern should be used when feature evidence is weak;
- which local evidence must be inspected before asking the user;
- which candidate features are already covered, deferred, or blocked by missing evidence;
- what information is needed before the next code feature can be implemented.

## Selected Agent Architecture Pattern

| Decision | Selected Pattern | Reason |
|---|---|---|
| Primary pattern | `fan_out_fan_in` | The same feature candidate must be reviewed through module ownership, business flow, runtime policy, artifact/resource, patch evidence, and validation perspectives before implementation. |
| Nested pattern | `expert_pool` | Each perspective has a different source surface and should produce bounded evidence instead of one mixed judgement. |
| Validation pattern | `generator_validator` | After synthesis, the proposed feature slice must pass the meaningful feature gate before code or tests are added. |
| Communication mode | `local_phase_execution` | The current evidence can be collected in one execution context. A2A execution would add lifecycle, cost, budget, stop-condition, rollback, and tool-boundary risk without improving this planning decision. |
| A2A decision | rejected for this discovery round | A2A remains policy evidence only until lifecycle hardening is accepted. |

This pattern is the current source of truth for insufficient feature evidence:

```text
candidate feature
  -> fan_out_fan_in evidence review
  -> expert_pool perspective outputs
  -> evidence triangulation on one changed artifact
  -> local synthesis
  -> generator_validator meaningful feature gate
  -> one selected feature slice, patch evidence task, support-only task, or targeted user questions
```

Implementation starts only when at least three evidence perspectives agree on the same changed artifact and the owner, scenario, runtime/public impact, and validation scope are named.

## Evidence Inputs Inspected

| Perspective | Local Evidence | Finding |
|---|---|---|
| Module owner | `core-domain/conversation`, `apps/components/generic-sub-domain/chat-gateway`, `core-domain/agent-runtime` | Route meaning, prompt-run mediation, and runtime policy are already separated by module boundaries. |
| Business flow | [Chat AI Response Flow Reference](./chat-ai-response-flow-reference.md), prompt-run submission workflow | The current flow can carry route workflow expectation through opening readiness, collaboration readiness, execution handoff, and diagnostic trace. |
| Runtime policy | `core-domain/agent-runtime/read-model.ts`, runtime preparation inputs | Phase requirement snapshots are report-only; runtime preparation preserves them for trace projection and CLI evidence, but direct behavior consumption still needs an accepted output gap. |
| Resource/artifact | `harness-phase-contract / harness-engineering`, `resources/artifacts`, [Artifact Component Projection Slice](./artifact-component-projection-slice.md) | Vocabularies and packages are evidence refs, not executable runtime commands. |
| Patch evidence | [Websocket Parity Slice](./websocket-parity-slice.md), [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md), patch/scenario docs | Socket/CLI parity is patch evidence unless a production-like runtime scenario exposes a stable feature gap and the runner writes a validated `promotionIntakeDraft`. |
| Validation | Existing focused tests around route expectation, opening readiness, runtime phase snapshots, publication boundaries | New tests are justified only after a changed artifact or proven regression exists. |

## Current Candidate Review

| Candidate | Owner | Changed Artifact Candidate | Accepted Evidence | Decision |
|---|---|---|---|---|
| `structured_route_workflow_expectation_refresh` | `chat-gateway` | `PromptRunRouteCollaborationReadiness`, `PromptRunSubmissionWorkflow`, `RoutedPromptRequest.routeContract()` | Structured route readiness can replace the routed prompt after opening readiness. Gateway handoff and diagnostic trace must describe the final route while preserving workflow refs/findings. | selected implementation slice: [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md). |
| `harness_plan_packet_shape_checker` | `harness-phase-contract / harness-engineering` | `artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py` | Link checks do not prove packets have required workflow sections, responsibility fields, or current-state/index synchronization. | selected support slice: [Harness Plan Packet Shape Checker Slice](./harness-plan-packet-shape-checker-slice.md). |
| `prompt_run_workflow_context_handoff` | `chat-gateway` | none selected yet | `PromptRunWorkflowContext` is prepared in opening readiness, preserved in `PromptRunOpeningSnapshot`, projected into `PromptRunRouteWorkflowExpectation`, passed through route collaboration and route execution handoff, and published as nested diagnostic trace material. | covered baseline; do not add code unless workflow refs must affect a new behavior. |
| `route_workflow_expectation_single_source` | `conversation` with `chat-gateway` projection | none selected now | Conversation owns route meaning; gateway owns compatibility projection and diagnostic handoff. Existing packet records source-only divergence. | accepted projection baseline; no implementation slice without drift or dependency-boundary decision. |
| `runtime_phase_requirement_consumption` | `agent-runtime` | possible future compatibility input to runtime preparation | `AgentRuntimePhaseRequirementSnapshot` exists as report-only/read-model material; trace projection, gateway handoff preservation, CLI evidence summary, and trace-present/absent intake drafting are implemented; local trace-present evidence validates as `ask_user_for_decision`. | needs accepted runtime output gap, changed `agent-runtime` artifact, runtime impact, and validation before direct behavior code. |
| `artifact_component_promotion` | `agent-runtime` plus resource/artifact support lane | possible future artifact-to-runtime policy or compatibility input | Artifact vocabulary, examples, route expectation, runtime artifact readiness, approved-bundle routing context, artifact override trace, phase snapshots, and `skill_packages` CLI runtime manifest evidence exist, but package refs remain advisory. | support/report-only baseline; promotion needs `skill_packages` behavior target, owner, execution flow, impact, conflict rule, and validation. |
| `a2a_runtime_behavior` | `agent-runtime` | possible future lifecycle hardening proposal | Collaboration policy can represent A2A eligibility/rejection as evidence. Runtime A2A execution lacks lifecycle, budget, aggregation, stop-condition, rollback, and tool-boundary controls. | rejected for execution; hardening only after repeated scenario evidence. |
| `downstream_websocket_parity` | `chat-gateway` / patch loop | patch scenario fixture, live capture, comparison report, or validated intake draft | Socket and CLI share the `SubmitPrompt` boundary. Event-envelope comparison, socket capture, and stored evidence comparison runner exist, but downstream runtime parity is not proven or disproven without a production-like provider/model/workspace run. | patch evidence task only, not feature development. |
| `select_remaining_feature_promotion_target` | `harness-plan-workflow` | [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md) | Local evidence review confirms remaining candidates do not satisfy the three-perspective agreement rule for implementation. | targeted user decision required before next code slice. |

## Evidence To Find Before Implementation

When feature evidence is weak, collect these in order. Ask the user only for items that cannot be resolved locally.

| Information Needed | Search Locally First | User Question If Still Missing |
|---|---|---|
| Capability | Existing feature packets, route/runtime/read-model types, current-state queue | What new capability should become possible after this feature? |
| Acceptance scenario | Prompt-run workflows, route scenarios, patch captures, focused tests | Which concrete prompt-run, route, runtime, or artifact scenario fails today or cannot be represented today? |
| Owner module | Module responsibility contract, source anchors, imports/consumers | Which module should own the changed contract if the boundary is intentionally changing? |
| Changed artifact | Type, read model, port, projection, policy, checker, script, or artifact package | Which artifact should change: route contract, gateway handoff, runtime preparation input, phase snapshot, artifact vocabulary, or patch scenario? |
| TypeScript handoff target | `conversation`, `chat-gateway`, `agent-runtime` source surfaces and consumers | Which TypeScript module surface should own and consume the next feature slice? |
| Execution flow binding | Prompt-run opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, collaboration policy selection | Which existing execution flow will consume the changed TypeScript artifact? |
| Runtime impact | Runtime preparation inputs, phase requirement read models, A2A policy, lifecycle guardrails | Should the feature remain report-only, affect runtime preparation, affect driver behavior, or wait for lifecycle hardening? |
| Public surface impact | Socket publisher, CLI reader, trace payload boundary packet | Is a public socket payload change intended, or must route/workflow material remain diagnostic only? |
| Resource promotion | Harness vocabulary, examples, artifact packages, checker scripts | Which resource or artifact material is allowed to influence runtime behavior, and which must stay advisory? |
| TypeScript test scope | Existing focused tests around the changed TypeScript artifact | What newly added TypeScript behavior or proven regression should a new test protect? |

## Current Synthesis

The current local evidence does not justify adding another boundary test or a speculative runtime field.

Accepted conclusions:

- `structured_route_workflow_expectation_refresh` is the first concrete code slice selected from this discovery pass because structured routing can change the final route after opening readiness.
- `harness_plan_packet_shape_checker` is the first support-lane checker slice selected from this discovery pass because packet shape and current-state synchronization are required before future feature slices can be trusted.
- `select_remaining_feature_promotion_target` is recorded as a follow-up decision packet because remaining candidates need targeted user/scenario evidence before another code slice can open.
- `PromptRunWorkflowContext` is already carried as gateway-owned opening readiness material and projected into route workflow expectation.
- `RouteWorkflowExpectation` is already the cross-module compatibility baseline, with conversation owning route meaning and gateway owning the handoff projection.
- `RuntimePhaseRequirement` remains report-only; trace projection and handoff preservation are implemented, and trace-present evidence now asks for a runtime output gap before any direct behavior promotion.
- Artifact vocabulary and package refs remain support/report-only until a specific promotion target is named; approved runtime artifact bundles already feed routing context and artifact override trace.
- A2A runtime behavior remains rejected until lifecycle hardening evidence exists.
- Websocket parity remains patch evidence unless a live downstream runtime scenario proves a stable drift and the comparison runner produces a validated `promotionIntakeDraft`.

Rejected conclusions:

- Do not add tests for unchanged socket/CLI boundaries.
- Do not make `chat-gateway` invent runtime phase requirement consumption.
- Do not make `harness-phase-contract / harness-engineering` vocabulary act as hidden runtime policy.
- Do not promote A2A execution through a normal feature slice.
- Do not widen public socket payloads without `public_contract_gate`.

## Recommended Next Decision

Open code implementation only after one of these decisions is made. Follow the priority order first, but allow a lower-priority item to proceed when it is the first candidate with complete evidence.

| Priority | Option | Required Decision | Likely Owner | First Changed Artifact |
|---|---|---|---|---|
| Baseline exception | Workflow context activation | Workflow refs/findings should affect a specific diagnostic, handoff, or route execution behavior beyond current projection. This is not part of the remaining priority queue unless new behavior is named. | `chat-gateway` | gateway projection, handoff snapshot, or diagnostic trace logic |
| P1 | Runtime phase requirement promotion | Phase requirement evidence should alter a named runtime output beyond current report-only trace visibility, such as manifest assembly, guardrail decision, confidence decision, dynamic workflow plan, handoff package, or driver-facing diagnostic. | `agent-runtime` | selected runtime preparation output artifact after the output gap is accepted |
| P2 | Artifact promotion | `skill_packages` dynamic workflow/capability continuity is implemented; any further promotion must influence a named runtime readiness, runtime policy, planning-decision behavior beyond continuity, tool/hook, or driver-facing behavior under an accepted policy. | `agent-runtime` plus support lane | artifact integration policy, runtime artifact readiness compatibility path, planning-decision contract, or tool/hook/driver policy |
| P3 | Downstream parity regression | A production-like socket scenario proves CLI/socket downstream runtime drift and validates `promotionIntakeDraft` through the comparison runner. | `chat-gateway` / patch loop | patch scenario fixture, comparison report, generated intake draft, and focused regression |
| P4 | A2A hardening | Local phase execution is repeatedly insufficient and lifecycle, budget, aggregation, stop-condition, rollback, and tool-boundary controls are accepted. | `agent-runtime` | lifecycle hardening proposal, not normal feature code |

When applying this order, capture these extra inputs before code:

- Evidence source: local fixture, CLI diagnostic, socket capture, comparison runner output, repeated runtime failure, or user-provided scenario.
- Changed consumer: the exact TypeScript flow that will consume the new artifact.
- Impact level: report-only, runtime preparation, driver-facing behavior, public surface, or lifecycle.
- Test reason: new behavior or validated regression only.
- Compatibility: whether existing traces, CLI evidence, and socket payload consumers remain valid.

If none of these decisions can be made from local evidence, ask the user the targeted questions below.

## Targeted Questions For Missing Evidence

1. Which remaining capability should be promoted first by evidence: runtime phase requirement consumption, artifact promotion, downstream websocket parity regression, or A2A hardening? Workflow context activation is already covered unless refs/findings must drive a named new behavior.
2. What concrete scenario should fail or be impossible today and pass after that capability is added?
3. Which TypeScript module surface should own and consume the next slice: `conversation`, `chat-gateway`, or `agent-runtime`?
4. Which existing flow should consume the changed TypeScript artifact: prompt opening, route collaboration, route execution handoff, submission trace, runtime preparation, artifact readiness, phase requirement aggregation, or collaboration policy selection?
5. Should the selected capability remain diagnostic/report-only, affect runtime preparation, affect driver behavior, or wait for lifecycle hardening?
6. For runtime phase requirement promotion, which phase requirement evidence is missing from the current runtime preparation output?
7. For artifact promotion, which specific artifact material should influence runtime behavior beyond the current approved-bundle routing context and artifact override trace?

## Validation Policy

This review is documentation-only.

Validation:

- run link checks for harness planning documents;
- do not add product tests;
- add focused tests only after a selected slice changes a type, read model, port, projection, policy, compatibility input, checker, script, or fixes a proven regression.

## Next Action

Use this review as the handoff from evidence discovery to feature selection.

The first selected implementation slice is complete:

- [Structured Route Workflow Expectation Refresh Slice](./structured-route-workflow-expectation-refresh-slice.md)
- [Harness Plan Packet Shape Checker Slice](./harness-plan-packet-shape-checker-slice.md)

The remaining promotion decision is recorded in:

- [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md)

The current queue should not open code until the selected option names:

- one owner module;
- one changed TypeScript artifact;
- one TypeScript handoff target in `conversation`, `chat-gateway`, or `agent-runtime`;
- one execution flow binding that consumes the changed artifact;
- one acceptance scenario;
- one runtime/public-surface impact;
- one validation command tied to changed functionality.
