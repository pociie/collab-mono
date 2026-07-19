# Downstream Websocket Parity Production Evidence Task

## Purpose

Open the P3 patch evidence task for `downstream_websocket_parity` without opening feature code.

P3 is waiting for production-like provider/model/workspace evidence. The TypeScript event-envelope comparison rule, socket capture helper, and stored evidence comparison runner already exist. This task records the missing live evidence workflow so the next loop captures comparable CLI/socket records before classifying drift.

## Evidence Task Packet

| Field | Value |
|---|---|
| `selectedCandidate` | `downstream_websocket_parity` |
| `promotionDecision` | `open_patch_evidence_task` |
| `taskState` | `completed / repeat_stop` |
| `ownerModule` | `chat-gateway` for transport evidence; future drift owner is decided by the comparison classification. |
| `changedArtifact` | Production-like CLI/socket evidence records, comparison report, and generated promotion intake draft. No product TypeScript artifact changes in this task. |
| `typescriptHandoffTarget` | `chat-gateway` only if the comparison proves publication or mediation drift; otherwise `not_applicable_support_only`. |
| `moduleExecutionFlowBinding` | `socket ingress -> SubmitPrompt -> publication envelope` compared with `CLI ingress -> SubmitPrompt -> TerminalChatClient evidence`. |
| `acceptanceScenario` | Same provider/model/workspace prompt-run produces comparable CLI and socket event-envelope evidence, then the comparison runner classifies no drift, patch-owned drift, public contract gate, missing capture evidence, or out-of-scope identity. |
| `runtimeImpact` | `none` for this task. Reclassify only if drift originates in runtime preparation or model execution. |
| `publicSurfaceImpact` | `none` unless the comparison proves a public payload shape request, which must become `public_contract_gate_required`. |
| `patchEvidencePlan` | Capture socket evidence and CLI evidence for the same scenario identity, run the stored evidence comparison runner with `--intake-output`, validate the generated intake draft, then attach the comparison report to the next packet. |
| `typescriptTestScope` | No product test for this task. Future tests are justified only for a proven publication/mediation regression or accepted public contract gate. |
| `validationCommands` | CLI evidence capture command, socket evidence capture method, comparison runner, promotion intake validator, `validate-runners`, packet checker, and link checks. |
| `nextPacket` | If classified as `patch_owned_drift`, open a focused `chat-gateway` patch regression. If classified as `public_contract_gate_required`, open public contract gate. If classified as `no_drift`, record and defer feature code. If classified as `missing_capture_evidence` or `out_of_scope`, recapture evidence. |

## Scenario Identity

Use exactly one shared identity across CLI, socket, comparison, and intake evidence.

| Identity Field | Required Rule |
|---|---|
| `scenarioId` | Stable id for the prompt-run scenario, for example `socket_work_directory_edit_smoke`. |
| `providerId` | Same provider in CLI and socket records. |
| `model` | Same model in CLI and socket records. |
| `workspacePath` | Same workspace path in CLI and socket records. |
| `plan` | Point at this evidence task or the selected patch scenario packet. |
| `runId` | May differ per capture, but should share a comparable prefix. Matching user-supplied `runId` values are not direct same-run proof unless the evidence also records paired same-execution capture proof. |

If these fields do not match, the comparison is out of scope and must not classify drift.

## Capture Workflow

First create CLI evidence for the selected scenario:

```sh
mkdir -p tmp/harness/downstream-websocket-parity
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "<scenario prompt>" \
  --provider "<provider-id>" \
  --model "<model-id>" \
  --workspace "<workspace path>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>-cli" \
  --plan "docs/plan/harness/downstream-websocket-parity-production-evidence-task.md" \
  --evidence-json tmp/harness/downstream-websocket-parity/cli-evidence.json \
  --json
```

Then capture socket evidence for the same scenario through the existing gateway flow. The executable runner from [Downstream Websocket Parity Socket Evidence Runner Slice](./downstream-websocket-parity-socket-evidence-runner-slice.md) uses `ChatGateway.handleSendChatPrompt` with the same parsed request fields and writes side-channel socket evidence JSON:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js \
  --content "<scenario prompt>" \
  --provider "<provider-id>" \
  --model "<model-id>" \
  --workspace "<workspace path>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>-socket" \
  --plan "docs/plan/harness/downstream-websocket-parity-production-evidence-task.md" \
  --evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json \
  --json
