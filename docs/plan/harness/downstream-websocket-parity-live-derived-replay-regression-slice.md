# Downstream Websocket Parity Live-Derived Replay Regression Slice

## Purpose

This slice opens the focused P3 patch regression packet from the selected live-evidence-derived shared replay.

Goal:

```text
Convert the validated live-derived replay drift into a bounded chat-gateway patch scenario before any product behavior changes.
```

This is not a product fix. It records the evidence, owner boundary, candidate TypeScript surfaces, regression handoff, and stop conditions needed before a later code slice can decide whether to normalize publication, accept the transport difference, or open a public contract gate.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_live_derived_replay_regression` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md), [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md), [Downstream Websocket Parity Follow-Up](./downstream-websocket-parity-follow-up.md), [Trace Payload Contract Boundary Slice](./trace-payload-contract-boundary-slice.md) |
| `capabilityGap` | P3 now has value-free live-derived replay evidence classified as `patch_owned_drift`, but no focused patch scenario has yet named the publication artifact, regression command, or public payload guardrails for the observed event count differences. |
| `contractChange` | Add this patch regression packet only. No `SubmitPromptRequest`, public socket payload, route meaning, runtime preparation, model driver, lifecycle, or A2A behavior change is introduced by this packet. |
| `nonOwnerRules` | `chat-gateway` owns transport publication and evidence comparison; `conversation` owns route meaning; `agent-runtime` owns runtime behavior; support tooling must not copy prompt/output values or mutate prompt requests to make parity pass. |
| `compatibilityPath` | Keep CLI and socket ingress on the existing `SubmitPrompt.send(client, request)` boundary. Any future fix must preserve existing socket event names and payload envelopes unless a separate `public_contract_gate_required` packet is opened. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | The selected evidence is `tmp/harness/p3-live-derived-shared-replay/out/comparison.json` plus its validated `promotion-intake.json`. A later code slice must cite this packet and add a focused regression only for the selected publication behavior. |
| `validationCommands` | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json`; harness packet checker; this document link check. |
| `regressionHandoff` | Use the live-derived replay output or a narrower fixture derived from it to protect the four observed event publication differences: `coordination_requested`, `negotiation_session_started`, `run_trace_event.context_assembly`, and `run_trace_event.guardrail`. |

## Classification

| Classification | Decision |
|---|---|
| `patch_owned_drift` | selected as evidence classification; the replay comparison validates as drift owned by `chat-gateway` publication/mediation triage. |
| `needs_patch_evidence` | selected for implementation; this packet still requires a later focused regression/test or explicit accept/defer decision before product code changes. |
| `projection_only` | selected for this packet's document/evidence output only. |
| `module_feature_slice` | rejected; no product TypeScript behavior is changed here. |
| `public_contract_change` | rejected; no socket event name or payload shape change is accepted. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle, A2A, or hard gate behavior is involved. |

## Selected Evidence

| Evidence | Value |
|---|---|
| Source live CLI evidence | `tmp/harness/live-p3-codex-parity/cli-evidence.json` |
| Source live socket evidence | `tmp/harness/live-p3-codex-parity/socket-evidence.json` |
| Replay run id | `shared-replay-from-live-p3-codex` |
| Replay output directory | `tmp/harness/p3-live-derived-shared-replay/out` |
| Comparison report | `tmp/harness/p3-live-derived-shared-replay/out/comparison.json` |
| Promotion intake | `tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json` |
| Comparison status | `drift_detected` |
| Comparison classification | `patch_owned_drift` |
| Decision classification | `source_bound_replay_decision_required` |
| Compared event count | `29` |
| Replay source metadata | `sharedReplaySource.kind = stored_event_envelope_summary`, `independentRunPair = true`, `expectedBehaviorDecisionRequired = true` |
| Comparator source signal | `shared replay source signal: kind=stored_event_envelope_summary; cliRunId=run-p3-live-codex-cli; socketRunId=run-p3-live-codex-socket; independentRunPair=true; expectedBehaviorDecisionRequired=true` |
| Validator next packet | `patch scenario packet: docs/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md` |

Observed drift:

| Finding | Owner | Current Decision |
|---|---|---|
| `coordination_requested: cli=0; socket=1` | `chat-gateway` | Patch publication parity candidate; do not change route meaning or runtime coordination policy from this finding alone. |
| `negotiation_session_started: cli=0; socket=1` | `chat-gateway` | Patch publication parity candidate; decide whether CLI should capture the same publication or socket should treat this as accepted transport-only output. |
| `run_trace_event.context_assembly: cli=1; socket=2` | `chat-gateway` | Patch diagnostic trace publication candidate; compare event type counts, not raw trace values. |
| `run_trace_event.guardrail: cli=2; socket=3` | `chat-gateway` | Patch diagnostic trace publication candidate; preserve nested `chat_trace_event.event` envelope. |

