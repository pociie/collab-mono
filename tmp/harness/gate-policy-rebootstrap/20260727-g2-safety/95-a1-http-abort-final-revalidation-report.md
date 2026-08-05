# A1 HTTP Abort Final Revalidation

## execution_provenance

- execution_mode: `orca_orchestration`
- validation_role: independent, read-only final validator of the established
  HTTP abort-coupling correction
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_d747feee54f1` / `ctx_4156be243f6b`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- validated_at: `2026-07-27T18:25:23+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-established-http-abort-coupling-final-revalidation`
- review_mode: `read_only`
- recommendation: `PASS`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/95-a1-http-abort-final-revalidation-report.md`

This validator changed no product source, test, plan, prior report, public
contract, package entry, Gateway source, root configuration, dependency,
lockfile, A2/A3/A4, Track B, or P1-P4 artifact. Every network exercise used
only loopback listeners, injected admission/connector seams, reserved
`.invalid` names, and installed local executables. No public DNS resolver,
public endpoint, model, credential, provider, or internet host was contacted.

## evidence_reviewed

- `AGENTS.md`
- active
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 proxy security audit:
  `32-a1-proxy-security-audit.md`
- A1 bounded correction:
  `33-a1-bounded-correction-report.md`
- first correction security audit:
  `34-a1-proxy-correction-security-audit.md`
- final HTTP abort-coupling owner correction:
  `35-a1-http-abort-coupling-correction-report.md`
- preserved A1 PASS:
  `94-a1-correction-final-revalidation-report.md`
- accepted A2 final result:
  `92-a2-final-revalidation-report.md`
- the current final correction in:
  - `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
  - `test/runtime-host-invocation-admission.test.ts`

Reports 32 through 34 establish the original proxy findings and the sole
remaining medium finding: an already-established ordinary HTTP origin was
not promptly disconnected when its proxy client aborted. Report 94 is the
preserved acceptance baseline for every other corrected A1 behavior. Report
92 remains the accepted adjacent A2 result and its driver/result admission
ordering must not regress.

## final_two_file_correction_audit

The final owner correction is bounded to the two files requested by report 34.

In `handleHttpRequest`, one request-local `terminate` transition is created
before client lifecycle listeners are installed. It owns:

1. the pending-connector cancellation bit;
2. the verified outbound socket;
3. the pinned Node HTTP `Agent`;
4. the outbound `ClientRequest`; and
5. the terminal state governing all later callbacks.

The transition is idempotent. It records only normalized policy evidence,
destroys each assigned outbound resource, and writes a `502` only when a
failure response is requested and the inbound response is still writable.
Inbound request abort and premature response close enter that transition.
Outbound response, data, end, and error callbacks all test the same terminal
state before buffering or writing, so a callback arriving after cancellation
cannot write to the abandoned client. Pre-connect cancellation remains
covered by the existing pending/late-connector quarantine.

The focused test adds the exact report-34 regression: an admitted origin
observes a GET and withholds its response; only then does the proxy client
abort. It asserts prompt origin close before global proxy close and before
the configured idle bound, plus fixed value-free failure evidence.

No correction reference occurs in a public Agent Runtime entry, export map,
Gateway source, dependency manifest, boundary map, root configuration,
capability registry, provider/MCP registration, grant surface, or A2 surface.
The production proxy contains neither the test request marker nor a reserved
test hostname.

## independent_established_http_abort_probe

A separate Node 22 probe ran the established-HTTP failure scenario for `20`
complete open/abort/close cycles:

- each loopback origin accepted the admitted GET and intentionally withheld
  all response bytes;
- the client was destroyed only after the origin observed that GET;
- `idleTimeoutMs` was `2,000`, `leaseTimeoutMs` was `5,000`, and global
  `proxy.close()` was guarded by a flag that remained false until after the
  origin socket closed;
- maximum measured client-abort-to-origin-close latency was `0.90 ms`;
- after origin close, the probe attempted a late `200` response and body;
  the abandoned client received `0` bytes;
- retained evidence was exactly the stable
  `runtime host invocation blocked` /
  `network_connection_denied` shape and omitted the synthetic header value;
- first `proxy.close()` calls completed in at most `0.29 ms`;
- repeated idempotent `proxy.close()` calls completed in at most `0.02 ms`;
- every origin peer set returned to zero;
- the Node process exited normally with no uncaught or unhandled error; and
- active-handle summaries excluding standard streams were `{}` both before
  and after all repetitions.

This timing is orders of magnitude below the idle and lease bounds and
occurred before global cleanup started. Coupled with the audited idempotent
terminal transition, zero retained peers, repeated close success, zero late
client bytes, and unchanged handles, it proves prompt request-local
`ClientRequest`/socket/agent cleanup rather than eventual timer or global
proxy cleanup.

## report_34_finding_closure

| Report-34 acceptance point                             | Final result | Evidence                                                                               |
| ------------------------------------------------------ | ------------ | -------------------------------------------------------------------------------------- |
| Established HTTP client abort closes outbound promptly | **CLOSED**   | 20/20 loopback cycles; maximum abort-to-origin-close `0.90 ms`                         |
| Close precedes idle timeout                            | **CLOSED**   | `0.90 ms` maximum versus configured `2,000 ms` idle bound                              |
| Close precedes proxy lease                             | **CLOSED**   | `0.90 ms` maximum versus configured `5,000 ms` lease bound                             |
| Close is independent of global proxy close             | **CLOSED**   | Origin-close observer ran while `globalCloseStarted=false` in every cycle              |
| ClientRequest/socket/agent cleanup is idempotent       | **CLOSED**   | One guarded terminal transition; first and repeated closes complete; no retained peers |
| No late response write reaches the client              | **CLOSED**   | Post-close origin response attempted; client received `0` bytes                        |
| Stable value-free failure                              | **CLOSED**   | Fixed message/reason only; synthetic header value absent                               |
| No process crash                                       | **CLOSED**   | Direct probe and 46-test focused process exited successfully                           |
| No active-handle growth                                | **CLOSED**   | 20 cycles; pre/post summaries both `{}` after excluding standard streams               |

The sole medium finding in report 34 is closed.

## preserved_report_94_matrix

The focused A1 file passed all `46` tests, including the newly added abort
regression and the prior report-94 positive and negative controls.

| Required preserved behavior                        | Result | Source-managed evidence                                                                  |
| -------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| Normal admitted HTTP success and Host projection   | PASS   | Pinned public-shaped HTTP and IPv6 Host cases remain green                               |
| Request/response hop-by-hop and framing sanitation | PASS   | Dynamic `Connection` tokens, proxy headers, `TE`, trailer, and response framing pass     |
| Response cap                                       | PASS   | Over-limit response is rejected before payload forwarding                                |
| Strict HTTP and CONNECT grammar                    | PASS   | Malformed forms, bodies, credentials, ports, and proxy auth produce zero connector calls |
| DNS/address pinning and mixed/private denial       | PASS   | Selected address is verified; mismatch and mixed/private answers produce zero bytes      |
| Zero early CONNECT bytes                           | PASS   | Client bytes are held until remote-address verification                                  |
| Live CONNECT close and idempotent cleanup          | PASS   | Both tunnel ends close inside the bounded cleanup lease                                  |
| Pending and late connector quarantine              | PASS   | Connector resolving after abort/close is destroyed before use                            |
| Connection, idle, total-lease, and tunnel caps     | PASS   | Existing bounded lifecycle tests remain green                                            |
| Installed curl redirect no-bypass                  | PASS   | Selected installed curl regression passed; private redirect had zero private connects    |
| Installed Chromium WS/WSS denial                   | PASS   | Selected installed Chromium regression passed; WebSocket origins had zero connects       |
| Browser ordering, cleanup, and ordinary output     | PASS   | Route-before-page, independent cleanup, block checks, and public rendered output pass    |
| A2 event/result admission ordering                 | PASS   | Report-30 matrix and full Agent Runtime suite remain green                               |

The installed curl/Chromium filter passed `2` selected tests with `44`
skipped. It exercised local installed mechanisms against loopback fixtures;
it did not reach a public host. The ordinary browser-output, blocked
subresource, strict proxy, response-cap, CONNECT, cleanup, and framing cases
also passed in the complete focused file.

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

Build used by the independent probe:

```text
npm --prefix apps/components/core-domain/agent-runtime run build
```

Result: PASS.

Independent loopback probe:

```text
node --input-type=module <request-local abort/late-write/handle probe>
```

Result: PASS; `20` cycles, maximum origin close `0.90 ms`, maximum first
close `0.29 ms`, maximum second close `0.02 ms`, client bytes after abort
`0`, and identical pre/post active-handle summaries.

Focused A1 and installed mechanism regressions:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  -t 'forces installed curl redirects|denies installed Chromium'
```

