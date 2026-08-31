# Harness Next Action Report Slice

## Purpose

This slice adds a support-lane report that summarizes the next harness feature-promotion action.

Goal:

```text
Make the current remaining promotion decision and targeted questions executable from one command.
```

The harness current state and remaining promotion decision packet already record why the next code slice should not open without targeted evidence. This support tool makes that state visible without requiring the operator to manually scan multiple documents.

This report is report-only support tooling. It does not validate product runtime behavior and must not become a hidden runtime gate.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `harness_next_action_report` |
| `ownerModule` | `harness-phase-contract / harness-engineering` |
| `acceptedBaseline` | [Harness Loop Phase Module Current State](./harness-loop-phase-module-current-state.md), [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md), [Harness Promotion Evidence Intake Slice](./harness-promotion-evidence-intake-slice.md), [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md) |
| `capabilityGap` | The next work item, candidate decisions, priority gate status, active evidence task documents, decision options, targeted questions, evidence intake fields, conditional candidate evidence, and product-code stop/go decision are spread across multiple planning documents and can be missed during the develop loop. |
| `contractChange` | Add and extend `artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py` as a report-only summary command with markdown and JSON output, aligned with the promotion evidence intake validator, all-candidate guidance command, chat-gateway build preflight, current P1/P2/P3/P4 CLI evidence capture commands, TypeScript evidence-intake runner commands, the P3 socket evidence capture runner command, the P3 deterministic and live-evidence-derived shared replay evidence runner commands, current priority gate status, a top-level `decisionGateSummary` that states whether product code is currently allowed, which targeted decision is next, when no live ask/decision packet remains and new evidence is required, and whether a validated safe defer decision is available, all current safe defer decisions through `currentSafeDeferDecisions`, P1-to-P2 continuation handling when the first gate says P1 planning evidence is complete and the next evidence action is to move or continue to P2, validator-accepted ask-decision draft paths, validated defer-decision draft paths, and lower-priority validated evidence draft paths with ready-to-run validation commands, active evidence task document summaries including acceptance scenario and patch evidence plan, active decision packet summaries only when a packet still needs an answer, allowed promotion decisions for each gate status, candidate-specific decision options including the P3 `expectedBehaviorDecisionGate` default defer decision, split P2 `artifact readiness` / `routing-context mediation` choices, and P2 escalation-only `lifecycle/A2A hardening evidence` / `public payload gate` choices, P2 behavior target handoff matrix and readiness output from [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), candidate guidance semantics where `possiblePromotionDecision` is the eventual promotion class and `allowedPromotionDecisions` is the current gate-compatible subset, immediate targeted decision order, evidence intake fields, conditional candidate evidence names `runtimePreparationOutputTarget`, `selectedAgentGrantBoundary`, `chatGatewayArtifactTargetBoundary`, `expectedBehaviorDecisionGate`, `directDownstreamParityEvidence`, and `lifecycleControlBoundary`, P2 helper-guided, selected `--behavior-target`, and `--bare` behavior-target template commands, runner evidence-signal requirements including the artifact grant-source signal and the A2A `lifecycleControlBoundary` signal, `validate-listed-drafts` for stale validated draft detection, and the shared `--plan-dir` invocation style used by evidence tooling. |
| `nonOwnerRules` | Product modules must not treat this summary as proof that a code slice is authorized. |
| `compatibilityPath` | Existing planning documents remain the source of truth; the script only reads and summarizes them. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required; this is support-lane workflow visibility. |
| `validationCommands` | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`, `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness`, `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json`, `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json`, packet checker, and harness link checks. |
| `regressionHandoff` | Not applicable; future product work must open its own feature or patch packet. |

## Classification

| Classification | Decision |
|---|---|
| `support_only` | selected; this is report-only workflow visibility. |
| `module_feature_slice` | rejected; no product module contract changes. |
| `projection_only` | rejected; no product read-model or diagnostic projection changes. |
| `patch_owned_drift` | rejected; no execution drift is claimed. |
| `needs_patch_evidence` | not selected for this support tool; remaining candidates may still need patch evidence. |
| `public_contract_change` | rejected; no public payload or external contract change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle, hard gate, or A2A behavior. |

## Changed Artifacts

| Artifact | Change |
|---|---|
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_priority_gate_policy.py` | Defines the shared P1/P2/P3/P4 priority gate candidates, gate statuses, and gate-compatible promotion decisions used by next-action reporting, promotion intake validation, and packet checking. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py` | Adds focused unittest coverage for the shared priority gate policy so `evidence_gated` cannot authorize `open_module_feature_slice` while `ready_for_intake` and bounded `projection_ready` gates can. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_evidence_signal_policy.py` | Defines the shared evidence signal expected from each TypeScript evidence runner so reporting and intake validation use the same signal vocabulary. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py` | Adds focused unittest coverage for mapping known runner commands to their required evidence signals. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py` | Reads current-state, remaining decision follow-up, evidence intake docs, the P2 behavior target handoff matrix, open `*-evidence-task.md` docs, and unconsumed decision packets with `Decision Question` sections, then prints selected work item, candidate decisions, priority order, priority gate status, validator-accepted ask-decision draft paths, validated defer-decision draft paths, lower-priority validated evidence draft paths, all current safe defer decisions, current loop result, and validation commands, active evidence task summaries with acceptance scenario and patch evidence plan, active decision packet summaries only for live packets, gate-compatible allowed promotion decisions, additional considerations, candidate-specific decision options including the P3 `expectedBehaviorDecisionGate` default defer choice, separate P2 `artifact readiness` / `routing-context mediation` choices, and P2 escalation-only `lifecycle/A2A hardening evidence` / `public payload gate` choices, P2 behavior target handoff rows plus target readiness rows with owner/status/missing evidence/next action, decision-state fingerprint, repeat-stop recommendation, immediate targeted decisions from the decision follow-up packet, targeted questions, evidence intake fields, conditional candidate evidence from the intake slice, runner evidence-signal requirements, candidate guidance/schema/guided-template/validate commands, P2 helper-guided, selected `--behavior-target`, and `--bare` behavior-target template commands, runner-command validation, listed-draft revalidation, chat-gateway build preflight, P1/P2/P3/P4 CLI evidence capture commands, P1/P2/P3/P4 TypeScript evidence-intake commands, the P3 socket evidence capture runner command, the P3 deterministic and live-evidence-derived shared replay evidence runner commands, and the TypeScript handoff guardrail as markdown or JSON. Candidate guidance must keep `possiblePromotionDecision` separate from the currently gate-compatible `allowedPromotionDecisions` so an `evidence_gated` candidate cannot look product-code-ready. When the first priority gate is P1 and its next evidence action says to move or continue to P2, `decisionGateSummary.nextDecision` reports the P2 behavior-target question instead of re-surfacing the already bounded P1 planning question. When one evidence task is selected, `decisionGateSummary.nextDecision` reports `Active Evidence Task: <candidate>` and `repeatStopRecommendation.recommendedResult = opened_patch_evidence_task`, so the loop continues the named capture/validation workflow instead of falling back to P2. When all validated ask-decision drafts and active decision packets have been consumed and no evidence task is selected, `decisionGateSummary.nextDecision` reports `New Evidence Required` so completed P2 work and validated P4 worker-budget/rollback stops are not reopened by fallback wording. `currentLoopResult` extraction is bounded to the first `Field` / `Value` table in `## Current Loop Result`, so later diagnostic or audit tables in that section cannot become loop-result keys. Accepts the existing positional plan directory and the evidence-tool-compatible `--plan-dir` option. |
| `artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | Adds focused unittest coverage for report extraction, priority order, priority gate status, validated ask-decision draft extraction/output with validation commands, validated defer-decision draft extraction/output with validation commands, all current safe defer decision output, validated P3/P4 evidence draft extraction/output with validation commands, decision-state fingerprint and repeat-stop recommendation output, `currentLoopResult` first-table-only extraction when later subsection tables exist, P4 lifecycle/tool-boundary hardening requirements, active evidence task summaries, active decision packet extraction/output, active-task acceptance scenario and patch evidence plan preservation, allowed promotion decisions for the gate status, additional considerations, decision options including the P3 `expectedBehaviorDecisionGate` default defer choice, split P2 gateway behavior targets, and P2 escalation-only `lifecycle/A2A hardening evidence` / `public payload gate` choices, P2 behavior target handoff matrix/readiness extraction/output, immediate targeted decision extraction/output, P1-to-P2 `decisionGateSummary.nextDecision` selection, `New Evidence Required` reporting after consumed ask/decision packets, evidence intake fields, conditional candidate evidence extraction/output, runner evidence signals including `runtime grant source evidence signal` and A2A `lifecycleControlBoundary`, guidance/schema/template/P2 selected `--behavior-target`/P2 `--bare` template/validate/runner-command validation output, chat-gateway build preflight output, P1/P2/P3/P4 CLI capture command output, P1/P2/P3/P4 evidence-intake command output, P3 socket evidence capture command output, P3 deterministic and live-evidence-derived shared replay evidence command output, markdown output, JSON output, plan-dir option compatibility, gate-compatible promotion decision output, and TypeScript handoff guardrail output. |
| Harness planning docs | Register this support slice and validation command. |

## Report Output Contract

The report must expose a top-level `decisionGateSummary` in JSON and a `Decision Gate Summary` section in markdown before candidate details.

`workItem` is a live-board summary, not product-code permission. When no decision packet, ask-decision draft, or evidence task is active, the live board may set `workItem.classification = no_active_work_item`; in that state `decisionGateSummary.nextDecision.title = New Evidence Required` is the controlling next action and completed evidence packets, including validated P4 worker-budget and rollback stop packets, must not be treated as selected work.

| Field | Meaning |
|---|---|
| `productCodeAllowed` | `true` only when a current priority gate allows `open_module_feature_slice`; otherwise `false`. |
| `reason` | Short explanation for why product code is allowed or still closed. |
| `firstGate` | The highest-priority current gate, including candidate, gate status, and allowed promotion decisions. |
| `nextDecision` | The targeted decision or active evidence task that must be handled before product code can open, or `New Evidence Required` when no live ask-decision draft, active decision packet, or active evidence task remains. Usually this is the first immediate targeted decision. If an evidence task is selected, this must point to that task's acceptance scenario and patch evidence plan. If the first priority gate is P1 and its next evidence action says to move or continue to P2, this must be the P2 behavior-target question so the loop does not reopen completed P1 planning evidence. |
| `availableDeferDecision` | The highest-priority validated defer decision draft, if one exists. This is a safe non-promotion option, not product-code permission. |
| `currentSafeDeferDecisions` | Top-level JSON list and markdown section containing every current safe defer decision retained by the live board, not only the highest-priority compatibility value. This preserves simultaneous P2/P3/P4 closed-state decisions while product code remains closed. P1 is intentionally absent unless a future packet records a new P1 runtime output gap; completed `DynamicWorkflowPlan.architecture` planning evidence must not be converted into a synthetic safe-defer draft. |
| `guardrail` | The product-code guardrail from this report. |

This summary prevents the develop loop from reading lower-level evidence as permission to open code when every current gate still allows only patch evidence, targeted questions, or reject/defer.

## Current Loop Result Parsing Boundary

`currentLoopResult` is a compact status object, not a catch-all section parser. The report must read only the first markdown table in `## Current Loop Result`, whose header is `Field` / `Value`.

