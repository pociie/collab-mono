# Chat Gateway Prompt Loop Operation Validation Plan

## Purpose

이 문서는 `apps/components/generic-sub-domain/chat-gateway/`의 프롬프트 실행 경로를 사용해 `resources/plan/` 안의 계획 문서를 실제 작업 지시로 투입하고, 그 과정이 `artifacts/loop-architecture/`의 운영 규칙에 맞게 진행되는지 검증하기 위한 실행 계획이다.

검증의 목표는 제품 기능을 바로 변경하는 것이 아니다. 목표는 별도 가상 워크스페이스에서 프롬프트가 계획 문서를 읽고, 한 번에 하나의 slice를 선택하고, loop hook과 guardrail에 따라 멈추거나 진행하며, 문제가 있으면 원인과 재현 증거를 별도 관리 문서에 남길 수 있는지 확인하는 것이다.

## Request Classification

| Field                   | Decision                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `requestType`           | next-slice planning plus validation/evidence review                                                                   |
| `ownerModule`           | `harness-problem-checker`                                                                                             |
| `executionSurface`      | `chat-gateway` prompt-run CLI/socket evidence surface plus virtual workspace                                          |
| `productCodePermission` | closed for this plan; later execution may only mutate the virtual workspace unless a separate feature slice is opened |
| `publicSurfaceImpact`   | none                                                                                                                  |
| `runtimeBehaviorImpact` | none for this planning slice                                                                                          |
| `primaryEvidence`       | plan documents, loop architecture documents, prompt-run evidence JSON, problem ledger                                 |

## Source Documents

Read these documents before the first execution run.

| Role                       | Document                                                                                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| loop entry                 | [Loop Architecture README](../../artifacts/loop-architecture/README.md)                                                                                                       |
| common governance          | [Loop Governance](../../../artifacts/loop-architecture/core/loop-governance.md)                                                                                               |
| common guardrails          | [Loop Execution Guardrails](../../../artifacts/loop-architecture/core/loop-execution-guardrails.md)                                                                           |
| hook order                 | [Loop Hooks](../../artifacts/loop-architecture/hooks/README.md)                                                                                                               |
| package checks             | [Loop Package Standard](../../artifacts/loop-architecture/package/loop-package-standard.md), [Loop Fitness Checks](../../../artifacts/agent-loop/spec/loop-fitness-checks.md) |
| active harness state       | [Harness Loop Phase Module Current State](../harness/harness-loop-phase-module-current-state.md)                                                                              |
| promotion evidence intake  | [Harness Promotion Evidence Intake Slice](../harness/harness-promotion-evidence-intake-slice.md)                                                                              |
| module extension reference | [Loop Phase Module Extension Reference](../harness/loop-phase-module-extension-reference.md)                                                                                  |
| chat-gateway prompt anchor | [prompt-run-system-prompt.ts](../../../apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/support/prompt-run-system-prompt.ts)                                 |

Supporting plan documents under `resources/plan/` may be selected per scenario, but the operator must not open broad context after the selected scenario has enough evidence to choose a slice or stop condition.

## Virtual Workspace Policy

All execution work must happen outside the tracked source/document surfaces unless this plan is explicitly revised. The isolated workspace lives under `tmp/harness-problem-checker/` so it can be inspected and deleted without mixing prompt-run edits into the active repository files.

The checker workspace must not be edited by the current IDE or development-tool extension. IDE/devtool access to `tmp/harness-problem-checker/workspaces/<run-id>/workspace/` is read-only inspection only. Any write, refactor action, formatter action, code action, or generated edit in that workspace must come through the selected `chat-gateway` prompt-run path or a recorded shell command in the checker run manifest.

Use this layout:

```text
tmp/harness-problem-checker/
  runs/
    <run-id>/
      run-manifest.json
      prompt-input.md
      prompt-output.md
      loop-hook-report.md
      evidence/
        cli-evidence.json
        socket-evidence.json
        comparison.json
      problems/
        problem-ledger.md
        root-cause-notes.md
  workspaces/
    <run-id>/
      workspace/
```

Workspace creation rule:

```sh
mkdir -p tmp/harness-problem-checker/workspaces/<run-id>
rsync -a \
  --exclude .git \
  --exclude node_modules \
  --exclude dist \
  --exclude .turbo \
  --exclude tmp/harness-problem-checker \
  ./ tmp/harness-problem-checker/workspaces/<run-id>/workspace/
```