```

Do not add scenario, loop, patch, or evidence metadata to `SubmitPromptRequest`. The runner keeps evidence identity in the side-channel evidence record only.

If the question is whether CLI-style terminal evidence and socket evidence can be compared for the exact same prompt execution, use the paired evidence runner. It parses the CLI request once, invokes `ChatGateway.handleSendChatPrompt` once, tees emitted events into CLI-style terminal evidence and socket evidence, records the shared `capturedEvidence.directDownstreamParityEvidence.kind = paired_cli_socket_same_execution` plus `captureId`, then optionally writes the comparison and intake:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run paired-evidence -- \
  --content "<scenario prompt>" \
  --provider "<provider-id>" \
  --model "<model-id>" \
  --workspace "<workspace path>" \
  --scenario "<scenario-id>" \
  --patch-run-id "<run-id>" \
  --plan "docs/plan/harness/downstream-websocket-parity-production-evidence-task.md" \
  --cli-evidence-json tmp/harness/downstream-websocket-parity/cli-evidence.json \
  --socket-evidence-json tmp/harness/downstream-websocket-parity/socket-evidence.json \
  --comparison-json tmp/harness/downstream-websocket-parity/comparison.json \
  --intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json \
  --capture-id "<capture-id>" \
  --json
```

Do not use two sequential live CLI/socket executions as direct same-run proof. Sequential executions can still vary by model/runtime branch even when they share a process, scenario id, or user-supplied run id.

Finally compare the stored records and validate the generated intake:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js \
  --cli-evidence tmp/harness/downstream-websocket-parity/cli-evidence.json \
  --socket-evidence tmp/harness/downstream-websocket-parity/socket-evidence.json \
  --output tmp/harness/downstream-websocket-parity/comparison.json \
  --intake-output tmp/harness/downstream-websocket-parity/promotion-intake.json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/downstream-websocket-parity/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

Also keep the runner/source and document gates green:

```sh
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate-runners --plan-dir docs/plan/harness --format json
python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-production-evidence-task.md
```

## Classification Rules

| Comparison Classification | Decision |
|---|---|
| `no_drift` | Record the comparison and do not open feature code from this result alone. |
| `patch_owned_drift` | Open a focused `chat-gateway` patch-owned drift regression only after the validated intake cites the evidence files and comparison report. |
| `public_contract_gate_required` | Stop and open a public contract gate before any public socket payload change. |
| `missing_capture_evidence` | Recapture CLI and socket records with complete `eventEnvelopeSummary` fields. |
| `out_of_scope` | Re-select or recapture the scenario so provider/model/workspace identity matches. |

If drift originates in runtime preparation, model execution, or route meaning rather than publication, reclassify the next packet to the owning module instead of editing socket code.

## Evidence Quality Checklist

| Requirement | Required Evidence |
|---|---|
| Production-like scenario | Uses real provider/model/workspace state relevant to the suspected downstream parity risk. |
| Comparable records | CLI and socket records share scenario id, provider, model, and workspace. |
| Value-free comparison | Event labels and envelope keys are compared; prompt text and AI output values are not copied into reports. |
| Regression handoff | Drift result names a future focused command, fixture, or test before product code changes. |
| Public contract boundary | Top-level socket payload changes are never made from this task alone. |

## P3 Local Patch Evidence Triage

Local evidence inspection on 2026-07-09 checked whether the current P3 artifacts can open a focused `chat-gateway` drift fix.