## Candidate TypeScript Surfaces

The next code slice must choose exactly one changed artifact after inspecting the replay evidence.

| Candidate Artifact | Why It Is In Scope | Stop Condition |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/terminal-chat-client.ts` | CLI captures emitted client events through `TerminalChatClient.emit`, so missing CLI-side event labels may be a capture/publication normalization issue. | Stop if adding CLI-only aliases would hide real socket-only public events or copy raw payload values. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-prompt-client-publisher.service.ts` | Socket publication emits coordination and trace events through the public client publisher. | Stop if the desired change would remove public socket events or change top-level payload shape without public contract gate. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-parity.ts` | The parity rule may need to classify accepted transport-only events separately from patch-owned drift. | Stop if rule-only normalization would make a real publication mismatch invisible. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-shared-replay-evidence.test.ts` or a narrower fixture | The selected replay can become the regression source for event-label/type count parity. | Stop if the test only reasserts evidence generation and does not protect a chosen publication behavior. |

Do not edit `conversation` route contracts, `agent-runtime` runtime preparation, model execution, lifecycle state, public socket payload fields, or `SubmitPromptRequest` from this packet.

## Local Code Inspection

Local source inspection narrows the next decision but does not select a product fix yet.

| Surface | Local Finding | Consequence |
|---|---|---|
| `ChatGateway.handleSendChatPrompt` | The websocket handler delegates directly to `this.promptSubmission.send(client, request)`. | The selected drift should not be explained as socket ingress metadata mutation. Keep `SubmitPromptRequest` unchanged. |
| `runChatPromptCli` | The CLI runner also calls `submitPrompt.send(client, config.request)` and captures emitted events through `TerminalChatClient.onEmit`. | If CLI parity is selected, the change should target event capture/publication behavior, not request construction. |
| `createPromptRunSocketEvidenceCapture` | Socket evidence records raw client `emit(event, payload)` calls from the existing gateway path. | The socket evidence is a side-channel observation of public publication, not a new publication source. |
| `ChatPromptClientPublisherService` | Coordination, negotiation, trace, status, and reply publications are explicit public client-publisher methods. | Removing or renaming socket publications is a public behavior decision and needs a separate gate. |
| `prompt-run-event-envelope-parity.ts` | The current comparison rule classifies count drift as `patch_owned_drift` unless the pair is an independent live run. | If socket-only lifecycle events are intentional, the classifier needs an explicit accepted-transport rule instead of silently normalizing all count drift. |
| `prompt-run-shared-replay-evidence.ts` | Evidence-derived replay now records source run ids, independent-run status, and `expectedBehaviorDecisionRequired`. | The replay output can be used as patch triage, but it cannot be treated as product behavior approval without this packet's expected-behavior choice. |
| `prompt-run-event-envelope-evidence-comparator.ts` | Patch-owned drift intake now routes `nextPacket` to this regression slice with a patch scenario prefix, carries same-scenario, shared replay source, and expected-behavior gate signals into evidence fields, and separates raw `classification` from `decisionClassification`. | Validator output keeps the next step explicit without top-level conditional evidence fields and records why product code still needs an expected-behavior decision. The default gate decision is to defer product publication changes until direct or repeated evidence exists. |

## Expected Behavior Decision Gate

The current live-derived replay remains useful patch triage, but the selected source metadata says it came from stored event-envelope summaries with independent source run ids. The comparator therefore now writes a machine-readable gate before any later implementation can treat the replay as product behavior approval.

| Gate Field | Current Value |
|---|---|
| `required` | `true` |
| `reason` | The replay was derived from independent live run summaries, so it can triage drift but cannot authorize product publication changes by itself. |
| `recommendedDecision` | `defer_product_patch_until_direct_or_repeated_evidence` |
| `allowedDecisions` | `cli_capture_parity`, `socket_publication_parity`, `classifier_acceptance`, or `public_contract_gate` |
| `nextPacket` | `docs/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md` |

Local inspection supports the default decision: CLI and socket evidence capture both observe `client.emit`, `ChatGateway.handleSendChatPrompt` remains a direct `SubmitPrompt.send(client, request)` delegate, and `coordination_requested`/`negotiation_session_started` are explicit public socket publications. The later paired direct plan-doc smoke at `tmp/harness/downstream-websocket-parity/20260711-p3-paired-direct-proof-smoke/out` records paired same-execution proof and validates as `no_drift`, so current direct evidence also supports deferring publication/capture mutation. Do not choose CLI capture parity, socket publication parity, or public contract work from this replay alone.