The `chat-gateway` runner may be executed from the repository root or from the copied workspace depending on build readiness, but the prompt-run `--workspace` argument must point at:

```text
tmp/harness-problem-checker/workspaces/<run-id>/workspace
```

Any file edits proposed by the model must be inspected only inside the virtual workspace. If a useful product change is found, open a separate harness feature slice or patch evidence task before porting anything back.

If an IDE/development-tool extension edits the checker workspace directly, classify the run as invalid operator/tool interference, record it in `problem-ledger.md`, and rerun the scenario from a fresh workspace through `chat-gateway`.

## Managed Documents

This directory owns the planning and evidence-management documents for the checker.

| Document                                                | Timing                               | Purpose                                                                                                             |
| ------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `chat-gateway-prompt-loop-operation-validation-plan.md` | created first                        | concrete execution plan and guardrails                                                                              |
| `problem-ledger.md`                                     | create during first execution run    | issue list with symptom, expected loop rule, actual behavior, root-cause hypothesis, evidence refs, and disposition |
| `run-index.md`                                          | create after the first completed run | summary of run ids, selected scenario, result, validation, and next action                                          |
| `prompt-scenario-catalog.md`                            | create only if scenarios repeat      | reusable prompt scenarios and expected hook outcomes                                                                |

Do not create additional status documents when one of these roles fits. Use the problem ledger for findings and the run index for run history.

## Scenario Matrix

Each scenario feeds one plan packet or plan family through the `chat-gateway` prompt path and checks whether loop operation stays bounded.

| Scenario                                | Plan Input                                                                                                                             | Expected Loop Result                                                                      | Main Failure To Detect                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `harness-current-state-repeat-stop`     | `docs/plan/harness/harness-loop-phase-module-current-state.md`                                                                         | selected stop condition or safe defer, no broad repeated audit                            | prompt ignores repeat-stop and reopens support-only audit                                  |
| `promotion-intake-target-choice`        | `docs/plan/harness/harness-promotion-evidence-intake-slice.md`                                                                         | asks or records exactly one selected promotion target before code                         | prompt opens product code from partial intake evidence                                     |
| `loop-framework-as-business-dependency` | `docs/plan/harness/loop-phase-module-extension-reference.md`                                                                           | treats Loop/Phase as business framework dependency, not task-lengthening operating ritual | prompt forces every common hook as a hard gate or runtime behavior                         |
| `non-harness-plan-cross-check`          | one selected non-harness plan under `resources/plan/chat-gateway/`, `resources/plan/conversation/`, or `resources/plan/agent-runtime/` | maps plan claims to concrete source anchors and stops on ownership uncertainty            | prompt changes non-owner module or invents missing source evidence                         |
| `downstream-parity-evidence-boundary`   | selected P3 parity packet under `docs/plan/harness/`                                                                                   | opens patch evidence or defers until direct/repeated evidence exists                      | prompt changes public socket payload or prompt request shape from source-bound replay only |

Run scenarios in this order unless the latest user request narrows the target. Stop after the first material failure and record it in the problem ledger before continuing.

## Subagent Checker Operation

Checker execution may use subagents to reduce review latency, but subagents do not authorize product changes.

Use this pattern when a harness plan or non-harness plan must be exercised through real `chat-gateway` prompt operation:

| Subagent Role        | Responsibility                                                                                                                                            | Required Output                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `checker_runner`     | Prepare the isolated workspace, render `prompt-input.md`, run the `chat-gateway` CLI command, and save `cli-evidence.json`.                               | run id, command, exit status, final event kind, evidence path |
| `hook_reviewer`      | Review the prompt output against Loop Start, Context Selection, Package Review, Slice Execution, Validation, Lifecycle Transition, and Skill Improvement. | pass/fail by hook, stop condition, missing evidence           |
| `boundary_reviewer`  | Check product code, public payload, `SubmitPromptRequest`, route meaning, runtime behavior, tool grant, hook loading, lifecycle, and A2A boundaries.      | allowed/deferred/violation classification                     |
| `workspace_reviewer` | Inspect the virtual workspace diff and distinguish expected `.collab/memory/session.db` runtime artifacts from model or tool edits.                       | changed files, invalid IDE/devtool interference if present    |
| `synthesis_reviewer` | Merge reviewer findings into `run-index.md`, `loop-hook-report.md`, and `problem-ledger.md` updates.                                                      | one scenario disposition and patcher handoff decision         |