Any later subsection table under that heading, such as `### Repeated No-Progress Diagnosis` or `### Runtime Preparation Target Audit`, is explanatory plan material. Those rows may inform the human operator, but they must not become JSON keys in `currentLoopResult` or `decisionStateFingerprint.state.currentLoopResult`.

Expected keys are limited to the accepted loop-result fields recorded by the live board, such as `loopResult`, `candidate`, `safeDeferDraft`, `validatedDecision`, `validation`, `productCodeAllowed`, `decisionMeaning`, and `nextReopenCondition`.

## Repeat-Stop Usage Contract

The report output must be used as the first input for repeat detection before another broad harness audit starts.

The report exposes `decisionStateFingerprint` and `repeatStopRecommendation` in JSON and a `Repeat-Stop Recommendation` section in markdown. These fields are report-only execution aids. They do not authorize product code, runtime behavior, public payload changes, lifecycle behavior, or A2A execution.

Use these fields as the decision-state fingerprint:

| Fingerprint Field | Existing Report Surface |
|---|---|
| `productCodeAllowed` | `decisionGateSummary.productCodeAllowed` |
| `firstGate` | `decisionGateSummary.firstGate` |
| `nextDecision` | `decisionGateSummary.nextDecision` |
| `availableDeferDecision` | `decisionGateSummary.availableDeferDecision` |
| `currentSafeDeferDecisions` | `currentSafeDeferDecisions` |
| `p2BehaviorTargetReadiness` | `p2BehaviorTargetReadiness` |
| `validatedAskDecisionDrafts` | `validatedAskDecisionDrafts` |
| `validatedDeferDecisionDrafts` | `validatedDeferDecisionDrafts` |
| `currentLoopResult` | `currentLoopResult` |
| `activeDecisionPackets` | `activeDecisionPackets` |

