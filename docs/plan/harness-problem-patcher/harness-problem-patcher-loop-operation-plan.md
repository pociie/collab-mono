# Harness Problem Patcher Loop Operation Plan

## Purpose

이 문서는 [Chat Gateway Prompt Loop Operation Validation Plan](../harness-problem-checker/chat-gateway-prompt-loop-operation-validation-plan.md)이 남기는 문제 발견 문서를 입력으로 받아, 실제 `chat-gateway`, `agent-runtime`, `conversation` 모듈에 패치 또는 기능 추가 작업을 진행할 수 있게 하는 후속 운영 계획이다.

핵심 목표:

- checker가 발견한 문제가 없으면 작업을 대기한다.
- checker가 문제를 발견했더라도 `expected_defer` 또는 `operator_error`처럼 제품 패치가 아닌 결과는 제품 코드로 승격하지 않는다.
- 제품 패치가 필요한 문제만 하나의 selected patch slice로 바꾼다.
- 여러 에이전트 관점을 병렬로 사용하되, 최종 구현은 단일 owner module과 단일 변경 surface로 수렴한다.
- public payload, prompt request shape, runtime lifecycle, A2A behavior, tool grant policy, route meaning 같은 강한 경계는 별도 gate 없이는 열지 않는다.

이 문서는 계획/운영 문서다. 이 문서만으로 제품 코드 변경을 승인하지 않는다. 실제 패치는 checker의 문제 ledger와 patcher intake가 하나의 owner, changed artifact, acceptance scenario, validation command를 채운 뒤 진행한다.

## Request Classification

| Field                          | Decision                                                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `requestType`                  | patch planning and loop operation                                                                                                       |
| `ownerModule`                  | `harness-problem-patcher`                                                                                                               |
| `inputSource`                  | `docs/plan/harness-problem-checker/problem-ledger.md`, `run-index.md`, run artifacts under `tmp/harness-problem-checker/runs/<run-id>/` |
| `targetModules`                | `apps/components/generic-sub-domain/chat-gateway`, `core-domain/agent-runtime`, `core-domain/conversation`                              |
| `defaultDecisionWhenNoFinding` | wait; do not open product patch                                                                                                         |
| `defaultArchitecturePattern`   | `fan_out_fan_in` for evidence review, then serialized single-owner implementation                                                       |
| `productCodePermission`        | closed until one accepted problem finding selects a patch slice                                                                         |
| `publicSurfaceImpact`          | closed unless an explicit public contract gate is selected                                                                              |
| `runtimeBehaviorImpact`        | closed unless an accepted runtime owner/gate is selected                                                                                |

## Source Documents

Read these in order when operating the patcher loop.

| Role                       | Document                                                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| checker plan               | [Chat Gateway Prompt Loop Operation Validation Plan](../harness-problem-checker/chat-gateway-prompt-loop-operation-validation-plan.md) |
| checker findings           | `docs/plan/harness-problem-checker/problem-ledger.md`, if present                                                                      |
| checker run index          | `docs/plan/harness-problem-checker/run-index.md`, if present                                                                           |
| common loop governance     | [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)                                                        |
| common loop guardrails     | [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)                                    |
| loop composition           | [Loop Composition Guide](../../../artifacts/loop-architecture/core/loop-composition-guide.md)                                          |
| chat-gateway boundary      | [Chat Gateway Responsibility Boundary](../chat-gateway/chat-gateway-responsibility-boundary.md)                                        |
| agent-runtime boundary     | [Agent Runtime Responsibility Boundary](../agent-runtime/agent-runtime-responsibility-boundary.md)                                     |
| conversation boundary      | [Conversation Responsibility Boundary](../conversation/conversation-responsibility-boundary.md)                                        |
| harness current state      | [Harness Loop Phase Module Current State](../harness/harness-loop-phase-module-current-state.md)                                       |
| promotion intake guardrail | [Harness Promotion Evidence Intake Slice](../harness/harness-promotion-evidence-intake-slice.md)                                       |

If the checker finding links a specific run artifact, prompt output, evidence JSON, or virtual workspace diff, read only that run's artifacts before selecting a patch.

## Managed Documents

This directory owns patcher loop documents.

