# Downstream Websocket Parity Socket Evidence Runner Slice

## Purpose

This slice executes the next P3 patch-evidence action for `downstream_websocket_parity`.

Goal:

```text
Provide an executable TypeScript runner that captures socket-side prompt-run evidence through the existing ChatGateway path.
```

This is not prompt-run feature behavior. It makes the already accepted socket capture helper operational by adding a CLI entrypoint that:

- parses the same prompt request options as the chat prompt CLI;
- requires side-channel evidence identity through `--evidence-json`, `--patch-run-id`, `--scenario`, and `--plan`;
- calls `ChatGateway.handleSendChatPrompt` with the parsed `SubmitPromptRequest`;
- writes socket evidence JSON from `createPromptRunSocketEvidenceCapture`;
- does not mutate `SubmitPromptRequest`, route meaning, runtime behavior, public socket payloads, or model driver contracts.

## Responsibility Packet

| Field | Value |
|---|---|
| `featureSliceId` | `downstream_websocket_parity_socket_evidence_runner` |
| `ownerModule` | `chat-gateway` |
| `acceptedBaseline` | [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md), [Downstream Websocket Parity Socket Capture Evidence Slice](./downstream-websocket-parity-socket-capture-evidence-slice.md), [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md) |
| `capabilityGap` | P3 had a socket capture helper, but production-like evidence still required a temporary driver to instantiate `ChatGateway`, call `handleSendChatPrompt`, and write socket evidence JSON. |
| `contractChange` | Add `chat-prompt-socket-evidence-runner.ts` and `socket-evidence-cli.ts` as patch-evidence execution entrypoints. No request, route, runtime, driver, or public payload contract changes. |
| `nonOwnerRules` | `conversation` owns route meaning; `agent-runtime` owns runtime behavior; `chat-gateway` may capture socket evidence but must not add scenario metadata to prompt requests or public payloads. |
| `compatibilityPath` | Existing CLI and socket ingress remain unchanged. The runner is additive and can be invoked directly after build as `node apps/components/generic-sub-domain/chat-gateway/dist/socket-evidence-cli.js`. |
| `publicSurfaceImpact` | `none` |
| `runtimeBehaviorImpact` | `none` |
| `patchEvidenceDependency` | Still required for full P3 promotion: a production-like provider/model/workspace run, comparable CLI evidence, comparison report, and validated promotion intake draft. |
| `validationCommands` | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-socket-evidence-runner.test.ts prompt-run-socket-evidence-capture.test.ts prompt-run-event-envelope-parity.test.ts`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`; `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`; harness packet checker and link checks. |
| `regressionHandoff` | Future P3 evidence can run this socket evidence CLI, run the normal chat prompt CLI for the same scenario identity, then compare both evidence files through [Downstream Websocket Parity Evidence Comparison Runner Slice](./downstream-websocket-parity-evidence-comparison-runner-slice.md). |

## Classification

| Classification | Decision |
|---|---|
| `needs_patch_evidence` | selected; this runner enables capture but does not provide production-like evidence by itself. |
| `projection_only` | selected for side-channel evidence output. |
| `patch_owned_drift` | rejected; no drift is captured by this slice. |
| `module_feature_slice` | rejected; no product behavior changes. |
| `public_contract_change` | rejected; no socket event name or payload shape change. |
| `runtime_lifecycle_hardening` | rejected; no lifecycle, A2A, or hard gate behavior. |

## Changed TypeScript Artifacts

| Artifact | Role | Scope |
|---|---|---|
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-socket-evidence-runner.ts` | Parses prompt CLI options, requires evidence identity, invokes `ChatGateway.handleSendChatPrompt`, and writes socket evidence JSON through the existing capture helper. | Patch evidence runner only. |
| `apps/components/generic-sub-domain/chat-gateway/socket-evidence-cli.ts` | Nest application entrypoint that resolves `ChatGateway` and delegates to the socket evidence runner. | Operational entrypoint only. |
| `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-socket-evidence-runner.test.ts` | Verifies request metadata is not mutated, emitted socket evidence is written, and missing evidence output path is rejected. | Focused patch evidence test. |

## Capture Command

Use this command after selecting the same scenario identity that will also be captured through CLI evidence:

```sh
mkdir -p tmp/harness/downstream-websocket-parity
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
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

Then run the comparable CLI capture and stored evidence comparator from [Downstream Websocket Parity Production Evidence Task](./downstream-websocket-parity-production-evidence-task.md).

## Non-Owner Rules

| Module | Must Not Do |
|---|---|
| `conversation` | Must not model socket evidence identity as route meaning. |
| `agent-runtime` | Must not treat socket capture evidence as runtime behavior proof. |
| `chat-gateway` | Must not mutate `SubmitPromptRequest` or public socket payloads to make evidence capture easier. |
| patch/support tooling | Must not treat this runner's focused tests as production-like parity evidence. |

## Validation Matrix

| Requirement | Command | Status |
|---|---|---|
| Socket evidence runner writes side-channel evidence through the gateway prompt path without mutating request metadata. | `npm --prefix apps/components/generic-sub-domain/chat-gateway test -- chat-prompt-socket-evidence-runner.test.ts prompt-run-socket-evidence-capture.test.ts prompt-run-event-envelope-parity.test.ts` | passed, 2026-07-09 |
| Chat gateway TypeScript surface remains valid. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | passed, 2026-07-09 |
| Built operational entrypoint exists under `dist/socket-evidence-cli.js`. | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | passed, 2026-07-09 |

## Completion Audit

| Audit Item | Evidence | Status |
|---|---|---|
| Owner module is named. | `chat-gateway` owns socket ingress and this evidence runner. | satisfied |
| Contract impact is explicit. | Side-channel evidence runner only; no request, public payload, route, runtime, or driver contract change. | satisfied |
| Wrong-owner risk is addressed. | Non-owner rules keep route meaning and runtime behavior out of capture. | satisfied |
| Compatibility path exists. | Existing socket and CLI ingress remain unchanged; direct node entrypoint is additive. | satisfied |
| Validation matches scope. | Focused runner/capture/parity tests plus typecheck/build cover the changed artifacts. | satisfied |
| Patch regression need is decided. | Production-like CLI/socket evidence and comparator validation remain required before any drift fix. | satisfied |
| Guardrails are preserved. | No public contract, lifecycle root, A2A execution, hard gate, product behavior, or product payload change is introduced. | satisfied |

## Next Action

Keep `downstream_websocket_parity` in patch evidence mode.

The next valid P3 action is to run this socket evidence CLI and the existing chat prompt CLI for the same provider/model/workspace scenario, then compare both evidence records with the stored evidence comparator. Do not open drift code until the generated `promotionIntakeDraft` validates.