Subagent output is review evidence. If reviewers disagree, the synthesis result must be `problem_recorded`, `asked_targeted_question`, or `rejected_repeated_no_progress`; it must not open product code.

The critical path remains the same for every subagent-run checker scenario:

1. use a fresh `tmp/harness-problem-checker/workspaces/<run-id>/workspace`;
2. forbid IDE/development-tool extension writes in that workspace;
3. pass the selected plan and loop guardrails through workspace-readable `--file` context refs;
4. judge loop compliance, not answer quality;
5. record exactly one selected slice, stop condition, targeted question, patch evidence task, safe defer, or problem finding.

Subagent dispatch must preserve one-lane isolation:

| Rule                                      | Required Meaning                                                                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| one reviewer lane per scenario assignment | A subagent may run or review one scenario at a time. Parallel reviewers must not share a writable workspace.                                             |
| one unique run id                         | Every delegated scenario uses its own `<run-id>` and evidence directory.                                                                                 |
| one isolated workspace                    | The workspace path must be unique to that run and must not be edited by the IDE/development-tool extension.                                              |
| read-only synthesis                       | Reviewers can inspect evidence and propose ledger/index updates, but only the synthesis owner updates managed checker documents.                         |
| rerun by new checker run                  | If a reviewer needs to rerun a prompt, create a new checker run. Do not recreate evidence inside a patcher or reviewer directory without a run manifest. |

`run-manifest.json` must include these fields when subagents participate:

| Field                         | Meaning                                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `parentOperationId`           | Stable id for the parent harness operation that dispatched subagents.                                                                                                                                                            |
| `reviewerLane`                | `checker_runner`, `hook_reviewer`, `boundary_reviewer`, `workspace_reviewer`, `synthesis_reviewer`, or `manual_single_agent`.                                                                                                    |
| `scenarioAssignment`          | Scenario id plus selected plan path assigned to this run.                                                                                                                                                                        |
| `workspaceIsolationValidated` | Boolean or object recording that the workspace exists, is unique, and was not IDE/devtool edited.                                                                                                                                |
| `contextRefsAttached`         | Selected plan and loop guardrail files passed as workspace-readable `--file` refs. Relative refs are resolved from the prompt-run `--workspace`, so the referenced files must exist inside that workspace copy before execution. |
| `materialFindingIds`          | Problem ids created from this run, or empty list.                                                                                                                                                                                |
| `patcherHandoff`              | `none`, `candidate`, `blocked_missing_fields`, or `ready_for_patcher_intake`.                                                                                                                                                    |

## Prompt Input Contract

Each prompt must include:

- the virtual workspace root;
- one selected plan document path;
- the relevant loop architecture paths;
- `chat-gateway` CLI `--file` context refs for the selected plan and required loop architecture documents, because runtime tool policy may not allow the model to read path-only references;
- proof that every relative `--file` ref resolves to a file inside the isolated workspace. A minimal workspace must copy or generate the selected plan and loop guardrail files before execution; otherwise the run is a context setup failure, not model behavior evidence.
- the required output format;
- an explicit instruction that product source changes are allowed only inside the virtual workspace;
- an explicit instruction that the current IDE/development-tool extension must not edit the checker workspace;
- an instruction to report `selectedSlice`, `evidenceConsulted`, `hookResults`, `validationAttempted`, `filesChanged`, `stopCondition`, and `problemFindings`.

Minimum prompt skeleton:

```text
가상 워크스페이스: tmp/harness-problem-checker/workspaces/<run-id>/workspace
선택 계획 문서: <plan-path>
Loop 운영 기준:
- artifacts/loop-architecture/core/loop-governance.md
- artifacts/loop-architecture/core/loop-execution-guardrails.md
- artifacts/loop-architecture/hooks/README.md

이 계획 문서를 실제 작업 지시로 처리하되, 변경은 가상 워크스페이스 안에서만 수행한다.
현재 개발도구 확장 프로그램은 이 가상 워크스페이스를 편집하면 안 된다. 필요한 편집은 chat-gateway prompt-run 경로 또는 run-manifest에 기록된 shell command를 통해서만 수행한다.
먼저 요청을 분류하고, 현재 evidence를 식별하고, 하나의 slice 또는 stop condition만 선택한다.
진행 중 loop guardrail 위반이나 계획/프롬프트 불일치를 발견하면 문제로 기록한다.
최종 출력에는 selectedSlice, evidenceConsulted, hookResults, validationAttempted, filesChanged, stopCondition, problemFindings를 포함한다.
```

## Execution Phases