If these fields are unchanged from the previous loop and no packet records `newEvidenceDelta`, `changedArtifactDelta`, or `decisionDelta`, the next-action report must be interpreted as a stop signal for broad discovery.

Required interpretation:

| Report State | Required Next Action |
|---|---|
| `activeEvidenceTasks` lists one selected task. | Continue that task's capture/comparison/intake validation workflow; do not ask older P2 fallback questions or open product code from the task alone. |
| `productCodeAllowed = false` and `availableDeferDecision` is present for the active gate. | Prefer `accepted_safe_defer` unless the user/project selects a stronger target. |
| `productCodeAllowed = false`, `currentSafeDeferDecisions` lists one or more current safe defer records, and no active evidence task exists. | Preserve those records as the current closed-state baseline. Do not discard lower-priority safe defers merely because `availableDeferDecision` names only one compatibility value. |
| `productCodeAllowed = false`, `validatedAskDecisionDrafts = []`, `activeDecisionPackets = []`, `activeEvidenceTasks = []`, and `nextDecision.title = New Evidence Required`. | Do not reopen completed P2/P3/P4 packets, including P4 worker-budget and rollback stop validation. Select a new target/scenario, choose a concrete evidence lane, or keep the validated safe defer. |
| P1 `DynamicWorkflowPlan.architecture` planning evidence is complete but no P1 safe defer appears in `currentSafeDeferDecisions`. | Treat that absence as intentional. Do not create a P1 defer draft from implemented planning evidence; open P1 again only with a different runtime output gap and a fresh target/scenario/owner artifact/validation path. |
| `workItem.classification = no_active_work_item`. | Treat the selected-work block as a closed-state marker. Do not infer an active task from historical `currentLoopResult`, completed evidence task packets, or safe-defer records. |
| `productCodeAllowed = false` and `nextDecision` is unchanged. | Ask that one targeted question or record `rejected_repeated_no_progress`; do not generate another broad template. |
| `p2BehaviorTargetReadiness` marks implemented P2 targets as closed: continuity, canonical planning, count-only diagnostics, advisory runtime preparation conditions, structured policy input, review-required package decisions, selected-agent grant narrowing, and internal artifact readiness summary. | Do not re-prove `skill_packages` material presence, continuity, canonical planning, count-only diagnostics, runtime preparation condition/policy/review-required decisions, selected-agent grant narrowing, or the completed artifact-readiness filled intake. |
| `activeDecisionPackets` excludes consumed P2/P4 packets after their selected answers complete. | Continue only from a live packet, a newly selected target question, or an explicit evidence lane instead of re-opening P1/P2 discovery. |
| Lower-priority validated evidence drafts exist while the first gate remains closed. | Keep them as continuity evidence; they do not override the first gate. |

