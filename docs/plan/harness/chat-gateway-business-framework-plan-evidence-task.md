# Chat Gateway Business Framework Plan Evidence Task

## Purpose

Open a focused evidence task that runs the `resources/plan/chat-gateway/` plan bundle through the current harness loop before choosing another product feature.

This task corrects an important framing issue: the Loop/Phase and `loop-architecture` material must not be treated as an external work operating framework for the current Codex task. In this context it is a framework contract that `apps/components/generic-sub-domain/chat-gateway/` business logic may depend on, project, or mediate when a module-owned slice proves the need.

The goal is to determine whether existing `chat-gateway` plan documents describe a real business-logic dependency or gap in the application flow, using non-harness plan evidence from `resources/plan/` and source anchors from `apps/components/generic-sub-domain/chat-gateway/`. This task does not authorize product code by itself.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `chat_gateway_business_framework_plan_evidence` |
| `promotionDecision` | `open_patch_evidence_task` |
| `taskState` | `completed / repeat_stop` |
| `ownerModule` | `harness-plan-workflow` for evidence synthesis; any later product slice must be owned by `chat-gateway`, `conversation`, or `agent-runtime`. |
| `changedArtifact` | This evidence task document plus a future evidence report under `docs/plan/harness/work/` if execution produces findings. No product artifact changes are selected by this packet. |
| `typescriptHandoffTarget` | Candidate target only: `apps/components/generic-sub-domain/chat-gateway` prompt-run mediation, readiness collaborator, route handoff projection, diagnostic trace, CLI/socket mediation, or interruption projection. |
| `moduleExecutionFlowBinding` | `resources/plan/chat-gateway/*` plan claims -> actual `apps/components/generic-sub-domain/chat-gateway` source anchors -> cross-module contracts in `conversation` and `agent-runtime` -> one synthesized decision: documentation correction, patch evidence scenario, targeted question, or module-owned TypeScript slice. |
| `acceptanceScenario` | Given the current `chat-gateway` plan bundle, when it is mapped to actual `apps/components/generic-sub-domain/chat-gateway` business logic and cross-module plan evidence, each claimed framework dependency is classified as already implemented, documentation-only, missing source anchor, patch evidence needed, or a bounded TypeScript slice candidate. |
| `runtimeImpact` | `none` for this task. Runtime impact can only be selected by a later module-owned packet. |
| `publicSurfaceImpact` | `none` |
| `patchEvidencePlan` | Inspect non-harness plan documents in parallel, bind each claim to source anchors and owner boundaries, then synthesize one evidence report that names any real gap, missing evidence, or safe defer. |
| `typescriptTestScope` | No product tests for this evidence task. Tests are justified only if a later slice changes `chat-gateway`, `conversation`, or `agent-runtime` TypeScript behavior. |
| `validationCommands` | Plan packet checker, loop link checker for this document, source-anchor `rg` checks, and focused package tests only after a future code slice is selected. |
| `nextPacket` | If the evidence names one owner, changed TypeScript artifact, flow, scenario, impact, conflict rule, and validation, open that module-owned slice. Otherwise record documentation correction, concrete patch scenario, or targeted user question. |

## Non-Owner Rules

| Boundary | Rule |
|---|---|
| Harness documents | May coordinate evidence and classify findings, but must not become the business framework or runtime configuration store. |
| `loop-architecture` | Provides reusable framework contracts, skills, and package evidence that a module may project. It is not an instruction to lengthen the current planning loop or run every gate. |
| `chat-gateway` | Owns prompt-run mediation, gateway readiness/projection, CLI/socket mediation, and diagnostic trace. It must not recalculate `conversation` route meaning or approve `agent-runtime` tool grants/hooks. |
| `conversation` | Owns route meaning and coordination meaning. Its plans can explain what `chat-gateway` consumes, but cannot publish gateway socket payloads. |
| `agent-runtime` | Owns runtime preparation, policy, manifest, guardrails, driver behavior, lifecycle, and A2A runtime behavior. Gateway evidence cannot silently change these. |
| Personal/team artifact overlays | May inform workflow planning or local package availability, but cannot override module ownership, policy, tool grants, hook loading, lifecycle, or public payload boundaries. |