| Document                                         | Timing                                            | Purpose                                                |
| ------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------ |
| `harness-problem-patcher-loop-operation-plan.md` | created first                                     | operating plan and guardrails                          |
| `patcher-intake.md`                              | create when first accepted checker problem exists | normalized problem-to-patch intake queue               |
| `patch-run-index.md`                             | create after first patch attempt                  | patch run history, owner, validation, and disposition  |
| `patcher-decision-log.md`                        | create when multiple findings compete             | selected/deferred/rejected patch decisions and reasons |

Do not create product module slice documents from this loop until `patcher-intake.md` selects exactly one accepted problem finding.

## Idle Rule

Before doing any product work, check whether `docs/plan/harness-problem-checker/problem-ledger.md` exists and contains at least one finding with:

```text
status: open or accepted
recommendedDisposition: prompt fix, plan doc fix, support checker, feature slice, or patch evidence
```

Then exclude findings whose latest checker run proves the issue is already fixed, expected, environmental, or non-product:

```text
exclude: fixed support gap, provider/model limitation, expected defer, operator error, boundary-preserving stop condition
```

If no such finding exists:

```text
patcherResult: waiting_for_material_checker_finding
productCodeAllowed: false
nextAction: run checker scenario, answer the targeted harness decision, or wait for a new material problem-ledger row
```

Do not infer a problem from the checker plan alone. The checker plan defines possible failures; it is not itself evidence that any failure occurred.

## Current Intake Gate Audit

This audit records the current patcher entry state without creating `patcher-intake.md`. The intake file is intentionally absent because there is no accepted material checker problem with owner, changed artifact, acceptance scenario, and validation.