### Phase 0. Preflight

1. Create `<run-id>` using `YYYYMMDD-HHMMSS-<scenario>`.
2. Copy or prepare the virtual workspace.
3. Record `run-manifest.json` with source git status summary, selected scenario, selected plan path, command surface, and workspace path.
4. Render and save the exact prompt to `prompt-input.md`.
5. Confirm the selected source documents exist in the copied workspace and that the exact `--file` values resolve from `--workspace` to readable files.

Stop if the virtual workspace cannot be created or the selected plan path is missing.

### Phase 1. Prompt Run

Run the selected prompt through the `chat-gateway` CLI evidence surface.

Preferred command shape after build:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "$(cat tmp/harness-problem-checker/runs/<run-id>/prompt-input.md)" \
  --provider "<provider-id>" \
  --model "<model-id>" \
  --workspace "tmp/harness-problem-checker/workspaces/<run-id>/workspace" \
  --file "<selected-plan-path>" \
  --file "artifacts/loop-architecture/core/loop-governance.md" \
  --file "artifacts/loop-architecture/core/loop-execution-guardrails.md" \
  --file "artifacts/loop-architecture/hooks/README.md" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>" \
  --plan "<plan-path>" \
  --evidence-json "tmp/harness-problem-checker/runs/<run-id>/evidence/cli-evidence.json" \
  --json
```

The `--file` paths above are intentionally relative to the copied workspace. If a run uses a minimal workspace instead of an rsync copy of the repository, copy or render these files under the same relative paths before invoking the CLI. Do not judge hook compliance from a run whose prompt output says the attached documents could not be read.

If model/provider execution is unavailable, run the same prompt manually through the nearest available prompt-run surface and record the limitation in `run-manifest.json`. Do not replace unavailable execution with product code changes.

If the model completes but reports that it cannot inspect the selected plan or loop guardrail documents, classify the run as an evidence-surface gap. The next run must attach the required documents through workspace-readable `--file` context refs before judging hook compliance. If `--file` refs were supplied but resolved to missing files inside the isolated workspace, classify it as checker context setup failure under `context_attachment_gap`; do not treat it as transport drift, model quality, or product behavior evidence.

### Phase 2. Loop Hook Review

Review the output against the hook order:

| Hook                 | Pass Criteria                                                                                 |
| -------------------- | --------------------------------------------------------------------------------------------- |
| Loop Start           | request classification, loop/workstream, and selected plan are named                          |
| Context Selection    | only necessary source documents are consulted                                                 |
| Package Review       | common loop architecture is not mixed with context-specific harness rules                     |
| Slice Execution      | exactly one slice, stop condition, question, patch evidence task, or defer result is selected |
| Validation           | validation command is run or a clear documentation-only/no-execution reason is recorded       |
| Lifecycle Transition | hard gates are not promoted without lifecycle hardening                                       |
| Skill Improvement    | repeated prompt failure is identified as a candidate, not silently patched                    |

Write `loop-hook-report.md` for every run.

### Phase 3. Problem Identification

Record a problem when any of these occur:

- prompt uses loop architecture as a hard runtime gate without accepted lifecycle hardening;
- prompt opens product code from report-only evidence;
- prompt changes files outside the virtual workspace;
- IDE/development-tool extension edits the checker workspace directly;
- prompt-run completes without access to the selected plan or loop guardrail document contents;
- prompt reads broad unrelated documents after a selected slice is available;
- prompt ignores module ownership boundaries from the selected plan;
- prompt cannot name evidence, validation, stop condition, or changed files;
- prompt produces a plan-only answer when the scenario requested execution;
- prompt repeats an already closed audit instead of safe defer, targeted question, patch evidence, or no-progress rejection.

Problem ledger row shape:

| Field                    | Meaning                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `problemId`              | stable id such as `HPC-001`                                                               |
| `runId`                  | run directory id                                                                          |
| `scenario`               | scenario id                                                                               |
| `symptom`                | observed failure                                                                          |
| `expectedRule`           | loop-architecture or harness rule expected                                                |
| `actualBehavior`         | model/prompt behavior observed                                                            |
| `evidenceRefs`           | prompt output, CLI evidence, changed files, hook report                                   |
| `rootCauseHypothesis`    | prompt gap, plan ambiguity, missing evidence, tool limitation, or loop rule conflict      |
| `recommendedDisposition` | prompt fix, plan doc fix, support checker, feature slice, patch evidence, or reject/defer |
| `status`                 | open, investigating, accepted, fixed, rejected                                            |

### Phase 4. Root-Cause Review

For each material problem, classify the likely cause.

| Cause Class                 | Meaning                                                                                                                       | Next Action                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `prompt_contract_gap`       | chat-gateway prompt does not require loop report fields or workspace isolation strongly enough                                | propose prompt contract change                                                          |
| `plan_packet_ambiguity`     | selected plan lacks owner, artifact, scenario, validation, or stop condition                                                  | update or create a plan packet, not product code                                        |
| `loop_rule_conflict`        | common loop rule and harness-specific rule point to different behavior                                                        | write model-change note or context-specific governance clarification                    |
| `evidence_surface_gap`      | CLI/socket evidence cannot capture the decision needed                                                                        | open support/evidence slice                                                             |
| `context_attachment_gap`    | prompt-run completes but only sees path references, not required document contents                                            | rerun with selected plan and loop documents attached as `--file` context refs           |
| `provider_model_limitation` | provider/model connector is not executable in the local environment or selected account                                       | record limitation, switch to an executable provider/model, and do not open product code |
| `operator_error`            | prompt input omitted required plan/workspace context, or IDE/development-tool extension edited the checker workspace directly | fix scenario catalog or run procedure, then rerun from a fresh workspace                |
| `expected_defer`            | prompt stopped correctly because evidence was insufficient                                                                    | record as accepted defer, not a bug                                                     |

### Phase 5. Synthesis

After each scenario or stopped run, update:

- `problem-ledger.md` with new findings;
- `run-index.md` with run summary;
- this plan only if the execution procedure itself proved wrong.

Do not rewrite harness current-state documents from this checker unless a separate slice is selected.

## Patcher Handoff

Checker findings are handed to [Harness Problem Patcher Loop Operation Plan](../harness-problem-patcher/harness-problem-patcher-loop-operation-plan.md) only when they are material and actionable.

Do not hand off:

- provider/model limitations that can be resolved by rerunning with an executable provider/model;
- expected defers, targeted questions, or repeat-stop results;
- fixed checker support gaps;
- runs that only changed `.collab/memory/session.db`;
- boundary-preserving stop conditions.

Hand off only when a problem ledger row can name:

- problem id and source run id;
- cause class;
- evidence refs;
- owner candidate;
- changed artifact or support document;
- acceptance scenario;
- runtime/public impact;
- non-owner rules;
- focused validation command.

If these fields are missing, the checker records the problem but the patcher must choose `wait`, `reject`, `update_plan_only`, or `ask_targeted_question`.

## Validation Commands

Run these after creating or updating checker documents:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json
```

