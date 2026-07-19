# Runtime Phase Requirement Output Gap Evidence Task

## Purpose

Open the P1 patch evidence task for `runtime_phase_requirement_consumption` without promoting product behavior.

This task exists because the current priority gate says P1 is important, but still `evidence_gated`. The next useful work is not another support audit and not direct `PrepareRuntimeExecution` consumption. The next useful work is to capture a concrete CLI/runtime scenario, generate a phase requirement promotion intake draft, and decide whether a real runtime output gap exists.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `runtime_phase_requirement_consumption` |
| `promotionDecision` | `open_patch_evidence_task` |
| `ownerModule` | `harness-plan-workflow` for this task; future behavior owner remains `agent-runtime`. |
| `changedArtifact` | Patch evidence scenario and generated promotion intake draft. No product TypeScript artifact changes in this task. |
| `typescriptHandoffTarget` | `agent-runtime` only if the generated evidence names a runtime preparation output gap. |
| `moduleExecutionFlowBinding` | Suspected future flow: `runtime preparation -> phase requirement trace -> CLI evidence summary -> promotion intake draft`. |
| `acceptanceScenario` | A selected prompt-run/runtime scenario emits or fails to emit phase requirement trace material, then explains whether current runtime preparation output is insufficient without direct phase requirement consumption. |
| `runtimeImpact` | `none` for this task; possible future impact is `runtime_preparation` only after evidence is accepted. |
| `publicSurfaceImpact` | `none` |
| `patchEvidencePlan` | Capture CLI harness evidence for one selected scenario, run the P1 intake runner, validate the generated draft, then record whether a runtime output gap is proven, missing, or user-dependent. |
| `typescriptTestScope` | No product test for this task. Future tests are justified only if a later `agent-runtime` feature slice changes runtime preparation behavior. |
| `validationCommands` | CLI evidence capture command, P1 intake runner command, promotion intake validator, `validate-runners`, packet checker, and link checks. |
| `nextPacket` | If evidence proves a gap, open an `agent-runtime` feature slice. If evidence is present but the output gap is unclear, ask a targeted user question. If phase requirement trace evidence is absent, reject or defer direct consumption. |

## Scenario Capture Commands

Use a scenario id that names the concrete prompt-run/runtime case being inspected.

```sh
mkdir -p tmp/harness/runtime-phase-requirement
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "<scenario prompt>" \
  --workspace "<workspace path>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>" \
  --plan "docs/plan/harness/runtime-phase-requirement-output-gap-evidence-task.md" \
  --evidence-json tmp/harness/runtime-phase-requirement/cli-evidence.json \
  --json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js \
  --cli-evidence tmp/harness/runtime-phase-requirement/cli-evidence.json \
  --output tmp/harness/runtime-phase-requirement/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/runtime-phase-requirement/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

Also keep the runner/source and document gates green:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/runtime-phase-requirement-output-gap-evidence-task.md
```

## Local Execution Readiness

Before running the CLI evidence capture, confirm the scenario can finish in the current environment.

| Required Input | Why It Is Needed | Current Handling |
|---|---|---|
| Concrete scenario prompt | The intake must tie phase requirement evidence to one prompt-run/runtime case. | Do not use a generic smoke prompt as promotion evidence. |
| Workspace path | Runtime preparation and trace material can depend on workspace context, artifacts, and local configuration. | Use the real workspace for the behavior being inspected. |
| Provider and model | The CLI route uses server runtime model adapters and may wait for external provider execution. | Select explicit `--provider` and `--model` when the default environment is ambiguous. |
| Environment credentials or local model availability | A missing provider credential or unavailable local model can produce environment evidence, not product evidence. | Classify as environment unavailable unless the failure itself is the accepted scenario. |
| Bounded run strategy | The CLI timeout is long enough for real model execution, so accidental long runs can slow the loop. | Use a known fast scenario or an external timeout wrapper when available. |
| Runtime output gap hypothesis | Phase requirement trace presence alone is not enough to open product code. | Name one insufficient output target from the checklist below before feature promotion. |
| Decision classification | Trace-present intake must remain an implementation decision gate, not product-code permission. | Treat `runtime_output_gap_decision_required` as "ask for one runtime output gap"; treat `phase_requirement_evidence_absent` as reject/defer. |

If these inputs cannot be supplied from local context, do not fabricate production evidence. Record the missing input and ask the targeted question instead.

## Evidence Decision Rules

| Observation | Decision |
|---|---|
| `phaseRequirementTraceSummary.observedCount` is `0`. | Keep direct consumption deferred. The evidence does not prove a runtime output gap. |
| Phase requirement trace is present with `decisionClassification = runtime_output_gap_decision_required`, but the scenario cannot name an insufficient runtime output. | Ask a targeted user question for the missing output gap before product code. |
| Phase requirement trace is present and one runtime output is insufficient. | Open a future `agent-runtime` feature slice only after the output gap names the changed TypeScript artifact, runtime preparation flow, acceptance scenario, and focused validation. |
| The desired change would block execution, create hard gates, or require persisted lifecycle state. | Stop and open lifecycle hardening instead of normal feature implementation. |
| The desired change would expose new public socket payload fields. | Stop and run the public contract gate. |

