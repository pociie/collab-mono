# Downstream Websocket Parity Evidence Comparison Runner Slice

## Purpose

This slice executes the next patch-evidence action for `downstream_websocket_parity`.

Goal:

```text
Give stored CLI/socket evidence files one TypeScript comparison runner before a drift fix, public contract gate, or feature slice is opened.
```

This is not a prompt-run feature implementation. It adds a `chat-gateway` TypeScript patch-evidence runner that reads existing CLI and socket evidence JSON files, compares their event-envelope summaries through the accepted parity rule, and writes a comparison report.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_evidence_comparison_runner` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md), [Downstream Websocket Parity Event Envelope Evidence Slice](./downstream-websocket-parity-event-envelope-evidence-slice.md), [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md) |
| `capabilityGap` | Event-envelope comparison and socket capture helpers existed, but a patch worker still lacked a TypeScript runner that compares stored CLI/socket evidence JSON files and records the classification plus validator-ready intake handoff material. |
| `contractChange` | Add and refine `prompt-run-event-envelope-evidence-comparator.ts` as a TypeScript patch-evidence runner with `promotionIntakeHint` and `promotionIntakeDraft` output plus focused tests, add `prompt-run-shared-replay-evidence.ts` as a shared replay evidence writer, and add `chat-prompt-paired-evidence-runner.ts` plus `paired-evidence-cli.ts` as a support-only paired capture runner. The shared replay writer can read a deterministic fixture or derive value-free replay events from stored CLI/socket `capturedEvidence.eventEnvelopeSummary` records under one replay `runId`. The paired runner parses one CLI-shaped request, invokes `ChatGateway.handleSendChatPrompt` once, tees the same emitted events into CLI-style terminal evidence and socket evidence, and writes matching `capturedEvidence.directDownstreamParityEvidence.kind = paired_cli_socket_same_execution` plus `captureId`. The comparator preserves comparison status, raw classification, decision classification, compared event count, finding count, finding names, scenario identity, and `directDownstreamParityEvidence` as draft evidence signals, breaks repeated `run_trace_event` count drift down by nested trace type, requires explicit paired same-execution capture proof before treating matching CLI/socket `runId` values as direct same-run evidence, and keeps missing-capture or source-bound drafts validator-compatible by preserving direct/repeated evidence status plus `SubmitPromptRequest` and public socket payload guardrails. No `SubmitPromptRequest`, public socket payload, route meaning, runtime preparation, model driver, or lifecycle behavior changes are made. |
| `nonOwnerRules` | `conversation` owns route meaning; `agent-runtime` owns runtime behavior; `chat-gateway` may compare transport evidence but must not widen public payloads or mutate prompt requests; patch tooling must not treat comparison output as feature approval. |
| `compatibilityPath` | Existing CLI and socket evidence records remain valid if they contain `capturedEvidence.eventEnvelopeSummary`. The runner reuses `comparePromptRunEventEnvelopeEvidence` and writes additive comparison evidence only. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Still required for full P3 promotion: a production-like provider/model/workspace socket run and comparable CLI evidence. This slice only supplies the stored-record comparison runner. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-evidence-comparator.test.ts prompt-run-event-envelope-parity.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; harness packet checker and link checks. |
| `regressionHandoff` | Future P3 patch work should write CLI and socket evidence files for the same scenario, run the comparator, validate `promotionIntakeDraft`, attach the comparison report, and open drift/public-contract/feature work only when the validated intake allows it. |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; live provider/model/workspace evidence is still required. |
| `projection_only` | selected for stored evidence comparison output. |
| `patch_owned_drift` | not selected until the comparison report classifies drift. |
| `module_feature_slice` | rejected; the runner does not change prompt-run behavior. |
| `public_contract_change` | rejected; `public_contract_gate_required` is reported, not implemented. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle, A2A, or hard gate behavior is introduced. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.ts` | Reads stored CLI/socket evidence JSON, compares event-envelope summaries, writes an optional comparison JSON report, maps classification to next action text, `promotionIntakeHint`, and validator-ready `promotionIntakeDraft`, and carries the value-free comparison signal, same-scenario identity signal, `directDownstreamParityEvidence` signal, plus optional shared replay source signal into draft evidence fields. | Patch evidence runner only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.test.ts` | Verifies stored evidence file comparison, output writing, value-free report content, comparison-signal preservation, source-signal preservation, `directDownstreamParityEvidence` signal preservation, no-drift, patch-drift, missing-capture, out-of-scope, and public-contract-gate intake hints/drafts, plus required argument validation. | Focused support/patch test. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-shared-replay-evidence.ts` | Reads a deterministic shared replay fixture or stored CLI/socket evidence summaries, writes CLI and socket side-channel evidence JSON with the same replay `runId`, runs the stored evidence comparator, and writes comparison plus promotion-intake JSON. Evidence-derived replay mode reconstructs only event labels, envelope keys, and nested trace event type, records `sharedReplaySource` with source run ids and `expectedBehaviorDecisionRequired`, and does not copy prompt text or payload values. | Patch evidence runner only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-shared-replay-evidence.test.ts` | Verifies deterministic shared replay evidence generation, live-evidence-derived value-free replay generation, source metadata preservation, comparison output, validator-shaped intake output, value-free report preservation, and required argument validation. | Focused support/patch test. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-paired-evidence-runner.ts` and `apps/components/generic-sub-domain/chat-gateway/paired-evidence-cli.ts` | Runs one support-only gateway prompt execution, tees emitted events into CLI-style terminal evidence plus socket evidence, records paired same-execution proof in side-channel evidence, and optionally writes comparison/intake output. | Patch evidence runner only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-paired-evidence-runner.test.ts` | Verifies paired proof is written to both evidence files, `SubmitPromptRequest` is not widened, stdin is reused safely for the single execution, and the generated comparison/intake can classify direct no-drift evidence. | Focused support/patch test. |

## Runner Contract

| Rule | Decision |
|---|---|
| Input files | CLI and socket records must be JSON objects with matching scenario identity and `capturedEvidence.eventEnvelopeSummary`. |
| Comparison rule | Reuse `comparePromptRunEventEnvelopeEvidence`; compare labels and envelope keys, not AI text values. |
| Output report | Include evidence file refs, status, classification, findings, compared event count, next action, `promotionIntakeHint`, and `promotionIntakeDraft`; optionally write the draft separately with `--intake-output`. |
| Draft evidence signal | Preserve status, classification, compared event count, finding count, and finding names in the draft without copying prompt text or payload values. |
| Decision classification | Preserve `decisionClassification` separately from raw `classification`; source-bound replay drift maps to `source_bound_replay_decision_required` so product patch work stays closed. |
| Direct downstream parity evidence signal | Preserve whether the comparison is direct same-run evidence, shared replay evidence, source-bound replay only, or missing direct/repeated evidence. Source-bound replay must say direct same-run or repeated-stable evidence is missing before product parity work. Direct same-run evidence requires matching CLI/socket `runId` plus matching `capturedEvidence.directDownstreamParityEvidence.kind = paired_cli_socket_same_execution` and `captureId`; a matching user-supplied `runId` alone is recorded as missing direct proof. |
| Paired direct evidence runner | Direct proof must come from one support-only `ChatGateway.handleSendChatPrompt` execution teed into CLI-style and socket evidence, not from two sequential live prompt executions that merely share a process, run id, or scenario id. |
| Shared replay source signal | When evidence records contain `sharedReplaySource`, preserve source kind, source run ids, independent-run status, and expected-behavior decision requirement in the report and draft handoff. |
| Expected behavior decision gate | When source metadata requires an expected-behavior decision, write `expectedBehaviorDecisionGate` into the comparison report and preserve `expectedBehaviorDecisionGate: defer_product_patch_until_direct_or_repeated_evidence` inside generated intake evidence fields, not as a top-level intake field. Later loops can see the default defer decision and allowed alternatives before product code. |
| Repeated trace drift | When repeated `run_trace_event` counts differ, report `run_trace_event.<nestedEventType>` count drift instead of only reporting the aggregate label count. |
| Independent or unverified live count drift | If stored CLI/socket records have different `runId` values, or matching user-supplied `runId` values without paired same-execution capture proof, and the only differences are event-label or trace-type counts, classify the result as `missing_capture_evidence` instead of `patch_owned_drift`; a single independent or unverified live pair cannot distinguish transport drift from model/runtime branch variation. |
| Missing capture intake handoff | When classification is `missing_capture_evidence`, the generated draft must preserve `directDownstreamParityEvidence: missing`, direct same-run or repeated-stable recapture requirements, `SubmitPromptRequest`, and public socket payload guardrails inside validator-readable evidence fields. |
| Shared replay evidence | A deterministic fixture can provide `cliEvents` and `socketEvents` under one replay `runId`, or stored live CLI/socket evidence can be converted into value-free replay events from `eventEnvelopeSummary`; the writer emits comparable evidence files, records replay source metadata, and immediately runs the comparator with `--intake-output`. |
| No product side effects | The runner does not instantiate Nest, call `SubmitPrompt`, emit socket events, select routes, prepare runtime, or alter public payloads. |
| Promotion use | Validate `promotionIntakeDraft` with `harness_promotion_evidence_intake.py validate` and cite the comparison report, but the report cannot authorize feature code by itself. |

## Promotion Intake Draft

The runner maps each comparison classification into the next allowed `downstream_websocket_parity` intake decision and emits both:

- `promotionIntakeHint`: compact field guidance for humans and agents.
- `promotionIntakeDraft`: a complete JSON object shaped for `harness_promotion_evidence_intake.py validate`.

| Classification | Hint Decision | Next Meaning |
|---|---|---|
| `no_drift` | `reject_or_defer` | Record the comparison and do not open feature code from this result alone. |
| `patch_owned_drift` | `open_patch_evidence_task` | Open a focused `chat-gateway` patch-owned drift regression. |
| `source_bound_replay_decision_required` | `open_patch_evidence_task` with gate | Raw drift exists, but source-bound replay requires direct/repeated evidence or explicit classifier/public-contract decision before product patching. |
| `public_contract_gate_required` | `reject_or_defer` | Stop and open a public contract gate before payload changes. |
| `missing_capture_evidence` | `open_patch_evidence_task` | Capture complete CLI/socket evidence before drift classification. |
| `out_of_scope` | `ask_user_for_decision` | Re-select or recapture a comparable scenario identity. |

Example command after `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`:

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

Deterministic shared replay command:

```sh
node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js \
  --fixture tmp/harness/p3-shared-replay/fixture.json \
  --output-dir tmp/harness/p3-shared-replay/out