## Current Status

The first business-framework evidence pass is complete. The next product feature should not be selected by assuming a missing capability, and this broad evidence pass should not be repeated unless a new non-harness plan claim names a concrete source-boundary gap, patch scenario, or targeted question.

Product code and product runtime code remain closed for this task. The evidence pass may only classify findings and prepare the next decision; implementation requires a later module-owned TypeScript packet with owner, changed artifact, flow, scenario, impact, conflict rule, and validation.

Known local facts:

| Observation | Meaning |
|---|---|
| `resources/plan/chat-gateway/` contains responsibility, collaboration, composition, root consolidation, and prompt-run submission plans. | These are the primary plan claims for this task. |
| `apps/components/generic-sub-domain/chat-gateway/` exists as the current application surface. | Source anchors must use this path. |
| `apps/components/generic-sub-domain/chat-gateway/` is the local application surface. | `resources/plan/chat-gateway/*` source anchors were corrected from the stale `apps/services/chat-gateway` path to the current component path during this evidence pass. |
| P1/P2 planning and diagnostic slices already exist. | Do not reopen phase requirement planning, `skill_packages` continuity, count-only diagnostics, or canonical loop-skill planning evidence unless a new scenario selects a different behavior target. |

Execution result on 2026-07-11: source-anchor review found one bounded `chat-gateway` boundary drift. `PromptRunSubmissionWorkflow` directly emitted `chat_trace_event` from application code even though the gateway plan bundle requires socket event names and payload envelopes to remain outbound publisher responsibilities. [Chat Gateway Route Workflow Trace Publisher Boundary Slice](./chat-gateway-route-workflow-trace-publisher-boundary-slice.md) implements the correction by routing the diagnostic through `TraceEventPublisher`.

Follow-up evidence result on 2026-07-11: the remaining source-boundary checks found no additional product-code gap for the inspected plan claims. The stale `apps/services/chat-gateway` anchors in `resources/plan/chat-gateway/*` were corrected to `apps/components/generic-sub-domain/chat-gateway/*` so future evidence runs inspect the current source tree.

Repeat-stop state: this packet is no longer the selected active work item. It remains as the evidence record for the completed pass and as the template for a future targeted pass only when new evidence names one of:

- a new source-boundary gap in `apps/components/generic-sub-domain/chat-gateway`;
- a direct patch scenario with comparable evidence;
- a targeted user/project decision that cannot be inferred locally;
- a bounded module-owned TypeScript slice candidate with owner, artifact, flow, scenario, impact, conflict rule, and validation.

## Non-Harness Plan Inputs

Use non-harness plan documents first so the evidence task is not self-referential.

| Evidence Lane | Primary Inputs | Question |
|---|---|---|
| `chat-gateway` plan lane | `resources/plan/chat-gateway/chat-gateway-responsibility-boundary.md`, `chat-gateway-domain-collaboration-interface-draft.md`, `prompt-run-root-consolidation-model-plan.md`, `prompt-run-submission-collaboration-refactor-plan.md`, `chat-gateway-composition-factory-migration-plan.md` | What business framework dependency or prompt-run gap do the gateway plans actually claim? |
| `conversation` boundary lane | `resources/plan/conversation/conversation-responsibility-boundary.md`, `conversation-domain-collaboration-interface-draft.md`, `agent-workflow-routing-plan.md`, `subagent-coordination-control-plane.md` | Which route meaning or coordination evidence must remain conversation-owned while gateway projects it? |
| `agent-runtime` boundary lane | `resources/plan/agent-runtime/agent-runtime-responsibility-boundary.md`, `agent-runtime-domain-collaboration-interface-draft.md`, `evidence-based-dynamic-workflow-planner.md`, `runtime-execution-driver-refactor.md` | Which framework or runtime behavior is runtime-owned rather than gateway-owned? |
| context/e2e lane | `resources/plan/context/context-engineering*.md`, `resources/plan/e2e/conversation-route-contract-e2e-plan.md` | What context sufficiency, budget, or route-contract evidence should be checked before a gateway feature opens? |
| refactor lane | `resources/plan/refactor/*.md` | Which recurring refactor-agent or domain collaboration patterns can be reused without becoming runtime configuration? |