| Evidence Source | Local Observation | Decision |
|---|---|---|
| Failure parity smoke | CLI/socket failure-path records exercise the capture -> compare -> intake path, but the comparison remains `missing_capture_evidence` because complete event-envelope evidence is absent. | Keep as gate validation only. Do not open drift fix. |
| Live Codex CLI/socket pair | `tmp/harness/live-p3-codex-parity/comparison.json` compares complete event envelopes and reports `coordination_requested`, `negotiation_session_started`, `run_trace_event.context_assembly`, and `run_trace_event.guardrail` count differences. The classification is `missing_capture_evidence` because the pair used independent live run ids and count-only differences cannot separate transport drift from model/runtime branch variation. | Keep as capture refinement evidence. Do not open product drift fix from this pair. |
| Live Codex same-identity no-drift pair | `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out/comparison.json` compares complete CLI/socket event envelopes for `scenarioId = p3_live_codex_cli_socket_parity`, `provider = codex`, `model = gpt-5.5`, and the same copied workspace. The comparison reports `status = match`, `classification = no_drift`, `decisionClassification = no_drift`, `comparedEventCount = 29`, and no findings. The generated `promotion-intake.json` validates. | Record as production-like patch evidence and defer product parity work from this scenario. Do not open feature code or public payload changes from a no-drift comparison. |
| Live plan-doc Codex CLI/socket pair | `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/out/comparison.json` compares CLI/socket event envelopes for `scenarioId = p3_plan_doc_route_runtime_trace`, `provider = codex`, `model = gpt-5.5`, and the same minimal workspace while `artifact-component-behavior-target-evidence-task.md` plus current-state were supplied through `--file` refs. The comparison reports `status = inconclusive`, `classification = missing_capture_evidence`, `decisionClassification = missing_capture_evidence`, `comparedEventCount = 39`, and 7 count-drift findings. The generated `promotion-intake.json` validates after the comparator preserves the `directDownstreamParityEvidence` missing-evidence gate. | Record as plan-document prompt-run evidence and keep P3 in capture mode. Do not open product code from this independent live pair; the next evidence must be direct same-run, repeated-stable, deterministic shared replay, or an explicit public contract gate. |
| Plan-doc live-derived shared replay | `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay/comparison.json` derives value-free replay evidence from the stored plan-doc CLI/socket envelope summaries under `runId = shared-replay-from-plan-doc-p3`. The comparison reports `status = drift_detected`, raw `classification = patch_owned_drift`, `decisionClassification = source_bound_replay_decision_required`, `directDownstreamParityEvidence: source-bound replay only`, `comparedEventCount = 39`, and the same 7 count-drift findings. The generated `promotion-intake.json` validates. | Preserve as meaningful replay evidence for the plan-document prompt-run scenario. Because the replay source is an independent live pair, default to `defer_product_patch_until_direct_or_repeated_evidence`; do not open product code directly from this replay. |
| Repeated plan-doc Codex CLI/socket pair | `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace-repeat-1/out/comparison.json` repeats `scenarioId = p3_plan_doc_route_runtime_trace` with `provider = codex`, `model = gpt-5.5`, the same minimal workspace, and the same `--file` plan refs. The comparison reports `status = inconclusive`, `classification = missing_capture_evidence`, `decisionClassification = missing_capture_evidence`, `comparedEventCount = 76`, and 7 count-drift findings: `chat_reply_delta`, `chat_trace_event`, `coordination_requested`, `negotiation_session_started`, `run_trace_event.context_assembly`, `run_trace_event.guardrail`, and `run_trace_event.model_started`. The generated `promotion-intake.json` validates. | Record as repeated capture evidence, but not repeated-stable product proof: the comparator still identifies a single independent live CLI/socket pair and preserves `directDownstreamParityEvidence: missing`. Keep P3 in capture/classifier mode. |
| Paired direct plan-doc Codex smoke | `tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/comparison.json` was regenerated with `npm --prefix apps/components/generic-sub-domain/chat-gateway run paired-evidence` after the runner was corrected to invoke `ChatGateway.handleSendChatPrompt` once and tee the same emitted events into CLI-style and socket evidence. Both evidence records carry `capturedEvidence.directDownstreamParityEvidence.kind = paired_cli_socket_same_execution` and `captureId = p3-paired-direct-proof-smoke`. The comparison reports `status = match`, `classification = no_drift`, `decisionClassification = no_drift`, `comparedEventCount = 30`, `findingCount = 0`, and the generated `promotion-intake.json` validates as `reject_or_defer`. | Record as direct same-execution no-drift evidence. This closes the current P3 product patch path for that smoke; do not open product code from it. Keep independent-run/source-bound replay drift as classifier evidence unless a new direct/repeated scenario proves non-`no_drift` or a public contract gate is selected. |
| Paired narrow plan-context Codex run | `tmp/harness/downstream-websocket-parity/20260711-p3-paired-narrow-plan-context-file-ref/out/comparison.json` uses only this P3 evidence task as the attached plan context in an isolated workspace. The selected plan file was copied under the workspace before running `--file`, so context resolved with readable content. The comparison reports `status = match`, `classification = no_drift`, `decisionClassification = no_drift`, `comparedEventCount = 28`, `findingCount = 0`, and the generated `promotion-intake.json` validates as `reject_or_defer`. A preceding run at `20260711-p3-paired-narrow-plan-context/out` also validated as `no_drift`, but the model could not read the plan because the file was not present under the workspace. | Record as direct same-execution no-drift evidence and as an operating rule for future prompt-run checks: isolated `--file` refs must be workspace-readable before model behavior is judged. This is not transport drift and does not open product code. |
| Paired harness artifact-readiness continuation run | `tmp/harness/downstream-websocket-parity/20260711-p3-paired-harness-artifact-readiness-continuation/out/comparison.json` uses the paired evidence runner with selected artifact-readiness/P3 plan refs copied into the isolated workspace before `--file` resolution. The comparison reports `status = match`, `classification = no_drift`, `decisionClassification = no_drift`, `comparedEventCount = 27`, `findingCount = 0`, and `directDownstreamParityEvidence: direct same-run CLI/socket capture`. The generated `promotion-intake.json` validates as `reject_or_defer`. The model response asked for more context because confidence was below threshold, which is an operating-scope/model-context signal rather than transport drift. | Record as another direct same-execution no-drift P3 evidence result. Do not open product code, public socket payload changes, route meaning changes, runtime behavior changes, or prompt request shape changes from this run. |
| Deterministic shared replay | `tmp/harness/p3-shared-replay/out/comparison.json` classifies `coordination_requested` and `run_trace_event.guardrail` differences as `patch_owned_drift`, and the generated intake validates. The fixture is synthetic and does not call `SubmitPrompt`; it proves the replay/comparator/intake path, not live product drift. | Use only after selecting a meaningful replay script or replayed capture. Do not treat the current synthetic fixture alone as live drift proof. |
| Live-evidence-derived shared replay | `tmp/harness/p3-live-derived-shared-replay/out/comparison.json` is generated from the stored live CLI/socket `eventEnvelopeSummary` records under replay id `shared-replay-from-live-p3-codex`. It reconstructs only event labels, envelope keys, and nested trace event types, records `sharedReplaySource.independentRunPair = true` plus `expectedBehaviorDecisionRequired = true`, then validates as `patch_owned_drift` with the same observed count differences. | Meaningful replay evidence is now selected for P3 patch triage. The next allowed move is [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md), which cites this replay output and preserves public payload plus `SubmitPromptRequest` guardrails; do not edit product code directly from the replay writer. |
| Public payload boundary | Current validated drafts keep `publicSurfaceImpact: none` and preserve `SubmitPromptRequest`/public payload guardrails. | Public payload changes remain closed; any payload expansion requires a separate public contract gate. |