python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate \
  tmp/harness/p3-shared-replay/out/promotion-intake.json \
  --plan-dir docs/plan/harness \
  --format json
```

Live-evidence-derived shared replay command:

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

This mode is still patch evidence. It uses the live captures only to select a meaningful replay script from observed envelope labels and keys, then removes raw prompt and payload values before replay generation.

## Remaining Evidence Needed

| Evidence | Why It Still Matters |
|---|---|
| Production-like provider/model/workspace socket run | The runner can compare records, but it cannot create the missing live downstream evidence. |
| Comparable CLI evidence | The CLI record must use the same scenario identity so the comparison is not out of scope. |
| Filled promotion intake | The classification, `promotionIntakeDraft`, refs, validation commands, and non-owner rules must be validated before opening any drift fix or feature slice. |
| Regression handoff | A proven drift still needs a focused command or fixture that prevents recurrence. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not encode comparison results into route meaning. |
| `agent-runtime` | Must not treat transport comparison output as runtime behavior proof. |
| `chat-gateway` | Must not change public socket payloads, request shape, or prompt-run behavior from this runner alone. |
| patch/support tooling | Must not treat a `no_drift` report as completion of the broader harness feature goal. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Stored evidence comparison runner reads CLI/socket evidence files, writes comparison output, emits intake hints/drafts for all documented classifications, preserves comparison/direct downstream parity evidence signals, and keeps text values out of reports. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-evidence-comparator.test.ts prompt-run-event-envelope-parity.test.ts` | passed, revalidated 2026-07-11 |
| Repeated `run_trace_event` count drift is reported by nested trace type so live P3 drift points at `context_assembly` and `guardrail` publication differences rather than a generic aggregate count. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-parity.test.ts prompt-run-event-envelope-evidence-comparator.test.ts` | passed, 2026-07-09 |
| A single independent live CLI/socket pair with count-only differences remains `missing_capture_evidence`, preserving the need for a deterministic fixture, shared replay, or repeated stable live captures before a drift fix opens. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-parity.test.ts prompt-run-event-envelope-evidence-comparator.test.ts` | passed, 2026-07-09 |
| Matching user-supplied CLI/socket `runId` values are not enough to claim direct same-run evidence; paired same-execution capture proof is required, otherwise count-only drift remains `missing_capture_evidence`. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-event-envelope-evidence-comparator.test.ts prompt-run-event-envelope-parity.test.ts` | passed, 2026-07-11 |
| Built comparator preserves the same direct-proof guard in generated comparison/intake output. | Generated `tmp/harness/downstream-websocket-parity/direct-proof-guard-smoke/*` with matching user-supplied `runId` values but no paired proof, ran the built comparator, and validated the generated intake; output preserved `directDownstreamParityEvidence: missing; matching run ids were observed but paired same-execution capture proof is absent.` | passed, 2026-07-11 |
| Paired evidence runner writes direct same-execution proof only for a single gateway prompt execution teed into CLI-style and socket evidence, and does not widen `SubmitPromptRequest`. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-paired-evidence-runner.test.ts chat-prompt-cli-runner.test.ts chat-prompt-socket-evidence-runner.test.ts prompt-run-socket-evidence-capture.test.ts prompt-run-event-envelope-evidence-comparator.test.ts prompt-run-event-envelope-parity.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-11 |
| Built paired evidence runner can generate direct same-execution plan-doc evidence and a validator-accepted no-drift intake. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run paired-evidence -- --stdin --provider codex --model gpt-5.5 --workspace tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/workspace --file <absolute plan refs> --scenario p3_plan_doc_route_runtime_trace_paired_direct_smoke --patch-run-id p3-paired-direct-proof-smoke --plan docs/plan/harness/downstream-websocket-parity-production-evidence-task.md --cli-evidence-json tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/cli-evidence.json --socket-evidence-json tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/socket-evidence.json --comparison-json tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/comparison.json --intake-output tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out/promotion-intake.json --capture-id p3-paired-direct-proof-smoke --json`; validator accepted `promotion-intake.json`. | passed, 2026-07-11 |
| Deterministic shared replay fixture and live-evidence-derived replay mode write CLI/socket evidence, comparison report, and promotion-intake JSON without calling `SubmitPrompt`, copying prompt values, or changing public payloads. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-shared-replay-evidence.test.ts prompt-run-event-envelope-parity.test.ts prompt-run-event-envelope-evidence-comparator.test.ts` | passed, revalidated 2026-07-10 |
| Built shared replay runner can generate a validator-accepted P3 patch intake from a deterministic fixture while preserving the direct downstream parity evidence signal. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js --fixture tmp/harness/p3-shared-replay/fixture.json --output-dir tmp/harness/p3-shared-replay/out`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, revalidated 2026-07-11 |
| Built shared replay runner can generate a validator-accepted P3 patch intake from stored live CLI/socket evidence summaries without raw prompt or payload values, while preserving source run ids, expected-behavior decision metadata, `expectedBehaviorDecisionGate`, and `directDownstreamParityEvidence` as intake evidence-field signals. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence tmp/harness/p3-live-derived-shared-replay/out/cli-evidence.json --socket-evidence tmp/harness/p3-live-derived-shared-replay/out/socket-evidence.json --output tmp/harness/p3-live-derived-shared-replay/out/comparison.json --intake-output tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json`; `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, revalidated 2026-07-11 |
| Generated source-bound patch intake carries the shared replay source signal, direct-downstream parity missing signal, expected-behavior gate, and decision classification so the next packet cannot skip expected-behavior selection or treat source-bound replay as direct product parity. | Regenerated `tmp/harness/p3-live-derived-shared-replay/out/*` and `tmp/harness/downstream-websocket-parity/20260711-p3-plan-doc-route-runtime-trace/shared-replay/*`, then verified generated `promotion-intake.json` contains `shared replay source signal`, `directDownstreamParityEvidence: source-bound replay only`, `expectedBehaviorDecisionGate: defer_product_patch_until_direct_or_repeated_evidence`, `decisionClassification = source_bound_replay_decision_required`, and the live-derived replay regression `nextPacket` without a top-level conditional evidence field. | passed, revalidated 2026-07-11 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-11 |
| Comparator runner compiles to the documented `dist` command path. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --help` | passed, revalidated 2026-07-11 |
| Comparator output can write a `promotionIntakeDraft` accepted by the harness promotion evidence validator. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-event-envelope-evidence-comparator.js --cli-evidence <cli.json> --socket-evidence <socket.json> --output <comparison.json> --intake-output <intake.json>` then `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate <intake.json> --plan-dir docs/plan/harness --format json` | passed with generated patch-drift fixture, 2026-07-09 |
| Missing-capture, out-of-scope, and public-contract-gate drafts also validate before follow-up work is selected. | Generated temporary CLI/socket evidence records for `missing_capture_evidence`, `out_of_scope`, and `public_contract_gate_required`, ran the built comparator with `--intake-output`, then validated each generated intake draft. | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-evidence-comparison-runner-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI/socket mediation evidence and comparison. | satisfied |
| Contract impact is explicit. | Adds a patch-evidence runner only; no request, route, runtime, socket payload, lifecycle, or driver contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules prevent route/runtime ownership drift and public payload widening. | satisfied |
| Compatibility path exists. | Existing stored evidence records continue to work when they include event-envelope summaries, and new reports add `promotionIntakeHint` plus `promotionIntakeDraft` without changing input evidence shape. | satisfied |
| Validation matches scope. | Focused comparator/parity tests, chat-gateway typecheck/build, and promotion intake validator cross-check cover the changed TypeScript artifact. | satisfied |
| Patch regression need is decided. | Live provider/model/workspace evidence remains required before drift or feature code. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, runtime lifecycle, A2A execution, product behavior, or hard gate is introduced. | satisfied |

## Next Action

Keep `downstream_websocket_parity` in patch evidence mode.

Use this runner only after CLI and socket evidence files exist for the same production-like provider/model/workspace scenario. Write `promotionIntakeDraft` with `--intake-output` and validate it before any drift fix or TypeScript feature slice is opened.
