# Chat Prompt CLI Failure Evidence Capture Slice

## Purpose

Preserve harness CLI evidence when prompt submission throws before normal event capture completes.

The P1/P2/P3/P4 evidence tasks all start from `chat-gateway` CLI capture. Before this slice, an exception from team settings lookup, provider/model setup, or runtime preparation could stop the command before `--evidence-json` was written. That made the loop lose the concrete reason why evidence capture could not proceed.

This slice keeps the failure as side-channel evidence. It does not treat the failed scenario as accepted product behavior.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `chat_prompt_cli_failure_evidence_capture` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Harness Loop Phase Module Feature Addition Plan](./harness-loop-phase-module-feature-addition-plan.md), [Harness Next Action Report Slice](./harness-next-action-report-slice.md), [Runtime Phase Requirement Output Gap Evidence Task](./runtime-phase-requirement-output-gap-evidence-task.md), [Artifact Component Behavior Target Evidence Task](./artifact-component-behavior-target-evidence-task.md), [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md), [A2A Runtime Lifecycle Hardening Evidence Task](./a2a-runtime-lifecycle-hardening-evidence-task.md) |
| `capabilityGap` | `--evidence-json` was only written after `SubmitPrompt.send` returned successfully. A thrown team-service, provider/model, or runtime preparation failure left no evidence file for the promotion intake loop. |
| `contractChange` | Extend `runChatPromptCli` so, when `--evidence-json` is configured and prompt submission throws after request parsing, it writes `captured_by_chat_gateway_cli_error` evidence with request metadata, missing evidence reason, execution error summary, and `runtime_execution_failure` defect, then returns exit code `1`. |
| `nonOwnerRules` | `chat-gateway` may record CLI side-channel failure evidence. `agent-runtime` still owns runtime/model behavior fixes. `conversation` must not infer route meaning from this failure record. |
| `compatibilityPath` | Normal successful CLI evidence is unchanged. CLI calls without `--evidence-json` keep throwing to the top-level command handler. Failed evidence capture still exits non-zero. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Not required; this is evidence capture hardening for existing patch evidence tasks. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; packet checker and link checks. |
| `regressionHandoff` | Future P1/P2/P3/P4 capture attempts can now preserve environment-unavailable failure evidence instead of silently losing the run. |

## Classification

| Classification | Decision |
|---|---|
| `projection_only` | selected; the change projects thrown CLI execution failures into side-channel evidence. |
| `needs_patch_evidence` | selected for future candidate promotion; this slice only preserves failure evidence. |
| `module_feature_slice` | rejected; no product runtime behavior or public contract changes. |
| `support_only` | rejected as the only classification because the changed artifact is a `chat-gateway` TypeScript runner. |
| `public_contract_change` | rejected; no socket/public payload change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle root, hard gate, or A2A execution. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts` | Writes harness evidence when `SubmitPrompt.send` throws and `--evidence-json` is configured. | Side-channel CLI evidence only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts` | Verifies failed prompt submission writes non-success evidence with execution error and runtime failure defect. | Focused evidence runner regression. |

## Failure Evidence Contract

| Rule | Decision |
|---|---|
| Exit code | Return `1` when prompt submission throws and failure evidence is written. |
| Evidence status | Use `captured_by_chat_gateway_cli_error`. |
| Error summary | Preserve error name and message under `capturedEvidence.executionError`. |
| Defect classification | Add `cli_execution_error` with `patchKind: runtime_execution_failure`. |
| Request boundary | Preserve provider, model, workspace, scenario, run id, and plan from the parsed CLI request; do not mutate `SubmitPromptRequest`. |
| No promotion | Failed evidence can feed intake reject/defer or targeted questions, but it must not open product code by itself. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| CLI evidence runner writes side-channel failure evidence when prompt submission throws after parsing. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-cli-runner.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Failure CLI evidence can flow into promotion intake rejection/defer decisions. | `TEAM_SERVICE_URL=http://127.0.0.1:9 npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --content "<smoke>" --provider openai --model gpt-test --workspace . --scenario failure_evidence_flow_smoke --patch-run-id run-failure-evidence-flow --plan docs/plan/harness/chat-prompt-cli-failure-evidence-capture-slice.md --evidence-json tmp/harness/failure-evidence-flow-smoke/cli-evidence.json --json`; then P1, P2 `--material skill_packages`, and P4 intake runners plus `harness_promotion_evidence_intake.py validate` all returned `ok: true` with `reject_or_defer`. | passed, 2026-07-09 |
| Harness packet shape remains synchronized after adding this slice. | `python3 artifacts/loop-architecture/package/harness-engineering/scripts/check_harness_plan_packets.py docs/plan/harness --strict` | passed, 2026-07-09 |
| This slice document has no broken links. | `python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness/chat-prompt-cli-failure-evidence-capture-slice.md --strict` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns CLI evidence capture. | satisfied |
| Contract impact is explicit. | Side-channel CLI evidence changes only; no runtime/public contract changes. | satisfied |
| Wrong-owner risk is addressed. | Runtime/model fixes stay with `agent-runtime`; route meaning stays with `conversation`. | satisfied |
| Compatibility path exists. | Successful evidence and non-evidence error behavior remain compatible. | satisfied |
| Validation matches scope. | Focused CLI runner test and typecheck passed. | satisfied |
| Patch regression need is decided. | Future candidate evidence tasks can use failure JSON as reject/defer or targeted-question input; the failure-flow smoke validated P1/P2/P4 reject/defer intake drafts. | satisfied |
| Current state is synchronized. | README, current-state, and feature addition plan reference this packet. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, tool grant, hook loading, driver behavior, or hard gate is introduced. | satisfied |

## Next Action

Keep P1/P2/P3/P4 candidate promotion evidence-gated.

If a capture command fails because team settings, provider/model configuration, or runtime preparation is unavailable, use the generated failure evidence to classify the run as environment unavailable, reject/defer, or ask targeted configuration questions. Do not treat the failure evidence as approval for product code.