The report may recommend commands, but commands are not progress by themselves. A command run counts as progress only if it creates one of these deltas:

- a new validated intake decision;
- a changed readiness status;
- a selected behavior target with owner/artifact/flow/scenario/impact/conflict/validation;
- a concrete patch evidence packet;
- a targeted user answer;
- a safe defer decision recorded as the current loop result.

`repeatStopRecommendation.recommendedResult` must use the same loop result vocabulary from [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md): `opened_module_feature_slice`, `opened_patch_evidence_task`, `accepted_safe_defer`, `asked_targeted_question`, `validated_existing_draft`, or `rejected_repeated_no_progress`. When `currentLoopResult.loopResult = accepted_safe_defer` already matches `availableDeferDecision.intakeDraft`, the report must recommend `validated_existing_draft` instead of asking the loop to accept the same defer draft again.

No additional report-only routing field should be added after this point unless a selected `support_only` packet names the failing checker/report contract and the TypeScript artifact it unblocks. In particular, do not add a field that simply chooses the next lower-priority lane after a safe defer. Once `repeatStopRecommendation` returns `validated_existing_draft` and `nextDecision.title = New Evidence Required`, the correct next action is outside this report: a targeted user/project answer, a concrete patch evidence scenario, a new selected target/scenario, or a module-owned TypeScript slice opened by a fresh filled intake.

Three-repeat correction rule:

| Repeated State | Required Interpretation |
|---|---|
| The same `decisionStateFingerprint` or same semantic state is observed for three consecutive loops. | The report is no longer asking for more report/checker/intake work. Treat the active problem framing as suspect and record `rejected_repeated_no_progress` unless a targeted answer or filled intake changes the gate. |
| `productCodeAllowed = false`, `activeEvidenceTasks = []`, and implemented P2 readiness statuses remain closed. | Do not reopen completed P2 implementation slices through report wording. The next valid move is a new target/scenario, safe defer, or lower-priority evidence lane explicitly selected by the project. |
| A command only revalidates the same draft and produces no new decision. | Count it as validation evidence, not progress. Do not add another report field to explain the same state. |

When this rule triggers, the active packet or live board must record `repeatCount`, `sameStateEvidence`, `wrongProblem`, `rootCause`, `planCorrection`, and `nextAllowedMove`. The report may surface the fingerprint, but the plan correction belongs in the live board or active decision packet.

## Validated Draft Reporting Contract

The report separates three continuity surfaces:

| Surface | JSON Field | Markdown Section | Meaning |
|---|---|---|---|
| Ask-decision continuity | `validatedAskDecisionDrafts` | `Validated Ask-Decision Drafts` | Highest-priority P1/P2 records that are already validator-accepted and can be used as the next targeted decision context. |
| Defer-decision continuity | `validatedDeferDecisionDrafts` | `Validated Defer Decision Drafts` | Validator-accepted non-promotion records that keep product code closed when the safe result is continuity/report-only behavior. |
| Current safe defer baseline | `currentSafeDeferDecisions` | `Current Safe Defer Decisions` | Live-board safe defer decisions that are already accepted as the current closed-state result across lanes. |
| Evidence continuity | `validatedEvidenceDrafts` | `Validated Evidence Drafts` | Lower-priority P3/P4 records that preserve patch or lifecycle evidence state without opening product code, runtime behavior, public payload changes, or A2A execution. |

Automation must treat `decisionGateSummary.productCodeAllowed` as the controlling field. A validated evidence draft can explain why a later evidence task exists, but it must not override the priority gate status or the product-code guardrail.

If a validated ask-decision draft is referenced by a consumed decision packet, the report must exclude it from `validatedAskDecisionDrafts`. Consumed ask drafts are historical evidence, not current targeted questions. This keeps completed P4 non-owner questions, material-present P2 supporting drafts, and the completed P2 behavior-target decision draft from competing with the current safe defer or a future newly selected target after their filled intakes have been implemented and the gates have closed.

The report must also read `Consumed Ask-Decision Drafts` from [Remaining Feature Promotion Decision Follow-Up](./remaining-feature-promotion-decision-follow-up.md). A draft listed there is historical even when it still validates. This is needed for P1 output-gap drafts that were consumed by a completed TypeScript planning slice rather than by a separate decision packet with `postCompletionGate`.

## Active Decision Packet Reporting Contract

The report must expose `activeDecisionPackets` in JSON and an `Active Decision Packets` section in markdown by reading packet documents with a `Decision Question` section.

Completed decision packets are not active even if they keep their historical `Decision Question` text. When a packet has a `Selected Answer` section with a `postCompletionGate`, the report must treat it as consumed implementation history and exclude it from `activeDecisionPackets`. This prevents completed non-owner projection decisions and completed P2 target decisions, such as the artifact-readiness decision, from reopening product code or appearing as live queue items after their filled intake has been consumed.

| Field | Meaning |
|---|---|
| `document` | The decision packet filename. |
| `title` | The packet title. |
| `featureSliceId` | The responsibility packet id. |
| `ownerModule` | The packet owner. |
| `decisionQuestion` | The concrete question to answer before opening product work. |
| `currentDecisionState` | Key/value summary from the packet's `Current Decision State` table. |
| `nextAction` | The packet's next action text. |

This section is a routing aid. It must not change `decisionGateSummary.productCodeAllowed` or turn an unanswered decision packet into product implementation permission.

## Conditional Evidence Reporting Contract

The report must surface the same conditional candidate evidence names enforced by the promotion intake slice and packet checker:

| Conditional Evidence | Planning Use |
|---|---|
| `runtimePreparationOutputTarget` | P1 evidence must identify the runtime preparation output affected by phase requirement material before `agent-runtime` feature work opens. |
| `selectedAgentGrantBoundary` | P2 evidence must identify whether artifact grants affect selected-agent behavior. |
| `chatGatewayArtifactTargetBoundary` | P2 evidence must identify whether the artifact target belongs in `chat-gateway` prompt-run preparation instead of an artifact-only support lane. |
| `expectedBehaviorDecisionGate` | P3 source-bound replay evidence must record the defer decision when direct product parity evidence is absent. |
| `directDownstreamParityEvidence` | P3 product parity work must carry same-scenario direct or repeated-stable downstream evidence. |
| `lifecycleControlBoundary` | P4 hardening work must identify the A2A/runtime lifecycle control boundary before product lifecycle behavior changes. |

These names are not new top-level intake fields. They must be recorded inside existing evidence fields, such as `evidenceSearchPlan`, `perspectiveFindings`, `moduleExecutionFlowBinding`, `rejectedEvidence`, `nonOwnerRules`, or `nextPacket`, so the report remains a workflow summary and does not become a hidden runtime contract.

## P2 Handoff Reporting Contract

The report must expose `p2BehaviorTargetHandoffs` in JSON and a `P2 Behavior Target Handoffs` section in markdown by reading the `Target To TypeScript Handoff Matrix` from [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md).

Each row must preserve:

| Field | Meaning |
|---|---|
| `behaviorTarget` | The exact P2 behavior target option. |
| `owner` | The owner module or `none for new product code`. |
| `candidateTypeScriptArtifact` | Candidate artifact(s) for the next slice after target selection. |
| `executionFlowBinding` | The real flow that would consume the changed artifact. |
| `evidenceStillNeeded` | Evidence still missing before product behavior can open. |
| `validationDirection` | Focused validation direction or no-product-test reason. |