Current conclusion: P3 has an executable patch-evidence toolchain, one selected live-evidence-derived shared replay, one production-like same-identity Codex CLI/socket pair that classifies as `no_drift`, one plan-document prompt-run pair that validates as `missing_capture_evidence` because independent live runs produced count-only differences, one plan-doc live-derived shared replay that validates as raw `patch_owned_drift` with `decisionClassification = source_bound_replay_decision_required` plus `directDownstreamParityEvidence: source-bound replay only`, one repeated plan-doc capture that again validates as `missing_capture_evidence` with `directDownstreamParityEvidence: missing`, and multiple paired direct captures that validate as `no_drift` with paired same-execution proof, including `20260711-p3-paired-harness-artifact-readiness-continuation`. [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md) remains useful as source-bound classifier evidence, but the current direct paired evidence defers product parity work. Isolated prompt-run behavior checks must ensure `--file` refs are readable from the workspace before interpreting the model response; a low-confidence request for more context is an operating-scope/model-context result, not transport drift. Neither the `20260711-143000-p3-live-codex-cli-socket-parity` no-drift pair, the `20260711-p3-plan-doc-route-runtime-trace` missing-capture/source-bound replay pair, the repeat-1 missing-capture pair, nor the paired direct no-drift captures justify product code. If a future patch scenario cannot name the owner, changed artifact, event publication difference, regression command, and public contract guardrails from direct/repeated non-`no_drift` evidence, keep P3 as `patch_evidence_required` or defer after `no_drift` evidence, then proceed to P4 only as lifecycle evidence.