Result: PASS; `1` file / `46` tests, then `2` selected tests / `44` skipped.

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

Full Agent Runtime:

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

Repository and integrity:

```text
npm run fitness
git diff --check
```

Result: PASS; governance, strict module documentation, plugin runtime
contract, Turbo fitness entrypoint, and whitespace validation completed
successfully.

Scoped import/export, manifest, Gateway, fixture-marker, and reserved-host
searches found no correction escape, public surface, dependency, capability,
or production evidence leak.

## findings_by_severity

### critical

None.

### high

None.

### medium

None. Report 34's established-HTTP abort-coupling finding is closed.

### low

None.

### informational

- The proxy is an internal bounded defense and not an OS network namespace.
  It does not claim to constrain activity performed wholly inside an
  admitted provider process.
- HTTPS CONNECT remains an address-pinned opaque tunnel; hostname and
  certificate verification remain with the installed client/browser.
- Provider-native host enforcement remains the A3 veto, and execution-time
  grant compatibility remains A4. This A1 result activates neither.

## scope_non_leak_and_stop_conditions

| Stop condition                                                    | Result |
| ----------------------------------------------------------------- | ------ |
| Established HTTP abort still depends on idle/lease/global close   | No     |
| A late callback can write after request-local termination         | No     |
| Cleanup is non-idempotent or grows active handles                 | No     |
| Raw request/header/socket/error material enters evidence          | No     |
| Normal HTTP, framing, cap, grammar, pinning, or CONNECT regresses | No     |
| Installed curl or Chromium safety regression fails                | No     |
| A2 result ordering or report-92 acceptance regresses              | No     |
| Another source/test file is required                              | No     |
| Public/export/Gateway/dependency/capability surface changes       | No     |
| A3/A4, Track B, or P1-P4 is activated                             | No     |

No stop condition fired and no additional correction scope is required.

## recommendation

**PASS the final bounded A1 established-HTTP abort-coupling correction.**

The report-34 medium finding is closed, and all report-94 positive controls
remain green under Node 22/npm 10. This is acceptance of the bounded A1
correction only; it does not pass or activate G2. **G2 remains deferred**
pending the separately owned A3/A4 decisions and required fan-in evidence.