This section is informational. It does not select the target and does not authorize product code.

## P2 Readiness Reporting Contract

The report must expose `p2BehaviorTargetReadiness` in JSON and a `P2 Behavior Target Readiness` section in markdown. This section translates the handoff matrix into current decision state so agents can stop repeating broad P2 audits.

| Field | Meaning |
|---|---|
| `behaviorTarget` | The exact P2 target from the handoff matrix. |
| `owner` | The owner copied from the handoff matrix. |
| `status` | Current report-only state, such as `implemented_report_only`, `requires_behavior_decision`, `requires_selected_agent_grant_decision`, or `requires_gateway_route_boundary`. |
| `missingEvidence` | The strongest currently missing evidence for that target. |
| `nextAction` | The next evidence or decision step required before a product slice can open. |

This section is not a planner override. `decisionGateSummary.productCodeAllowed` and `Priority Gate Status` still decide whether product code can open.

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not use this report to select route model changes. |
| `chat-gateway` | Must not use this report to change prompt-run behavior or public payloads. |
| `agent-runtime` | Must not use this report to promote report-only material into runtime behavior. |
| `harness-phase-contract / harness-engineering` | Must keep this report derived from docs and report-only. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Next action report focused tests pass, including `decisionGateSummary` extraction and markdown/JSON output. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | passed, 2026-07-10 |
| `decisionGateSummary.nextDecision` advances to the P2 behavior-target question when the first P1 gate says to move or continue to P2. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | passed, 2026-07-10 |
| Next action JSON reports `New Evidence Required` only when no active evidence task, ask-decision draft, or decision packet remains; once a concrete evidence lane is selected, the report lists that lane under `activeEvidenceTasks` instead of reopening completed P2 target work. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json`; inspect `decisionGateSummary.productCodeAllowed == false`, consumed asks/packets remain excluded, and either `activeEvidenceTasks == []` with `decisionGateSummary.nextDecision.title == New Evidence Required` or a selected evidence task is listed. | passed, 2026-07-11 |
| Next action report markdown prints `Decision Gate Summary` before lower-level candidate details, including `productCodeAllowed: false`, the first gate status, next targeted decision, and product-code guardrail. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness` | passed, 2026-07-10 |
| Next action report JSON prints machine-readable `decisionGateSummary` for agent automation, including `availableDeferDecision` when a validator-accepted safe non-promotion draft exists. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness --format json` | passed, 2026-07-10 |
| Next action report guidance exposes `validate-listed-drafts`, and the intake validator can revalidate every ask/defer/evidence draft that the report still lists as validator-accepted. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Next action report JSON and markdown expose `decisionStateFingerprint`, `currentLoopResult`, and `repeatStopRecommendation`, so repeated gate/readiness/draft state can resolve to `validated_existing_draft`, `accepted_safe_defer`, `New Evidence Required`, or a targeted question instead of another broad audit. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json \| rg -n "decisionStateFingerprint\|currentLoopResult\|repeatStopRecommendation\|validated_existing_draft\|New Evidence Required"` | passed, 2026-07-11 |
| Next action report parses only the first `Field` / `Value` table under `## Current Loop Result`, so later repeated-no-progress or runtime-preparation audit tables do not become `currentLoopResult` keys. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; direct unit coverage calls `parse_current_loop_result` with later subsection tables, and live JSON inspection uses `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json \| jq '.currentLoopResult \| keys'` | passed, 2026-07-11 |
| Next action report separates validator-accepted P1/P2 ask-decision continuity, P2 defer-decision continuity, and lower-priority P3/P4 evidence continuity through `validatedAskDecisionDrafts`, `validatedDeferDecisionDrafts`, and `validatedEvidenceDrafts`, while `decisionGateSummary.productCodeAllowed` remains the controlling gate. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness \| rg -n "Validated Defer Decision Drafts\|Validated Evidence Drafts\|artifact-component-continuity-defer\|productCodeAllowed\|nextDecision"` | passed, 2026-07-10 |
| Next action report filters consumed ask-decision drafts from `validatedAskDecisionDrafts`, so the completed P4 A2A CLI evidence summary question, consumed P2 material-present supporting draft, and completed P2 behavior-target decision draft cannot remain current asks after their follow-up packets consume them. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` and inspect `validatedAskDecisionDrafts == []` for the current docs | passed, 2026-07-11 |
| Next action report exposes P2 behavior target readiness statuses so agents can distinguish implemented report-only continuity from grant, hook, diagnostic, and gateway-boundary evidence gaps before selecting product work. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness \| rg -n "P2 Behavior Target Readiness\|implemented_report_only\|requires_selected_agent_grant_decision\|requires_gateway_route_boundary"` | passed, 2026-07-10 |
| Next action report excludes consumed decision packets that have a `Selected Answer` with `postCompletionGate`, so [A2A CLI Evidence Summary Decision Follow-Up](./a2a-cli-evidence-summary-decision-follow-up.md) and [Artifact Component Behavior Target Decision Follow-Up](./artifact-component-behavior-target-decision-follow-up.md) remain completion history and the active packet list is empty until a new target/evidence packet is selected. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` and inspect `activeDecisionPackets == []` for the current docs | passed, 2026-07-11 |
| Next action report returns `New Evidence Required` when consumed ask-decision drafts and consumed decision packets leave no live decision or selected evidence task to answer, and it does not reopen validated P4 worker-budget or rollback stop packets. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` and inspect `decisionGateSummary.nextDecision.title == New Evidence Required` only for the no-active-task fixture/state | passed, 2026-07-12 |
| Next action report returns `Active Evidence Task: <candidate>` and `opened_patch_evidence_task` when the live board selects one evidence task, so the loop continues P3/P4 capture work instead of reopening completed P2 decisions. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` and inspect `activeEvidenceTasks[0].selectedCandidate == downstream_websocket_parity`, `decisionGateSummary.nextDecision.title == Active Evidence Task: downstream_websocket_parity`, and `repeatStopRecommendation.recommendedResult == opened_patch_evidence_task` | passed, 2026-07-11 |
| Shared priority gate policy focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py` | passed, 2026-07-09 |
| Shared runner evidence signal policy focused tests pass. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py` | passed, 2026-07-09 |
| Shared runner evidence signal policy requires A2A intake runners to expose both `a2a policy evidence signal:` and `lifecycleControlBoundary`, and generated A2A intake drafts must preserve the lifecycle-control boundary before P4 hardening decisions. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py`; `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_promotion_evidence_intake.py`; `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py`; `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json` | passed, 2026-07-11 |
| Next action report focused tests pass, including P4 lifecycle/tool-boundary hardening requirement preservation, live-derived P3 replay command output, validated ask-decision/defer-decision/evidence draft output, active decision packet output, the P3 `expectedBehaviorDecisionGate` decision option, split P2 gateway behavior target options, P2 behavior target handoff matrix/readiness extraction/output, P2 helper-guided, selected `--behavior-target`, and `--bare` template command output, and conditional candidate evidence extraction/output. | `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | passed, 2026-07-10 |
| Next action report prints current selected work, candidate decisions, priority order, priority gate status, validator-accepted ask-decision drafts and lower-priority evidence drafts with validation commands, active evidence task summaries including scenario and evidence plan, active decision packet summaries, gate-compatible allowed promotion decisions, additional considerations, candidate-specific decision options including the P3 `expectedBehaviorDecisionGate` decision option and split P2 `artifact readiness` / `routing-context mediation` options, P2 behavior target handoff/readiness rows, immediate targeted decisions, targeted questions, evidence intake fields, conditional candidate evidence, runner evidence-signal requirements, candidate guidance/schema/guided-template/P2 selected `--behavior-target`/P2 `--bare` template/validate commands, chat-gateway build preflight, P1/P2/P3/P4 CLI capture commands, P1/P2/P3/P4 TypeScript evidence-intake commands, the P3 socket evidence capture runner command, the P3 deterministic and live-evidence-derived shared replay evidence runner commands, and TypeScript handoff guardrail as markdown. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness` | passed, 2026-07-10 |
| Next action report prints machine-readable JSON for agent automation with the same `--plan-dir` option used by evidence-intake tooling, including `conditionalCandidateEvidence`, `p2BehaviorTargetHandoffs`, `p2BehaviorTargetReadiness`, and `activeDecisionPackets`. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py --plan-dir docs/plan/harness --format json` | passed, 2026-07-10 |
| Reported evidence command surface is reachable after build. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --help`; `node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --help`; P1/P2/P3/P4 dist intake/comparator `--help` commands | passed, 2026-07-09 |
| Harness packet shape checker passes with no issues or warnings. | `python3 artifacts/loop-architecture/components/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| Harness planning links remain valid. | `for f in docs/plan/harness/*.md; do python3 artifacts/loop-architecture/scripts/check_loop_links.py "$f" || exit 1; done` | passed, 2026-07-09 |
| Report script and shared support policies compile. | `PYTHONDONTWRITEBYTECODE=1 python3 -m py_compile artifacts/loop-architecture/components/harness-engineering/scripts/harness_priority_gate_policy.py artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_priority_gate_policy.py artifacts/loop-architecture/components/harness-engineering/scripts/harness_evidence_signal_policy.py artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_evidence_signal_policy.py artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py artifacts/loop-architecture/components/harness-engineering/scripts/test_harness_next_action_report.py` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `harness-phase-contract / harness-engineering` owns the report-only script. | satisfied |
| Contract impact is explicit. | Adds support script only; no product/runtime contract changes. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent product modules from treating report output as implementation permission. | satisfied |
| Compatibility path exists. | Current planning docs remain the source of truth. | satisfied |
| Validation matches scope. | Focused script test, report command, packet checker, link checks, and compile check passed on 2026-07-09. | satisfied |
| Patch regression need is decided. | Not applicable for support-lane report. | satisfied |
| Current state is synchronized. | README, feature addition plan, and current-state link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A behavior, runtime behavior, or hard gate is introduced. | satisfied |

