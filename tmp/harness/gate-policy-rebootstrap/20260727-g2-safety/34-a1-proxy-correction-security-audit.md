# A1 Proxy Correction Security Audit

## execution_provenance

- execution_mode: `orca_orchestration`
- validation_role: focused independent defensive re-audit
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_b426976fd954` / `ctx_342969c5418b`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- reviewed_at: `2026-07-27`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-proxy-correction-independent-security-audit`
- review_mode: `read_only`
- recommendation: `RETURN`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/34-a1-proxy-correction-security-audit.md`

This audit made no product, test, plan, public contract, package entry,
Gateway, root configuration, dependency, lockfile, A2/A3/A4, Track B, or
P1-P4 edit. All network probes used only loopback servers, injected admitted
targets, reserved `.invalid` names, and installed local executables. No public
DNS, model, provider, or internet host was contacted.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- active
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- A1 readiness contract:
  `30-a1-host-admission-readiness-report.md`
- original A1 implementation:
  `31-a1-host-admission-implementation-report.md`
- proxy security audit and mandatory corrections:
  `32-a1-proxy-security-audit.md`
- bounded correction claim:
  `33-a1-bounded-correction-report.md`
- prior independent host-admission validation:
  `93-a1-host-admission-validation-report.md`
- corrected Agent Runtime policy, admission, proxy, runner, browser adapter,
  and focused A1 test
- compiled package output only for direct read-only Node 22 probes; source was
  newer than neither compiled proxy nor compiled browser output

The shared worktree still contains separately owned Gateway, A2, Harness,
plan, and run-local evidence changes. The A1 correction remains internal to
Agent Runtime and does not add an A1 package export, dependency, Gateway
mapping, capability, or public contract.

## outcome

**RETURN.**

The correction closes the report-32 process-crash/evidence-leak, strict
grammar, hop-by-hop framing, WebSocket, remote-pinning, early-byte,
late-connector, live-CONNECT cleanup, byte/connection/idle/lease,
browser-cleanup, and repeated-handle findings. Positive public-shaped HTTP and
HTTPS compatibility also succeeds through the pinned proxy, and private,
mixed, redirect, and subresource targets retain zero forbidden connects.

One explicit acceptance requirement remains open: after an ordinary HTTP
request has reached its admitted origin, aborting the proxy client does not
immediately destroy the paired outbound socket. The origin connection remains
open until its idle timer fires or the entire proxy is closed. Because the
task permits PASS only when every report-32 finding and the
accepted/client/outbound socket-coupling criterion are closed, this bounded
resource-lifecycle defect requires RETURN even though it is no longer an
unbounded leak.

## finding_by_severity

### Medium — acceptance blocker: established HTTP client abort is not coupled to the outbound socket

`handleHttpRequest` marks the request-local `PendingConnection` cancelled on
`request.aborted` or premature `response.close`. That correctly quarantines a
connector which has not resolved yet. After `pinnedSocket` returns, however,
the cancel callbacks retain no reference to the verified socket,
`ClientRequest`, or pinned agent. A client abort while the origin response is
pending therefore records a stable failure through the accepted inbound
socket, but leaves the origin connection running.

A deterministic loopback probe used a read-only GET whose origin accepted the
request and deliberately withheld its response:

- the proxy client was destroyed after the origin observed the GET;
- after 80 ms, the origin still had one open socket;
- with `idleTimeoutMs=300`, the origin socket closed only by 430 ms;
- `proxy.failure()` was the stable
  `network_connection_denied`; and
- explicit `proxy.close()` closed the origin socket immediately and resolved
  in 1 ms in the companion probe.

With a 1,000 ms idle bound, the same origin socket was still open 150 ms after
client abort and closed only when the whole proxy was explicitly closed.
Thus the connection is bounded by the idle/lease floors, so this is not the
previous unbounded CONNECT leak. It still violates the selected correction
contract's requirement to couple accepted client and outbound terminal
events, wastes origin work after cancellation, and leaves request-local
cleanup dependent on a later global timer.

No other new security or compatibility defect was reproduced.

## report_32_closure_matrix

| Report-32 requirement                 | Result                        | Independent evidence                                                                                                                        |
| ------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| No malformed-header process crash     | PASS                          | Raw `Trailer`, `TE`, dynamic `Connection` token, and proxy headers returned `200`; Node exited 0                                            |
| Full request hop-by-hop stripping     | PASS                          | Origin received only rewritten admitted `Host` and `Connection: close`                                                                      |
| Full response hop-by-hop stripping    | PASS                          | Client did not receive dynamic response hop header, `Keep-Alive`, or `Proxy-Authenticate`                                                   |
| No raw post-connect error/leak        | PASS                          | Injected marker error produced stable `network_connection_denied`, destroyed the client, and Node exited 0 without marker output            |
| Strict absolute HTTP form             | PASS                          | Relative form, HTTPS absolute form, credentials, and request body all returned `502`; zero new connector calls                              |
| Strict explicit CONNECT authority     | PASS                          | Missing port, query material, port zero, unbracketed IPv6, proxy auth, and ambiguous forms all returned `502`; zero new connector calls     |
| Proxy auth denied                     | PASS                          | HTTP and CONNECT proxy authentication fail before connect                                                                                   |
| No Upgrade/WS/WSS capability          | PASS                          | Raw HTTP/CONNECT Upgrade attempts returned `502` with zero connects; installed Chromium WS/WSS test produced zero WebSocket-origin connects |
| Remote-address pinning                | PASS                          | Mismatch returned `502`, origin received zero bytes, and stable failure was retained                                                        |
| Zero client bytes before verification | PASS                          | Delayed CONNECT origin bytes were `0` before verification and exactly the held five bytes afterward                                         |
| Request-body bound                    | PASS                          | A one-byte declared body returned `502` with zero connector calls                                                                           |
| Response-byte bound                   | PASS                          | Over-limit response returned `502` and no origin payload crossed                                                                            |
| Tunnel-byte bound                     | PASS                          | Five bytes against a four-byte lease produced zero origin bytes and closed both ends                                                        |
| Accepted connection bound             | PASS                          | With max one, the second accepted client was destroyed                                                                                      |
| Idle bound                            | PASS                          | Idle CONNECT closed both sides with stable failure                                                                                          |
| Per-tunnel total lifetime             | PASS                          | Periodic sub-limit traffic could not extend the tunnel beyond the configured total bound                                                    |
| Overall proxy lease                   | PASS                          | Retained inbound socket was destroyed and the listener became unavailable after lease expiry                                                |
| Pending/late connector quarantine     | PASS                          | Close resolved immediately; the later connector socket was destroyed and no peer remained                                                   |
| Live CONNECT close                    | PASS                          | Close resolved in 0–2 ms in independent runs and destroyed client/origin ends                                                               |
| Idempotent close                      | PASS                          | Repeated close/open behavior remained stable                                                                                                |
| Accepted/client/outbound coupling     | **FAIL for established HTTP** | Client abort left the admitted origin socket open until idle timeout or global proxy close                                                  |
| Browser route before page             | PASS                          | Focused order is HTTP route, WebSocket route, then `newPage`                                                                                |
| Browser independent cleanup           | PASS                          | Hung context close did not prevent proxy close; operation stayed below the 3 s bound                                                        |
| No active-handle growth               | PASS                          | Twenty live-tunnel cycles: `Socket 1, Server 1` before and after; origin peers zero                                                         |
| Stable browser failure                | PASS                          | Fixed `runtime_browser_fetch_failed`; raw route/proxy values absent                                                                         |

## positive_and_no_bypass_evidence

### Public-shaped HTTP and HTTPS compatibility

- A raw public-shaped absolute HTTP GET returned `200 OK`; the origin received
  the admitted host rather than a conflicting inbound `Host`.
- Installed Chromium loaded a self-signed, loopback-only HTTPS origin through
  the corrected proxy and returned success with
  `title: HTTPS positive secure body`.
- The HTTPS origin observed SNI `public.invalid` and
  `Host: public.invalid:<ephemeral-port>`.
- The test-only Playwright wrapper enabled certificate acceptance solely for
  the ephemeral self-signed fixture. Production code remains responsible for
  ordinary browser/curl hostname and certificate verification and was not
  changed.
- The certificate and key were generated in memory and passed through
  process-local environment values; no probe file was written.

Chromium made two admitted public tunnel connects for the positive HTTPS run,
while the HTTPS origin observed one rendered document request. Both connects
used the injected pinned loopback target; no private or public internet
destination was available.

### Private, mixed, redirect, and subresource denial

- Private literal and local hostname cases fail before browser launch or
  connector use in the focused matrix.
- Mixed public/private DNS answers fail as a whole and do not produce an
  outbound connect.
- The real installed curl redirect probe recorded public connects `1`,
  private connects `0`, and retained `non_global_address_denied`.
- An installed Chromium page with a private image subresource returned
  `runtime_browser_fetch_failed`; public connects were `1` and private
  connects were `0`.
- Installed Chromium page-created WS and WSS attempts returned a failed fetch
  and WebSocket-origin connects `0`.
- Browser final observation, proxy-failure fallback suppression, route-before-
  page ordering, post-read block detection, and fixed error projection all
  pass focused regressions.

## bounds_cleanup_and_handle_evidence

- Delayed admitted CONNECT: bytes before verification `0`; held bytes after
  verification `5`; close `1 ms`; client destroyed; origin peers `0`.
- Remote mismatch: origin bytes `0`; `502`; stable
  `network_connection_denied`.
- Post-connect socket error: process survived, client destroyed, fixed
  failure retained, injected marker absent.
- Late connector after close: close `0 ms`; late socket destroyed; origin
  peers `0`.
- Response cap: `502`; over-limit body absent.
- Tunnel cap: origin bytes `0`; client destroyed.
- Connection/lease cap: excess accepted client destroyed; retained first
  client destroyed at lease expiry; listener unavailable.
- Twenty repeated live CONNECT open/close cycles:
  - before: `Socket=1`, `Server=1`;
  - after: `Socket=1`, `Server=1`;
  - active origin peers: `0`.
- Fifty idle open/close cycles and the focused five lease cycles also remain
  green.

The first exploratory idle probe did not consume the local test client's
CONNECT response and therefore left its local `destroyed` property stale; an
isolated consuming probe observed client `end`/`close`, origin peer closure,
and stable idle failure. This was a probe-client observation artifact, not a
product failure.

## commands_and_results

All authoritative commands ran after `nvm use 22`.

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts
```