## Local Environment Probe

A local unavailable-team-service probe can verify that the P1 evidence runner and validator preserve a non-promotion decision, but it is not product evidence.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p1_output_gap_environment_probe` |
| CLI evidence status | `captured_by_chat_gateway_cli` |
| Prompt-run result | `chat_reply_error` with environment-level `fetch failed` evidence. |
| Phase requirement observation | `phaseRequirementTraceSummary.observedCount = 0` |
| Intake decision | `reject_or_defer` for `runtime_phase_requirement_consumption`. |
| Decision classification | `phase_requirement_evidence_absent`; absent trace evidence is not a runtime output gap. |
| TypeScript handoff target | `not_applicable_support_only` |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated draft. |

This result confirms the P1 capture -> intake -> validate path can reject direct runtime consumption when phase requirement trace material is absent. It does not prove a runtime output gap, and it must not open an `agent-runtime` feature slice.

## Local Trace-Present Probe

A later local fixture observes phase requirement trace material and validates the trace-present decision path. This narrows P1 from "trace material absent" to "trace material can be observed, but runtime output gap is still missing".

| Field | Observed Result |
|---|---|
| `scenarioId` | `phase-output-gap` |
| CLI evidence file | `tmp/harness/runtime-phase-requirement-output-gap/cli-evidence.json` |
| Trace observation | `capturedEvidence.phaseRequirementTraceSummary.observedCount = 1` |
| Decision classification | `runtime_output_gap_decision_required`; trace presence asks for a runtime output gap and does not approve direct consumption. |
| Phase ids | `review` |
| Decisions | `review_required: 1` |
| Intake draft | `tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json` |
| Intake decision | `ask_user_for_decision` for `runtime_phase_requirement_consumption`. |
| TypeScript handoff target | `agent-runtime` as a candidate owner after a runtime output gap is selected. |
| Intake validation | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |

This did not open direct `PrepareRuntimeExecution` behavior by itself. The decision classification is now recorded by [Runtime Phase Requirement Output Gap Decision Classifier Slice](./runtime-phase-requirement-output-gap-decision-classifier-slice.md). The selected `dynamic workflow plan` target was later implemented as `DynamicWorkflowPlan.architecture` planning evidence in [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md). The next P1 loop should not repeat generic trace-presence or dynamic-workflow planning discovery; it must choose a different runtime output gap target or keep P1 evidence-gated.

## Runtime Output Gap Checklist

A proven P1 gap must name exactly one first target:

| Output Target | Evidence Needed |
|---|---|
| Runtime manifest assembly | Which manifest field cannot be produced or diagnosed from current trace-only phase requirement material. |
| Guardrail decision | Which preparation guardrail decision needs phase requirement material and why report-only trace is insufficient. |
| Confidence decision | Which confidence outcome changes and why it is not just diagnostic commentary. |
| Dynamic workflow plan | Which workflow planning output is missing or wrong without phase requirement material, which architecture pattern should be selected, and what quality/speed/token trade-off, parallelism cap, aggregation rule, and anti-pattern guardrails apply. |
| Handoff package | Which downstream runtime handoff consumer needs phase requirement material as structured input. |
| Driver-facing diagnostic | Which driver-facing diagnostic is missing while public payloads remain unchanged. |

If none of these can be named, P1 remains evidence-gated and the loop should proceed to P2 rather than create more P1 support tooling.

## P1 Local Output Target Triage

Local source inspection on 2026-07-09 checked whether the trace-present fixture can select one runtime output target without additional user/project intent.

| Output Target | Local Observation | Decision |
|---|---|---|
| Runtime manifest assembly | `RuntimeExecutionPreparationInput` and `RuntimeExecutionPreparationResultMaterial` preserve optional `phaseRequirements`, but the generated intake still records `runtimeImpact: report_only` and does not name a manifest field that is currently insufficient. | Cannot select locally. Needs a concrete manifest output gap and acceptance scenario. |
| Guardrail decision | Runtime preparation already has guardrail trace material, and phase requirement material is projected separately as `source: 'report_only'`. No local evidence says the observed `review_required` phase must alter guardrail posture. | Cannot select locally. Needs a named guardrail decision and conflict/safety rule. |
| Confidence decision | Confidence trace and low-confidence transition material already exist independently. The trace-present phase requirement evidence does not say which confidence outcome should change. | Cannot select locally. Needs a confidence behavior target and focused `agent-runtime` assertion. |
| Dynamic workflow plan | Dynamic workflow plan trace material exists, and the selected P1 target is implemented by [Runtime Phase Requirement Dynamic Workflow Planning Slice](./runtime-phase-requirement-dynamic-workflow-planning-slice.md). `DynamicWorkflowPlan.architecture` now carries phase-derived pattern, trade-off, parallelism, aggregation, and guardrail evidence. | Implemented planning-output feature; do not reopen unless a new scenario requires behavior beyond planning evidence. |
| Handoff package | Handoff package trace and reload material already exist. The phase requirement evidence does not name a downstream handoff consumer that needs phase material as structured input. | Cannot select locally. Needs a handoff package field or consumer gap. |
| Driver-facing diagnostic | Phase requirement trace projection already provides driver-visible diagnostic evidence without public payload expansion. No missing diagnostic has been named beyond current trace summary/detail. | Keep as report-only unless a missing diagnostic is named. |
| Keep report-only trace projection | Current TypeScript behavior and the trace-present intake support this path: phase requirement material is observed, projected, summarized, and validated as `ask_user_for_decision` without behavior promotion. | This is the only locally proven state. If no output target is selected, P1 stays evidence-gated and the loop may proceed to P2 evidence only. |

Current conclusion: the P1 `dynamic workflow plan` target is implemented as planning-output behavior. Further P1 work must select a different runtime output target beyond trace projection and `DynamicWorkflowPlan.architecture`; otherwise continue to P2 as fallback.

## Live Codex Trace-Absent Probe

A live Codex prompt-run on 2026-07-11 checked the default prompt-run path without explicit phase requirement material.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p1_live_codex_phase_requirement_evidence` |
| Evidence directory | `tmp/harness/runtime-phase-requirement/20260711-151000-p1-live-codex-phase-requirement-evidence/out` |
| CLI evidence result | `chat_reply` with `provider = codex`, `model = gpt-5.5`, and no defects. |
| Phase requirement observation | `phaseRequirementTraceSummary.observedCount = 0`; phase ids, decisions, status counts, source counts, and trace totals are empty. |
| Generated intake | `promotion-intake.json` from `phase-requirement-promotion-intake.js`. |
| Decision classification | `phase_requirement_evidence_absent`. |
| Intake validation | `harness_promotion_evidence_intake.py validate tmp/harness/runtime-phase-requirement/20260711-151000-p1-live-codex-phase-requirement-evidence/out/promotion-intake.json --plan-dir docs/plan/harness --format json` returned `ok: true`. |
| Operational meaning | This live evidence confirms the trivial prompt-run path does not provide phase requirement trace material and must keep direct runtime consumption deferred. |