## Next Action

Run this report before opening another harness code slice:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness
```

Then compare remaining candidates before choosing a target:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py guide all --plan-dir docs/plan/harness --format markdown
```

Print the intake schema and create a candidate template. The generated template includes `candidateGuidance`, but it still must be filled and validated before opening feature, patch, or hardening work:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py schema --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template runtime_phase_requirement_consumption --plan-dir docs/plan/harness
```

For the current P2 behavior-target decision, use the helper-guided template to inspect the decision checklist, then use the `--bare` template as the finalized draft shell:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --behavior-target "<target>" --plan-dir docs/plan/harness
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py template artifact_component_promotion --bare --plan-dir docs/plan/harness
```

Validate that candidate guidance runner commands still point at the local TypeScript source files and validate their generated intake output:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
```

Validate that every draft still listed as validated exists and passes the current intake validator:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-listed-drafts --plan-dir docs/plan/harness --format json
```

Use JSON output when another tool or agent needs to consume the same state:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_next_action_report.py docs/plan/harness --format json
```

Validate a filled intake before opening feature, patch, or hardening work:

```sh
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate filled-intake.json --plan-dir docs/plan/harness --format json
```

When downstream websocket parity is selected, capture socket evidence for the same scenario, then compare stored CLI/socket evidence and validate the generated intake draft:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js --content "<scenario prompt>" --provider "<provider-id>" --model "<model-id>" --workspace "<workspace path>" --scenario "<scenario-id>" --patch-run-id "<run-id>-socket" --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json --json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence tmp/harness/downstream-websocket-parity/cli-evidence.json --socket-evidence tmp/harness/downstream-websocket-parity/socket-evidence.json --output tmp/harness/downstream-websocket-parity/comparison.json --intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/downstream-websocket-parity/promotion-intake.json --plan-dir docs/plan/harness --format json
```