## Local Failure Parity Smoke

A local unavailable-team-service smoke can exercise the P3 capture, comparison, and intake path, but it is not production-like provider/model/workspace evidence.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p3_failure_parity_smoke` |
| CLI evidence status | `captured_by_chat_gateway_cli` |
| Socket evidence status | `captured_by_chat_gateway_socket` |
| Comparison status | `inconclusive` |
| Comparison classification | `missing_capture_evidence` |
| Findings | CLI record reported `selected_route_not_emitted`; socket record reported `diagnostic_trace_not_emitted`. |
| Generated intake decision | `open_patch_evidence_task` for `downstream_websocket_parity`. |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated intake draft. |

This result proves the P3 evidence decision path can preserve failure capture signals and keep product code closed. It does not prove downstream websocket drift, because the records are failure-path records and the comparison still lacks complete envelope evidence.

## Direct/Repeated Evidence Gate

Before any P3 patch evidence task can become product parity work, the intake must name all of these fields:

| Required Evidence | Meaning |
|---|---|
| Same scenario identity | CLI and socket records share the same scenario identity, such as provider/model/workspace and shared run id. |
| Direct or repeated proof | Evidence is direct same-run CLI/socket capture or repeated-stable live capture. Direct same-run requires paired same-execution capture proof, not just matching `runId` values. Source-bound replay does not satisfy this field. |
| Comparison classification | The stored evidence comparator reports `patch_owned_drift`, `missing_capture_evidence`, `public_contract_gate_required`, `no_drift`, or `out_of_scope`. |
| Guardrails | `SubmitPromptRequest` and public socket payload shape remain preserved unless a separate public contract gate is opened. |

If the evidence is source-bound replay or live-evidence-derived replay, keep `expectedBehaviorDecisionGate = defer_product_patch_until_direct_or_repeated_evidence`. That lane can justify classifier acceptance or more evidence capture, but not product parity mutation.

## Live Codex Parity Drift Evidence

A same-scenario live Codex run produced complete CLI and socket records, then the stored evidence comparator classified the result as insufficient for a drift fix because the records came from two independent live runs.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p3_live_codex_minimal_response` |
| Provider/model/workspace | `codex` / `gpt-5.5` / local `Collab-harness-engineering` workspace |
| CLI evidence status | `captured_by_chat_gateway_cli` |
| Socket evidence status | `captured_by_chat_gateway_socket` |
| Comparison status | `inconclusive` |
| Comparison classification | `missing_capture_evidence` |
| Compared event count | `29` |
| Findings | `coordination_requested: cli=0; socket=1`; `negotiation_session_started: cli=0; socket=1`; `run_trace_event.context_assembly: cli=1; socket=2`; `run_trace_event.guardrail: cli=2; socket=3`. |
| Generated intake decision | `open_patch_evidence_task` for `downstream_websocket_parity`. |
| TypeScript handoff target | `chat-gateway` |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated intake draft. |
| Regression handoff | `prompt-run-event-envelope-evidence-comparator.test.ts` now preserves this independent-run count drift as evidence-capture work, and `prompt-run-event-envelope-parity.test.ts` protects nested trace type count classification. |

This result does not open a focused drift fix. It opens only a `chat-gateway` patch-evidence capture refinement path. It does not authorize route meaning changes, runtime behavior changes, prompt request shape changes, or public socket payload expansion.

The comparator was refined after this live run so repeated `run_trace_event` drift is reported by nested trace type, and single independent live-run count drift is not treated as patch-owned product drift. The next evidence target is a deterministic fixture, shared replay, or repeated stable live capture that can separate transport parity from model/runtime branch variation.

## Deterministic Shared Replay Evidence

A deterministic shared replay fixture now exercises the P3 comparison/intake path without live model nondeterminism. This is not production behavior evidence, but it proves the TypeScript replay writer can generate comparable CLI/socket evidence under one replay `runId`, run the comparator, and produce a validator-accepted intake.

