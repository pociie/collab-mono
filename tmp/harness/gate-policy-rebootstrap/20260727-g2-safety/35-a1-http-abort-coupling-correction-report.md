# A1 HTTP Abort Coupling Correction

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_ba03bfc074be` / `ctx_9727b6f00cd5`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T18:19:09+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-established-http-abort-coupling-correction`
- owner: `apps/components/core-domain/agent-runtime`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- acceptance_authority:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/34-a1-proxy-correction-security-audit.md`
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/94-a1-correction-final-revalidation-report.md`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`

The correction remained inside the final coordinator-authorized A1 owner set.
It does not edit or activate a public type/export, package entry, Gateway,
root configuration, dependency, provider, MCP, grant, A2/A3/A4, Track B, or
P1-P4 surface.

## files_changed

Production:

1. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/runtime-network-egress-proxy.ts`

Focused test:

2. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

Run-local evidence:

3. `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/35-a1-http-abort-coupling-correction-report.md`

The shared worktree still contains separately owned A1, A2, Gateway, Harness,
plan, and run-local evidence changes. They were preserved and were not
reformatted, reverted, or included in this correction.

## corrected_semantics

`handleHttpRequest` now creates one request-local, idempotent terminal
transition before installing client lifecycle listeners. The transition owns
the pending connector state and, when they exist, the verified outbound
socket, Node `ClientRequest`, and pinned `Agent`.

- An aborted inbound request or premature proxy `ServerResponse` close marks
  the connection cancelled, records only the fixed
  `network_connection_denied` evidence, and immediately destroys all assigned
  outbound resources.
- The transition is safe before admission/connect completes. A connector that
  resolves after cancellation remains subject to the existing late-result
  quarantine in `pinnedSocket`.
- The transition is also safe after the outbound request is constructed.
  Destruction is idempotent even when Node emits paired request, response,
  agent, and socket terminal events.
- Every outbound response, data, end, and error callback checks the shared
  terminal state before buffering or writing. A late callback therefore
  cannot write to an aborted client.
- Ordinary origin failures and response-limit failures retain the existing
  stable `502` behavior when the client response is still writable. An
  already-aborted client receives no attempted failure write.
- A successful bounded response is written before a non-failure terminal
  cleanup, preserving its status, sanitized headers, HEAD handling, and body.

No URL, header, socket, client, resolver, or fixture value is copied into A1
failure evidence.

## deterministic_abort_regression

The new loopback regression uses an admitted `public.invalid` HTTP shape
mapped by an injected connector to a `127.0.0.1` origin. The origin observes
the GET and intentionally withholds its response. Only after the origin has
observed the request does the test destroy the proxy client.

The regression proves:

- the origin socket closes within the 250 ms observation bound;
- the configured idle timeout is 1,000 ms, so the close is request-abort
  coupling rather than idle cleanup;
- the origin closes while a flag proves global `proxy.close()` has not
  started;
- global close is invoked only in test cleanup;
- retained failure evidence is the fixed
  `runtime host invocation blocked` /
  `network_connection_denied` shape; and
- the synthetic request fixture is absent from serialized failure evidence.

Result: PASS. This directly closes the sole medium acceptance blocker in
report 34.

## preservation_evidence

The focused A1 file now contains `46` passing tests. Its existing cases keep
ordinary successful HTTP, response-byte rejection, request/response
hop-by-hop stripping, strict absolute and CONNECT grammar, DNS/address
pinning, remote mismatch, zero early bytes, curl redirect no-bypass, bounded
CONNECT lifecycle, browser HTTP routing, Chromium WS/WSS denial, and stable
value-free errors green.

The report-30 six-file matrix and full Agent Runtime suite preserve the A2
driver/result cases and local success/failure ordering. No A2 classifier,
driver, local-tool context, browser adapter, CLI adapter, command policy,
public contract, or adjacent Gateway source was edited.

## commands_and_results

All authoritative commands ran after:

```text
source /Users/judangs/.nvm/nvm.sh
nvm use 22
```

Toolchain:

```text
node --version
npm --version
```

Result: PASS; Node `v22.23.1`, npm `10.9.8`.

Focused A1:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts
```

Result: PASS; `1` file / `46` tests.

Report-30 matrix:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts
```

Result: PASS; `6` files / `160` tests.

Full Agent Runtime and package checks:

```text
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
```

Result: PASS; full suite `98` files / `953` tests; typecheck, build, and lint
completed with zero errors.

Adjacent Gateway:

```text
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

Result: PASS; `2` files / `4` tests and typecheck.

Repository fitness:

```text
npm run fitness
```

Result: PASS; governance, strict module documentation, plugin runtime
contract, and Turbo fitness entrypoints completed.

Installed local curl and Chromium filters:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  -t 'forces installed curl redirects|denies installed Chromium'
```

Result: PASS; `2` selected tests / `44` skipped. Both use injected admission
and loopback-only origins; no public DNS, model, credential, provider, or
internet endpoint was contacted.

Integrity checks:

```text
git diff --check
rg -n \
  'synthetic.*value|private\.invalid|public\.invalid' \
  apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/runtime-network-egress-proxy.ts
```

Result: PASS; no whitespace error and no fixture marker or reserved test host
in the production proxy. Scoped status contains only the two authorized
code/test paths plus this report for the present correction.

## stop_condition_audit

| Stop condition                                                | Result |
| ------------------------------------------------------------- | ------ |
| Another product or public file is required                    | No     |
| Abort cleanup depends on global proxy close or idle timeout   | No     |
| A late callback can write after request-local termination     | No     |
| Ordinary HTTP or response-cap behavior regresses              | No     |
| CONNECT, browser, curl, pinning, or header behavior regresses | No     |
| A2 result ordering or final report-92 behavior regresses      | No     |
| Evidence requires raw request, URL, header, or error material | No     |
| A3/A4, Track B, P1-P4, or a capability is activated           | No     |

No task stop condition fired and no scope expansion was required.

## residual_risk_and_outcome

- HTTPS CONNECT remains an address-pinned opaque tunnel. TLS hostname and
  certificate verification stay with curl/Chromium, and browser WebSocket
  denial remains an independent required control.
- The internal proxy is bounded and loopback-only rather than an OS network
  namespace. It cannot prevent behavior performed wholly inside an admitted
  provider process.
- JavaScript cannot synchronously cancel every underlying resolver or
  third-party operation, but late connectors remain quarantined and the
  established HTTP socket is now coupled to client termination.
- Provider-internal shell, filesystem, network, native-tool, and MCP behavior
  remains the separate A3 veto; execution-time grant compatibility remains
  A4.

The bounded correction closes report 34's final established-HTTP abort
coupling finding while preserving report 94's PASS findings. It accepts no
capability and does not pass G2: **G2 remains deferred** pending the remaining
A3/A4 owner decisions and required fan-in evidence.