## Information Needed If Local Evidence Is Insufficient

Ask only these targeted questions after the capture and intake draft are inspected:

| Question | Why It Is Needed |
|---|---|
| Which phase requirement should affect runtime preparation beyond trace visibility? | Prevents turning all report-only requirement material into behavior. |
| Which current runtime preparation output is insufficient? | Selects the changed `agent-runtime` artifact. |
| What prompt-run/runtime scenario should pass after the change? | Provides the acceptance scenario. |
| Should the change remain diagnostic, affect runtime preparation, affect driver behavior, or wait for lifecycle hardening? | Keeps impact aligned with the guardrails. |
| Which focused TypeScript test should protect the changed behavior? | Ensures tests are added only for new behavior or a proven regression. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `chat-gateway` | Must not inject phase requirement material into prompt requests, runtime preparation requests, or public payloads from this task. |
| `conversation` | Must not construct or reinterpret runtime phase requirement material. |
| `agent-runtime` | Must not consume report-only phase requirement material as behavior until a later feature slice satisfies the gate. |
| `harness-phase-contract / harness-engineering` | Must not treat a generated intake draft as product behavior proof by itself. |

## Current Status

This patch evidence task is open. It records the next allowed P1 action, but it does not prove the runtime output gap yet.

Product code remains closed until the generated intake and scenario evidence can fill the promotion minimum.

Local readiness check on 2026-07-09 confirmed the TypeScript runner and validator path is available after `apps/components/generic-sub-domain/chat-gateway` build, but actual CLI evidence capture still needs a concrete scenario prompt, workspace, provider/model choice, and bounded execution strategy before it can be treated as P1 product evidence.

Local environment probe on 2026-07-09 produced CLI evidence and a validator-accepted P1 intake draft, but it classified the result as `reject_or_defer` with `decisionClassification = phase_requirement_evidence_absent` because no phase requirement trace material was observed. A later trace-present path supported the implemented dynamic workflow planning output. Any future P1 attempt still needs a real scenario that names a different runtime output gap target from the checklist above.

The local trace-present fixture at `tmp/harness/runtime-phase-requirement-output-gap/promotion-intake.json` now validates phase requirement trace presence as `ask_user_for_decision` with `decisionClassification = runtime_output_gap_decision_required`. The next P1 attempt should not repeat trace-presence discovery; it must choose the runtime output gap target, changed `agent-runtime` artifact, runtime impact, and validation, or keep direct consumption closed.