| Field | Observed Result |
|---|---|
| `scenarioId` | `p3_shared_replay_coordination_drift` |
| Provider/model/workspace | `codex` / `gpt-5.5` / local `Collab-harness-engineering` workspace |
| CLI evidence status | `captured_by_chat_gateway_cli_shared_replay` |
| Socket evidence status | `captured_by_chat_gateway_socket_shared_replay` |
| Comparison status | `drift_detected` |
| Comparison classification | `patch_owned_drift` |
| Findings | `coordination_requested: cli=0; socket=1`; `run_trace_event.guardrail: cli=0; socket=1`. |
| Generated intake decision | `open_patch_evidence_task` for `downstream_websocket_parity`. |
| TypeScript handoff target | `chat-gateway` |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated intake draft. |
| Regression handoff | `prompt-run-shared-replay-evidence.test.ts` protects replay evidence generation; `prompt-run-event-envelope-parity.test.ts` and `prompt-run-event-envelope-evidence-comparator.test.ts` protect comparison classification. |

Use this shared replay route to test a selected event script or replayed capture before opening a drift fix. Do not treat the synthetic fixture alone as proof that the live socket path is wrong.

## Live-Derived Shared Replay Evidence

The live Codex pair above was insufficient as direct drift proof because it used independent live run ids. The current replay writer can now derive a shared replay script from those stored records by reading only `capturedEvidence.eventEnvelopeSummary`; prompt text, model output, and raw payload values are not copied into the replay output.

Command used:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js \
  --cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json \
  --socket-evidence tmp/harness/live-p3-codex-parity/socket-evidence.json \
  --run-id shared-replay-from-live-p3-codex \
  --output-dir tmp/harness/p3-live-derived-shared-replay/out
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

| Field | Observed Result |
|---|---|
| Replay id | `shared-replay-from-live-p3-codex` |
| Evidence source | `tmp/harness/live-p3-codex-parity/cli-evidence.json` and `tmp/harness/live-p3-codex-parity/socket-evidence.json` |
| Output directory | `tmp/harness/p3-live-derived-shared-replay/out` |
| Replay source metadata | `sharedReplaySource.kind = stored_event_envelope_summary`; `cliRunId = run-p3-live-codex-cli`; `socketRunId = run-p3-live-codex-socket`; `independentRunPair = true`; `expectedBehaviorDecisionRequired = true` |
| Comparator source signal | `promotion-intake.json` preserves `shared replay source signal` in `evidenceSearchPlan`, `expectedBehaviorDecisionGate` as a machine-readable gate, and `decisionClassification = source_bound_replay_decision_required`, so the next implementation must choose expected behavior before product code. |
| Comparison status | `drift_detected` |
| Comparison classification | `patch_owned_drift` |
| Decision classification | `source_bound_replay_decision_required` |
| Compared event count | `29` |
| Findings | `coordination_requested: cli=0; socket=1`; `negotiation_session_started: cli=0; socket=1`; `run_trace_event.context_assembly: cli=1; socket=2`; `run_trace_event.guardrail: cli=2; socket=3`. |
| Generated intake decision | `open_patch_evidence_task` for `downstream_websocket_parity`. |
| Intake validation | `harness_promotion_evidence_intake.py validate` accepted the generated intake draft. |
| Regression handoff | [Downstream Websocket Parity Live-Derived Replay Regression Slice](./downstream-websocket-parity-live-derived-replay-regression-slice.md) cites the generated comparison and requires the next code slice to decide whether the missing socket/CLI event publications are patch-owned mediation drift, accepted transport difference, or public contract work. |

This evidence changed the P3 action from "find any meaningful replay" to "preserve source-bound replay as classifier evidence." Product code, route meaning, runtime behavior, prompt request shape, and public socket payloads remain closed. The comparator gate recommends `defer_product_patch_until_direct_or_repeated_evidence` because the replay was derived from independent live run summaries, and [Downstream Websocket Parity Source-Bound Replay Classifier Slice](./downstream-websocket-parity-source-bound-replay-classifier-slice.md) records that as `decisionClassification = source_bound_replay_decision_required`. A later production-like same-identity CLI/socket comparison validates as `no_drift`, so the current P3 state is classifier acceptance plus no-drift defer evidence, not implementation.