Default implementation posture: prefer a focused regression decision over product code. The next code slice should first decide whether the selected replay proves missing CLI capture, duplicate socket trace publication, accepted socket-only lifecycle output, or a public contract question.

## Regression Scenario

Use the validated live-derived replay command as the starting regression scenario:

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

A later code slice may narrow this into a fixture or focused TypeScript test only after choosing the expected behavior:

| Expected Behavior Choice | Allowed Next Work |
|---|---|
| CLI should expose the same coordination/negotiation lifecycle labels as socket evidence. | Add a `chat-gateway` publication/capture regression for CLI event recording or publisher mediation. |
| Socket-only coordination lifecycle events are intentional public transport output. | Update the parity classifier to record accepted transport-only drift without weakening other event parity checks. |
| Extra socket `run_trace_event` publications duplicate diagnostics. | Add a focused `chat-gateway` trace publication regression that prevents duplicate context/guardrail trace emission. |
| Extra socket trace/publication is required by public clients. | Open a public contract decision packet before changing classifier or product code. |

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not redefine route workflow expectation, route kind, or coordination meaning to satisfy transport parity. |
| `agent-runtime` | Must not alter runtime preparation, guardrail policy, model driver behavior, or trace generation from transport replay evidence alone. |
| `chat-gateway` | Must not widen public socket payloads, remove public events, or mutate `SubmitPromptRequest` without a separate gate. |
| patch/support tooling | Must not copy prompt text, AI output, raw payload values, or environment-specific live values into regression fixtures. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Selected live-derived replay intake validates as P3 patch evidence. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/harness_promotion_evidence_intake.py validate tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json --plan-dir docs/plan/harness --format json` | passed, revalidated 2026-07-10 |
| Shared replay command can regenerate the comparison and intake from stored value-free evidence summaries. | `node apps/components/generic-sub-domain/chat-gateway/dist/adapters/inbound/cli/prompt-run-shared-replay-evidence.js --cli-evidence tmp/harness/live-p3-codex-parity/cli-evidence.json --socket-evidence tmp/harness/live-p3-codex-parity/socket-evidence.json --run-id shared-replay-from-live-p3-codex --output-dir tmp/harness/p3-live-derived-shared-replay/out` | passed, revalidated 2026-07-10 |
| Live-derived replay evidence records source metadata, expected-behavior decision requirement, machine-readable report `expectedBehaviorDecisionGate`, and intake `decisionClassification` before product code. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- prompt-run-shared-replay-evidence.test.ts prompt-run-event-envelope-evidence-comparator.test.ts prompt-run-event-envelope-parity.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, revalidated 2026-07-10 |
| Generated comparison and promotion intake preserve the shared replay source signal and expected-behavior gate. | Regenerated `tmp/harness/p3-live-derived-shared-replay/out/*` with the built shared replay runner, then validated `tmp/harness/p3-live-derived-shared-replay/out/promotion-intake.json`; the intake keeps the gate inside evidence fields rather than top-level conditional fields. | passed, revalidated 2026-07-10 |
| Harness packet shape remains synchronized after adding this regression packet. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/downstream-websocket-parity-live-derived-replay-regression-slice.md` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns transport publication/capture parity. | satisfied |
| Contract impact is explicit. | This packet changes documentation/evidence only; product behavior and public payloads remain unchanged. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning and runtime behavior out of transport replay drift. | satisfied |
| Compatibility path exists. | Existing `SubmitPrompt.send(client, request)` boundary and public payload shape remain unchanged. | satisfied |
| Validation matches scope. | Replay regeneration, intake validation, packet checker, and link checks cover this packet. | satisfied |
| Patch regression need is decided. | A later code slice must choose CLI capture parity, socket publication parity, classifier acceptance, or public contract gate. | satisfied |
| Current state is synchronized. | README, current-state, and feature plan link this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, route meaning, runtime behavior, or request mutation is introduced. | satisfied |

## Next Action

Open the next P3 implementation only after choosing one expected behavior from this packet.

Current default: defer product publication changes. Source-bound replay remains classifier evidence, and the current paired direct smoke validates as `no_drift`. The next practical P3 work is a new direct/repeated non-`no_drift` scenario or an explicit public contract gate, not public socket publication changes from the replay alone.

The default next inspection should compare `TerminalChatClient.emit`, `ChatPromptClientPublisherService`, and `prompt-run-event-envelope-parity.ts` against `tmp/harness/p3-live-derived-shared-replay/out/comparison.json`, then either:

- add a focused `chat-gateway` regression for the chosen publication parity behavior;
- update the classifier to mark an accepted transport-only difference without weakening other parity checks;
- or open a public contract gate if the desired behavior changes public socket payload semantics.