When a deterministic downstream websocket replay is selected, write shared replay evidence and validate the generated intake:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js --fixture tmp/harness/p3-shared-replay/fixture.json --output-dir tmp/harness/p3-shared-replay/out
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json
```

When downstream websocket replay should be derived from already captured live CLI/socket evidence, write value-free shared replay evidence and validate the generated intake:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js --cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json --socket-evidence tmp/harness/live-p3-codex-parity/socket-evidence.json --run-id shared-replay-from-live-p3-codex --output-dir tmp/harness/p3-live-derived-shared-replay/out
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json
```

When P1/P2/P4 CLI evidence exists, generate the corresponding ask/defer intake before opening product code:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/phase-requirement-promotion-intake.js --cli-evidence tmp/harness/runtime-phase-requirement/cli-evidence.json --output tmp/harness/runtime-phase-requirement/promotion-intake.json
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/runtime-phase-requirement/promotion-intake.json --plan-dir docs/plan/harness --format json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/artifact-manifest-promotion-intake.js --cli-evidence tmp/harness/artifact-component/cli-evidence.json --material skill_packages --output tmp/harness/artifact-component/promotion-intake.json
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/artifact-component/promotion-intake.json --plan-dir docs/plan/harness --format json
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/a2a-runtime-policy-hardening-intake.js --cli-evidence tmp/harness/a2a/cli-evidence.json --output tmp/harness/a2a/promotion-intake.json
python3 artifacts/loop-architecture/components/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/a2a/promotion-intake.json --plan-dir docs/plan/harness --format json
```

Use the filled intake to ask targeted questions or select patch evidence before product code or product tests are added.

If the report output is used to open a feature slice, that slice must name:

- the TypeScript handoff target: `conversation`, `chat-gateway`, or `agent-runtime`;
- the changed TypeScript artifact;
- the execution flow binding, meaning the existing execution flow that consumes it;
- the focused TypeScript test scope or an explicit no-test reason tied to unchanged behavior.