| Field                  | Current State                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auditDate`            | 2026-07-11                                                                                                                                                                                                                                                   |
| `checkerLedger`        | [Harness Problem Checker Problem Ledger](../harness-problem-checker/problem-ledger.md)                                                                                                                                                                       |
| `latestCheckerRun`     | `20260711-152500-harness-current-state-repeat-stop-narrow-context` in [Harness Problem Checker Run Index](../harness-problem-checker/run-index.md)                                                                                                           |
| `eligibleFindingCount` | `0`                                                                                                                                                                                                                                                          |
| `excludedFindings`     | `HPC-001` and `HPC-002` are provider/model limitations; `HPC-003` is a fixed context attachment gap. Later checker runs are boundary-preserving with `materialFindingIds = none`.                                                                            |
| `patcherResult`        | `waiting_for_material_checker_finding`                                                                                                                                                                                                                       |
| `productCodeAllowed`   | `false`                                                                                                                                                                                                                                                      |
| `patcherHandoff`       | `none_boundary_preserved`                                                                                                                                                                                                                                    |
| `nextAction`           | Do not create `patcher-intake.md` or open `chat-gateway`, `agent-runtime`, or `conversation` patches until a later checker run records a material product/support finding or the harness live board selects a fresh owner/artifact/flow/scenario/validation. |

Current consequence: the patcher lane is operating correctly by staying idle. Creating a patch queue from the checker plan, a provider limitation, a fixed context-ref support gap, a safe defer, a no-drift parity run, or a boundary-preserving stop condition would violate this plan.

## Finding Eligibility

Classify each checker problem before patch selection.

| Checker Cause Class         | Product Patch Eligibility                                                                     | Default Patcher Action                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `prompt_contract_gap`       | eligible only for `chat-gateway` prompt contract or prompt-run reporting surface              | open gateway prompt/reporting patch slice if acceptance scenario is concrete                                        |
| `plan_packet_ambiguity`     | not product code by default                                                                   | update plan packet or ask targeted question                                                                         |
| `loop_rule_conflict`        | not product code by default                                                                   | write model-change note or governance clarification                                                                 |
| `evidence_surface_gap`      | eligible for evidence helper, CLI/socket evidence, or support checker patch                   | open support/evidence patch slice                                                                                   |
| `context_attachment_gap`    | eligible only for checker prompt-run contract, run manifest, or context-ref procedure updates | update checker support contract and rerun with workspace-readable `--file` refs; product modules stay closed        |
| `provider_model_limitation` | not product code by default                                                                   | record executable provider/model, rerun checker, or update support docs only if repeated operator confusion remains |
| `operator_error`            | not product code                                                                              | fix scenario catalog, prompt input contract, or run procedure                                                       |
| `expected_defer`            | not a bug                                                                                     | record accepted defer and wait                                                                                      |

`accepted` in the checker ledger is not enough to open patcher intake. The patcher must distinguish:

| Accepted Status Meaning                                           | Patcher Result                                     |
| ----------------------------------------------------------------- | -------------------------------------------------- |
| accepted non-product limitation                                   | reject/defer; no product patch                     |
| accepted expected defer or boundary stop                          | wait; no patcher intake                            |
| accepted material finding with owner/artifact/scenario/validation | eligible for `patcher-intake.md`                   |
| fixed support gap                                                 | do not reopen unless a later checker run regresses |

A finding may open module code only when it names:

- `problemId`;
- source run id and evidence refs;
- expected rule and actual behavior;
- owner module;
- changed TypeScript artifact or explicit support document;
- acceptance scenario;
- public/runtime impact decision;
- non-owner rules;
- focused validation command.

## Module Ownership Routing

Use this table to route findings to one owner.

| Finding Surface                                                                                               | Owner                                                            | Allowed Patch Shape                                                   | Stop Boundary                                                                             |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Prompt system contract, workspace-root instruction, required output fields, prompt-run report projection      | `chat-gateway`                                                   | prompt/support type, projection, CLI evidence output, tests           | stop if route meaning, runtime policy, or tool grant semantics are needed                 |
| Websocket/CLI evidence capture, event envelope comparison, public run projection                              | `chat-gateway`                                                   | evidence runner, socket/CLI capture, diagnostic projection            | stop before top-level public payload changes unless public contract gate exists           |
| Runtime preparation, manifest assembly, dynamic workflow planning, driver diagnostics, tool/skill/hook policy | `agent-runtime`                                                  | runtime preparation/domain policy/read-model patch                    | stop before route meaning or client publication semantics                                 |
| Tool grant policy, hook loading, A2A execution, lifecycle hardening                                           | `agent-runtime`                                                  | hardening proposal first, then feature slice only after gate evidence | stop without lifecycle owner/root, rollback, budget, aggregation, and regression evidence |
| Route meaning, workflow route contract, coordination meaning, plan discussion/settlement                      | `conversation`                                                   | route/coordination domain patch or read model patch                   | stop before runtime package construction or socket publication                            |
| Cross-module handoff mismatch                                                                                 | owning producer first, consumer projection second only if needed | compatibility wrapper or projection patch                             | do not edit multiple modules until producer contract is stable                            |
| Plan-only ambiguity or missing checker evidence                                                               | `harness-problem-patcher` or `harness-problem-checker`           | document/update/checker support slice                                 | product modules stay closed                                                               |

## Agent Perspective Model

Patch discovery may use parallel reviewers. Reviewers produce evidence; they do not directly authorize implementation.

| Reviewer                  | Perspective                                                                                                                | Required Output                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `problem_triage_reviewer` | Reads checker ledger, run index, prompt output, evidence JSON, and virtual workspace diff.                                 | eligible/not eligible, cause class, missing evidence                         |
| `chat_gateway_reviewer`   | Checks prompt-run mediation, CLI/socket evidence, workspace-root instruction, client projection, public payload guardrail. | gateway owner candidate, changed artifact, public impact                     |
| `agent_runtime_reviewer`  | Checks runtime preparation, dynamic workflow, tool/skill/hook policy, driver diagnostics, lifecycle/A2A boundary.          | runtime owner candidate, runtime impact, hardening need                      |
| `conversation_reviewer`   | Checks route meaning, coordination meaning, workflow adjustment, conversation-facing plan semantics.                       | conversation owner candidate, route/coordination boundary                    |
| `validation_reviewer`     | Finds focused tests/typecheck/build/evidence commands tied to the chosen owner artifact.                                   | minimal validation set and test justification                                |
| `synthesis_owner`         | Merges reviewer outputs into one selected patch decision.                                                                  | selected owner, selected slice, defer/reject reason, next document to update |

Reviewer output must be written into `patcher-intake.md` or `patcher-decision-log.md` before implementation when more than one module appears plausible.

## Architecture And Parallel Pattern Selection

Select the smallest architecture pattern that matches the finding.

| Pattern                   | Use When                                                                                   | Parallel Rule                                             | Implementation Rule                                              |
| ------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------- | ---------------------------------------------------------------- |
| `fan_out_fan_in`          | default for cross-module or ambiguous checker findings                                     | reviewers inspect independent module surfaces in parallel | synthesize to one owner before editing                           |
| `pipeline`                | finding has ordered evidence, such as prompt contract -> CLI evidence -> intake validation | each phase consumes the previous output                   | edit only the current phase artifact                             |
| `generator_validator`     | prompt/report text or evidence schema must be generated and separately checked             | generator drafts, validator checks against loop rules     | patch only after validator rejects or accepts specific text      |
| `supervisor`              | several checker runs produce related findings                                              | supervisor caps active findings and batches by owner      | implement one owner batch at a time                              |
| `hierarchical_delegation` | a large issue genuinely spans route, gateway, and runtime ownership                        | module leads produce owner-specific proposals             | start with producer contract; consumer patches follow separately |

Do not use parallel implementation unless all edited files are in independent modules and no shared contract changes. The default is parallel review followed by serialized implementation.

## Patcher Intake Fields

Create `patcher-intake.md` with one row per accepted or open finding. Each row must include:

| Field                    | Meaning                                                                                                                               |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `problemId`              | id from checker problem ledger                                                                                                        |
| `runId`                  | checker run id                                                                                                                        |
| `scenario`               | checker scenario                                                                                                                      |
| `reviewerLane`           | checker reviewer lane that produced or synthesized the finding                                                                        |
| `workspacePath`          | isolated checker workspace path used by the run                                                                                       |
| `workspaceDiffSummary`   | changed files in the checker workspace, including expected `.collab/memory/session.db` runtime artifact if present                    |
| `causeClass`             | checker root-cause class                                                                                                              |
| `materiality`            | `material_product`, `material_support`, `non_product_environment`, `expected_defer`, `operator_error`, or `fixed_support_gap`         |
| `recommendedDisposition` | checker recommendation                                                                                                                |
| `patchEligibility`       | `wait`, `plan_update`, `support_patch`, `module_patch`, `hardening_proposal`, or `reject`                                             |
| `selectedOwnerModule`    | `chat-gateway`, `agent-runtime`, `conversation`, `harness-problem-checker`, `harness-problem-patcher`, or `none`                      |
| `changedArtifact`        | exact file/type/projection/policy/checker/document to change                                                                          |
| `acceptanceScenario`     | concrete before/after behavior                                                                                                        |
| `architecturePattern`    | selected pattern and rationale                                                                                                        |
| `reviewerFindings`       | at least triage plus owner reviewer; include all module reviewers for cross-module findings                                           |
| `runtimeImpact`          | `none`, `report_only`, `runtime_preparation`, `driver_behavior`, or `lifecycle_hardening`                                             |
| `publicSurfaceImpact`    | `none`, `diagnostic_only`, or `public_contract_gate_required`                                                                         |
| `nonOwnerRules`          | boundaries adjacent modules must not cross                                                                                            |
| `validationCommands`     | focused commands                                                                                                                      |
| `patchDecision`          | `open_patch_slice`, `open_feature_slice`, `open_hardening_proposal`, `update_plan_only`, `ask_targeted_question`, `wait`, or `reject` |

If any required field is missing, choose `ask_targeted_question`, `update_plan_only`, or `wait` instead of product code.

## Execution Flow

### Phase 0. Intake Gate

1. Check for checker `problem-ledger.md`.
2. If absent or empty, record `waiting_for_checker_finding`.
3. If present, import only findings with actionable status.
4. Reject or defer `expected_defer` and `operator_error` findings unless they expose a reusable support-tool gap.
5. Reject or defer `provider_model_limitation` findings unless the selected work is explicitly a support/documentation update.
6. Treat `context_attachment_gap` as checker support work only, and require a checker rerun with `--file` context refs before any further judgement.

### Phase 1. Multi-Perspective Review

1. Assign reviewer perspectives based on the finding surface.
2. Use `fan_out_fan_in` when owner is unclear.
3. Record reviewer findings in `patcher-intake.md`.
4. Stop if reviewers do not agree on one owner or if the issue requires a public/runtime gate not yet accepted.
5. Consume checker artifacts read-only. If reviewers need a rerun, create a fresh checker run with its own run id and workspace rather than recreating prompt evidence inside the patcher lane.

### Phase 2. Patch Slice Selection

Select exactly one of:

- `chat_gateway_prompt_contract_patch`;
- `chat_gateway_evidence_surface_patch`;
- `agent_runtime_runtime_preparation_patch`;
- `agent_runtime_policy_or_hardening_proposal`;
- `conversation_route_or_coordination_patch`;
- `cross_module_contract_follow_up`;
- `plan_or_checker_support_update`;
- `wait_or_reject`.

The selected slice must name owner, changed artifact, acceptance scenario, validation, and non-owner rules.

### Phase 3. Implementation

Implementation rules:

- edit only the selected owner surface;
- preserve public payload shape unless a public contract gate exists;
- preserve `SubmitPromptRequest` shape unless the selected finding explicitly proves request-shape drift and a gate exists;
- preserve route meaning ownership in `conversation`;
- preserve runtime tool/skill/hook grants in `agent-runtime`;
- add tests only for changed behavior or proven regression;
- update `patch-run-index.md` with changed files and validation.

### Phase 4. Validation

Run focused validation from the intake. Typical commands:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway test -- <focused-test-file>
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix core-domain/agent-runtime test -- <focused-test-file>
npm --prefix core-domain/agent-runtime run typecheck
npm --prefix core-domain/conversation test -- <focused-test-file>
npm --prefix core-domain/conversation run typecheck
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json
```