## Information Needed If Local Evidence Is Insufficient

Ask only these targeted questions after capture is attempted:

| Question | Why It Is Needed |
|---|---|
| Which provider/model/workspace scenario should be captured? | P3 cannot prove downstream parity from synthetic boundary tests alone. |
| Which socket capture path should be used in the current environment? | The helper exists, but the production-like invocation may need project-specific setup. |
| Which event envelope mismatch matters to users? | Prevents adding regressions for harmless envelope differences. |
| Does the fix require public payload shape changes? | Determines whether `public_contract_gate` is required. |
| Which focused test or scenario should preserve a proven drift fix? | Ensures tests are added only for proven regression. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not encode socket parity into route meaning. |
| `agent-runtime` | Must not publish socket events or treat transport comparison as runtime behavior proof. |
| `chat-gateway` | Must not change public payloads or prompt request shape before drift classification. |
| patch/support tooling | Must not treat synthetic helper tests as production-like parity evidence. |

## Current Status

This patch evidence task has produced accepted P3 capture evidence for `p3_live_codex_minimal_response`, selected one live-evidence-derived shared replay for classifier triage, recorded one same-identity production-like `no_drift` comparison, recorded one plan-document prompt-run `missing_capture_evidence` comparison, recorded one plan-doc live-derived shared replay with `decisionClassification = source_bound_replay_decision_required`, recorded direct paired plan-context `no_drift` evidence with workspace-readable file refs, and recorded the `20260711-p3-paired-harness-artifact-readiness-continuation` direct paired `no_drift` continuation evidence. It has not opened a product drift fix by itself.

The local failure parity smoke validated the capture -> compare -> intake loop as a decision gate and classified the result as `missing_capture_evidence`. The later live Codex CLI/socket run produced complete records, but because it compared two independent live run ids, count-only differences are still classified as `missing_capture_evidence` with a validator-accepted `open_patch_evidence_task` draft targeting `chat-gateway` evidence capture. The 2026-07-11 plan-document prompt-run under `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/out` repeats that conclusion for actual `docs/plan/harness/` file refs: same scenario identity is preserved, but independent live execution creates count-only differences, so `directDownstreamParityEvidence` remains missing. The paired shared replay under `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay` preserves those value-free differences as raw `patch_owned_drift`, but because the source is an independent live pair it validates with `decisionClassification = source_bound_replay_decision_required`, not product permission. The repeat capture under `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace-repeat-1/out` used the same scenario, workspace, and plan refs, compared 76 event envelopes, and again validates as `missing_capture_evidence` because direct same-run or repeated-stable proof is still absent. The comparator now also rejects matching user-supplied `runId` values as direct proof unless both evidence records carry paired same-execution capture proof. The paired direct runner now records that proof only after a single `ChatGateway.handleSendChatPrompt` execution is teed into CLI-style and socket evidence; the plan-doc smoke at `tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out` validates as `reject_or_defer` with `decisionClassification = no_drift`, the narrower file-ref run at `tmp/harness/downstream-websocket-parity/20260711-p3-paired-narrow-plan-context-file-ref/out` validates the same no-drift result with readable workspace-internal plan context, and the artifact-readiness continuation run at `tmp/harness/downstream-websocket-parity/20260711-p3-paired-harness-artifact-readiness-continuation/out` validates as `reject_or_defer` / `no_drift` with 27 compared envelopes. The preceding narrow run without a copied workspace file is retained only as a setup warning: `--file` refs inside isolated workspaces must point to files that exist under that workspace before model behavior is judged. The deterministic shared replay runner can produce comparable evidence and a validator-accepted `patch_owned_drift` intake from either a selected fixture or value-free live evidence summaries, but source-bound replay remains classifier evidence. The same-identity Codex CLI/socket pair under `tmp/harness/downstream-websocket-parity/20260711-143000-p3-live-codex-cli-socket-parity/out` validates as `reject_or_defer` with `decisionClassification = no_drift`. Product code remains closed, and product runtime code remains closed; the next allowed P3 work requires a new direct/repeated scenario that proves non-`no_drift`, or an explicit public contract gate, while preserving `SubmitPromptRequest` plus public payload shape.