Result: PASS, `1` file / `45` tests, including installed local curl and
Chromium loopback probes.

```text
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
```

Result: PASS; typecheck and full package `98` files / `952` tests.

Direct Node 22 probes:

1. absolute/CONNECT grammar, proxy auth, hop-by-hop request/response headers,
   trailer non-crash, conflicting Host, and connector counts;
2. delayed CONNECT early bytes, remote mismatch, post-connect socket error,
   live close, and late connector quarantine;
3. body/response/tunnel/connection/idle/total-lifetime/overall-lease bounds;
4. twenty repeated live-tunnel close cycles and active-handle comparison;
5. installed Chromium HTTPS/SNI/Host positive behavior and private
   subresource zero-connect behavior; and
6. established HTTP client-abort/outbound-coupling timing.

Result: all passed except the established HTTP coupling finding above.

```text
git diff --check
```

Result: PASS before this packet. A scoped diff/export scan found no A1 package
manifest, lockfile, root config, public entry, Gateway, or dependency change.
The working tree's Gateway files belong to the separately reported G0B slice,
not this A1 correction.

## minimal_internal_correction_scope

The remaining correction should require only:

1. `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
2. `test/runtime-host-invocation-admission.test.ts`

In `handleHttpRequest`, make the existing client-abort/premature-response-close
callback own a request-local cleanup function after verification. It must
destroy the verified socket, outbound `ClientRequest`, and pinned agent
immediately, remain idempotent with normal response completion, record only
the existing stable failure, and prevent later response callbacks from
writing. Add a loopback regression whose origin withholds its response and
asserts prompt origin-socket closure after client abort without calling global
`proxy.close()` first.

Preserve all currently green grammar, header reconstruction, response cap,
pinning, early-byte, late-connector, CONNECT lifecycle, browser, and
compatibility behavior. No browser, policy, application, CLI, local tool,
public/export, Gateway, root config, dependency, capability, A2/A3/A4, Track B,
or P1-P4 change is justified.

## residual_risk_and_gate_state

- HTTPS CONNECT remains an address-pinned opaque tunnel; TLS hostname and
  certificate verification stay with curl/Chromium.
- The proxy intentionally overblocks unreviewed address space.
- Provider-internal network, shell, filesystem, native tool, MCP, and grant
  behavior remains outside A1 and under the separate A3/A4 vetoes.
- An underlying resolver or third-party close operation can remain pending
  outside the admitted lease, but late results cannot be used by the proxy.

A1 is substantially corrected but does not receive PASS until the HTTP
terminal-event coupling regression is fixed and independently rerun. A3/A4
must not be activated from this packet, and **G2 remains deferred**.