## Phase Architecture Decision

Use `fan_out_fan_in` with a nested `expert_pool` for this evidence task.

Reasoning:

- The evidence surfaces are independent enough to inspect in parallel: gateway plans, conversation boundary, agent-runtime boundary, context/e2e evidence, source anchors, and validation scope.
- The output must still be synthesized by one owner so parallel review does not create more active packets.
- This is a read-only evidence workflow. It does not grant runtime A2A behavior, tool permission, hook loading, lifecycle behavior, or public payload changes.

## Subagent Role Assignment

| Reviewer Lane | Evidence Surface | Required Output |
|---|---|---|
| `gateway-plan-reviewer` | `resources/plan/chat-gateway/*` | Claimed business dependency, target flow, stale wording, candidate source anchor. |
| `source-anchor-reviewer` | `apps/components/generic-sub-domain/chat-gateway/` | Existing TypeScript artifact, current flow owner, missing source anchor, no-op finding. |
| `conversation-boundary-reviewer` | `resources/plan/conversation/*` and any source anchors needed later | Route meaning or coordination boundary that gateway must only consume/project. |
| `runtime-boundary-reviewer` | `resources/plan/agent-runtime/*` and any source anchors needed later | Runtime preparation/policy/driver/lifecycle boundary that gateway must not own. |
| `context-validation-reviewer` | `resources/plan/context/*`, `resources/plan/e2e/*`, validation commands | Context sufficiency, budget/test scope, patch evidence command, stop/defer reason. |

## Parallel Execution Rule

Parallel reviewers may inspect documents and source anchors at the same time, but they must return compact decision fields instead of new plans:

- owner;
- candidate TypeScript artifact or `none`;
- execution flow;
- acceptance scenario;
- runtime/public impact;
- conflict rule;
- validation;
- stop/defer reason.

Synthesis is serialized. If reviewers disagree, apply this conflict order:

1. Actual source anchors in `apps/components/generic-sub-domain/chat-gateway`, `core-domain/conversation`, and `core-domain/agent-runtime`.
2. Module responsibility boundary documents.
3. Chat-gateway plan claims.
4. Common `loop-architecture` package language.
5. Personal/team overlay assumptions.

## Prompt Decision Capture

The evidence report produced by this task should answer these questions before any product work starts:

| Question | Required Answer Shape |
|---|---|
| Which `chat-gateway` business flow is under test? | Name prompt-run mediation, readiness, route handoff projection, diagnostic trace, CLI/socket mediation, or interruption projection. |
| Which plan claim requires framework dependency? | Link the non-harness plan document and summarize the claim. |
| Which source artifact currently implements or misses it? | Name a TypeScript path under `apps/components/generic-sub-domain/chat-gateway/`, or state that no source anchor exists. |
| Which module owns the missing behavior? | `chat-gateway`, `conversation`, `agent-runtime`, or `none/documentation-only`. |
| Is product code allowed? | Only `yes` when owner, artifact, flow, scenario, runtime/public impact, conflict rule, and validation are all filled. |

## Synthesis Gate

| Evidence Result | Next Action |
|---|---|
| Plan claim is stale or path-based only. | Correct documentation; do not open product code. |
| Plan claim is valid and source behavior already exists. | Record evidence and safe defer. |
| Plan claim is valid but missing source anchor. | Ask a targeted question or open a patch evidence scenario if runtime observation is needed. |
| A bounded business-logic gap is proven. | Open one module-owned TypeScript slice with focused tests for changed behavior only. |
| The gap touches runtime policy, tool grants, hook loading, lifecycle, A2A, or public payload. | Stop and open the relevant owner gate/hardening proposal instead of gateway implementation. |

## Validation Commands

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/chat-gateway-business-framework-plan-evidence-task.md
rg -n "PromptRun|SubmitPrompt|RouteWorkflow|readiness|diagnostic|socket|CLI" apps/components/generic-sub-domain/chat-gateway resources/plan/chat-gateway resources/plan/conversation resources/plan/agent-runtime
```

Run package tests only after a later product slice selects a changed TypeScript artifact.