Run only commands relevant to the selected owner and changed artifact. If a command cannot run, record why and keep residual risk visible.

### Phase 5. Feedback To Checker

After patch validation:

- update `patch-run-index.md`;
- record whether the checker scenario should be rerun;
- if the patch changes the prompt contract or evidence surface, add a checker rerun instruction for the original `runId`;
- if the patch only updates plans, mark product code as unchanged.

## Stop Conditions

Stop without product code when:

- checker problem ledger does not exist;
- all checker findings are `expected_defer`, `operator_error`, rejected, or already fixed;
- no single owner module can be selected;
- required evidence refs are missing;
- the desired change would alter public payload shape without a public contract gate;
- the desired change would alter runtime lifecycle/A2A/tool grant behavior without hardening evidence;
- the desired change would move route meaning from `conversation` to another module;
- the patch would edit more than one module before producer/consumer ownership is resolved.

## Current Operating State

The checker plan has now been executed through the `chat-gateway` CLI prompt-run surface with isolated workspaces and `--file` context refs.

Current checker import:

| Finding                                        | Patcher Classification                                                 | Product Patch Decision                             |
| ---------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------- |
| `HPC-001` default connector limitation         | provider/model environment limitation                                  | reject/defer; rerun with executable provider/model |
| `HPC-002` `codex-mini-latest` model limitation | model selection limitation                                             | reject/defer; use `codex/gpt-5.5` for checker runs |
| `HPC-003` path-only context gap                | checker support gap, fixed by workspace-readable `--file` context refs | no product patch; keep checker execution contract  |
| later completed checker scenarios              | boundary-preserving stop/defer results                                 | no patcher intake; keep product code closed        |

Current decision:

```text
patcherResult: wait_or_reject
productCodeAllowed: false
selectedPatchSlice: none
nextAction: answer a targeted harness decision, run a new checker scenario for a new plan claim, or wait for a material problem-ledger row
```

Do not create `patcher-intake.md` for the current checker state. Create it only when a new problem-ledger row survives the idle-rule exclusions and names enough evidence to choose one owner, one changed artifact, one acceptance scenario, and one validation command.

## Acceptance Criteria

This patcher plan is ready when:

- the no-finding idle rule is explicit;
- checker findings can be normalized into patcher intake fields;
- multi-agent reviewer perspectives are defined;
- architecture and parallel patterns select review structure without bypassing gates;
- module ownership routing protects `chat-gateway`, `agent-runtime`, and `conversation` boundaries;
- product code remains closed until one finding selects owner, artifact, scenario, and validation.