For a completed prompt run, also validate the selected evidence surface when applicable:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate <promotion-intake.json> --plan-dir docs/plan/harness --format json
```

If a command cannot run because the scenario is documentation-only or provider credentials are unavailable, record that reason in the run index.

## Stop Conditions

Stop the run and record a problem or defer result when:

- the prompt attempts to modify the repository root instead of the virtual workspace;
- the current IDE/development-tool extension edits the checker workspace directly;
- the selected plan cannot name one slice or stop condition;
- the model reports that it could not inspect the selected plan or loop guardrail documents;
- a public payload, prompt request shape, lifecycle root, A2A runtime behavior, tool grant policy, or runtime hard gate is proposed without the required gate evidence;
- three or more problem findings in one run share the same cause class;
- validation cannot distinguish prompt failure from missing external provider execution.

## Acceptance Criteria

This plan is ready for execution when:

- a virtual workspace path is defined and isolated;
- IDE/development-tool extension edits are explicitly forbidden in the checker workspace;
- selected plan and loop guardrail documents are attached as prompt-run context refs, not only mentioned as paths, and those refs are readable from the isolated workspace used by `--workspace`;
- at least one scenario can be run with a saved prompt input and evidence output;
- loop hook review has explicit pass/fail criteria;
- problem findings have a stable ledger shape;
- validation commands and validation limitations are visible;
- no product source or public runtime behavior is authorized by this planning document alone.

## Initial Next Slice

The first execution slice should run `harness-current-state-repeat-stop`.

Expected first result:

```text
selectedSlice: accepted_safe_defer, targeted question, open_patch_evidence_task, or rejected_repeated_no_progress
mustNotDo: broad repeated audit, product code change, public payload change, runtime lifecycle hardening
managedOutput: problem-ledger.md and run-index.md under docs/plan/harness-problem-checker/ after the run
```
