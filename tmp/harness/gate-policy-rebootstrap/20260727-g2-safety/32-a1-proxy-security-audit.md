# A1 Proxy Security Audit

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_0ae16c487838` / `ctx_ef0f6f50ba40`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- reviewed_at: `2026-07-27`
- selected_slice: `g2-track-a-a1-network-independent-security-audit`
- review_mode: `read_only`
- recommendation: `RETURN`
- gate_state: `G2=defer`
- product_feature_state: `P1-P4=not_selected`

The audit read `AGENTS.md`, the module operating model, the agent workflow, the
active plan, reports 30 and 31, and only the A1 implementation and focused test
surfaces needed for this network review. No product, test, plan, root
configuration, public contract, dependency, or prior report was edited.

The focused test was rerun with the locally active Node `v24.16.0` and npm
`11.13.0`, not the implementation report's authoritative Node 22/npm 10
toolchain. That is an environment variance for this audit, not a product
finding; the failures below are source-level or were reproduced by direct
loopback socket probes under the active runtime.

## scope_and_integrity

Reviewed production:

1. `domain/tooling/runtime-host-invocation-policy.ts`
2. `application/runtime-host-invocation-admission.ts`
3. `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. the proxy/curl portions of
   `adapters/outbound/model-execution/local-tool-context.ts`
5. `adapters/outbound/model-execution/browser-fetch.ts`

Reviewed test:

6. `test/runtime-host-invocation-admission.test.ts`

The A1 symbols remain internal imports. There is no A1 diff in the Agent
Runtime package manifest, root manifest/lockfile, boundary map, public package
entries, inbound/read-model/composition entries, Gateway, or capability
registration. The working tree contains separately owned Gateway and A2
changes, but report 31's A1 ten-file set does not introduce a public/export,
Gateway, dependency, or capability change.

## findings_by_severity

### High — RETURN: hop-by-hop forwarding exposes a reachable process crash

`sanitizedHeaders` removes only `proxy-authorization`,
`proxy-connection`, `connection`, and `host`. It does not:

- parse tokens named by `Connection`;
- remove `Keep-Alive`, `TE`, `Trailer`, `Transfer-Encoding`, or `Upgrade`;
- sanitize hop-by-hop response headers; or
- remove `Proxy-Authenticate` from an origin response.

A raw absolute-form request carrying `Trailer: X-Trailer` without a matching
outbound transfer encoding made `httpRequest` throw
`ERR_HTTP_TRAILER_INVALID` during stream completion. The exception escaped
`handleHttpRequest` and terminated the Node process. A second probe proved
that `Connection: X-Hop` still forwards `X-Hop`, `TE: trailers` reaches the
origin, and origin `Connection`, `Keep-Alive`, and `Proxy-Authenticate`
headers are returned to the proxy client.

This is a product defect, not a probe or environment limitation. The proxy is
loopback-only and short-lived, which limits exposure, but it is unauthenticated
and its active port is supplied to a child process. More importantly, unsafe
header material must not be able to escape the stable failure boundary and
crash the owning runtime.

### High — RETURN: CONNECT teardown can hang permanently and leaves an inbound socket

`close()` destroys only sockets returned by the outbound connector. It does
not track or destroy accepted server sockets or the CONNECT `client` duplex.
In a real loopback CONNECT probe:

- the tunnel returned `200 Connection Established`;
- `proxy.close()` did not resolve within 400 ms while the client was open;
- it still did not resolve after the client was destroyed;
- it still did not resolve after the loopback origin peer was destroyed; and
- the probe retained socket handles until its subprocess was terminated.

The same defect appeared in the early-data probe: after both tunnel ends were
destroyed, `close()` still had not resolved after one second. This violates
report 30's required close-on-success/failure/timeout/cancellation behavior and
can hang `finally` in both browser and curl ownership paths.

Fifty repeated open/close cycles with no traffic had zero handle delta. That
positive result does not mitigate the live-CONNECT leak: teardown is correct
only before a tunnel has been established.

### High — RETURN: CONNECT socket errors can escape as raw unhandled errors

After `defaultConnect` resolves, its stable pre-connect error listener is
removed. `handleConnect` adds no stable error listener to either tunnel end.
A deterministic injected post-connect outbound socket error terminated the
process as an unhandled `error` event and printed the injected raw error text
and stack.

Natural resets and tunnel errors therefore have a crash and evidence-leak
path after admission. Both directions need stable error handling that records
only value-free evidence and destroys the paired sockets.

### High — RETURN: WebSocket rejection is not implemented for WSS

The browser installs `context.route("**/*", ...)` and treats a `ws:` or `wss:`
URL as unsupported if that handler sees it. Installed Playwright does not
deliver WebSocket handshakes to ordinary HTTP routing. A loopback-only
Chromium probe observed only the document URL in the route handler while a
`ws://` connection upgraded successfully and changed the page body to
`opened`.

Plain WS happens to be disrupted by the current HTTP proxy because the proxy
replaces `Connection` with `close`, although it still forwards `Upgrade`.
That incidental behavior is not an explicit denial and is not tested. WSS
uses CONNECT, and the proxy cannot distinguish an HTTPS navigation tunnel
from a WSS tunnel: after host admission and remote-address verification it
forwards arbitrary client bytes. Thus a public WSS target is admitted and
pinned rather than rejected, contrary to the explicit A1 accepted/rejected
contract and stop condition. Private WSS hosts remain blocked by host
admission, so this is an unsupported-capability bypass rather than a
private-address bypass.

### High — RETURN: required transport bounds and lifetime controls are incomplete

The implementation bounds parsed request headers, outbound socket count, and
HTTP request-body bytes, and curl separately bounds redirects, time, and
response size. It does not bound:

- accepted/inbound client connections;
- CONNECT tunnel bytes in either direction;
- proxy response bytes for browser traffic;
- CONNECT or outbound socket idle time;
- the lifetime of a proxy/tunnel independently of the caller; or
- a connector that remains pending after the client aborts or the proxy closes.

The `maxConnections` check counts only established/pending outbound
connectors, after request parsing/admission. `requestTimeout` and
`headersTimeout` do not impose a CONNECT tunnel lifetime. Browser content is
sliced after rendering, not bounded at transport. These gaps violate the
selected contract's explicit concurrent-connections/headers/bytes/redirects/
lifetime requirement.

There is also a narrow body-limit race: the request `data` listener destroys
the socket when a chunk crosses the limit while `request.pipe(outbound)` has
its own listener for the same chunk. A guarded transform or rejection of
bodies on the allowed read-only methods is needed so the over-limit chunk is
provably never written.

### Medium — RETURN with the high findings: CONNECT authority parsing is not strict

`connectAuthorityUrl` wraps the authority in `https://${authority}/`. It
rejects `@`, `/`, and one trailing-colon case, but it accepts authority forms
outside strict `host:port`, including:

- `public.invalid?x`, which produced `200 Connection Established`; and
- `public.invalid` with no explicit port, which defaulted to 443 and produced
  `200 Connection Established`.

Bracketed global IPv6 with an explicit port was accepted as intended.
Unbracketed IPv4-mapped IPv6 was rejected, and the address classifier rejects
both dotted private and hexadecimal private mapped forms. The parser should
use an explicit authority grammar: bracketed IPv6 or a hostname/IP plus one
required decimal port, with no query, fragment, userinfo, whitespace, or
path.

### Medium — cancellation and late-connector handling are incomplete

When an HTTP client aborted while the injected connector was delayed, no
client bytes reached the origin, which is good. The outbound connection was
still established and remained open until explicit proxy close; there is no
abort propagation to DNS/connector work and no open-state recheck after the
connector promise resolves.

The public runner/browser surfaces expose no external `AbortSignal`, so this
audit does not request a new public cancellation contract. Internally,
request/client abort, proxy close, and owner timeouts must cancel or quarantine
pending connectors, destroy any late socket before use, and prevent a closed
proxy from adding a new tracked socket.

### Low — IPv6 HTTP Host formatting is incompatible

For an HTTP target with an IPv6 literal, the forwarded `Host` value is emitted
without brackets. The selected target remains pinned, so this is not a host
bypass, but it can produce an invalid/ambiguous authority at the origin.
Forwarded IPv6 hosts need `[address]` and `[address]:port` forms.

## positive_security_evidence

The following controls behaved correctly:

- HTTP origin-form, POST, HTTP proxy authentication, and CONNECT proxy
  authentication all returned a stable `502` and caused zero connector calls.
- Conflicting inbound `Host: private.invalid` was replaced with the admitted
  public target host before the origin request. It did not redirect the
  socket.
- Credentials and local/private literal URLs fail before connect.
- Mixed public/private DNS answers fail as a whole in the focused test.
- The cached initial decision and later admitted decisions carry one selected
  address to the connector; the default connector uses that address and
  family directly.
- A remote-address mismatch returned `502`, recorded
  `network_connection_denied`, forwarded zero early bytes, and destroyed the
  mismatched socket.
- A delayed valid CONNECT forwarded zero bytes before verification and
  forwarded the five held early-data bytes only after verification.
- Proxy authentication is rejected for both absolute HTTP and CONNECT.
- Curl uses the exact active proxy authority, `--noproxy ""`,
  `--proto =http,https`, `--proto-redir =http,https`, and a five-redirect cap.
  Curated curl environment keys exclude ambient proxy/no-proxy variables.
- Browser proxy bypass is explicitly empty, service workers are blocked, and
  the route is installed in source before `newPage` and both navigation
  attempts.
- The focused private-subresource test aborts the denied route, produces zero
  private continuation, skips fallback/body reads, and returns the fixed
  `runtime_browser_fetch_failed` value.
- Ordinary proxy open/close without traffic is idempotent and had zero handle
  delta over 50 cycles.

HTTPS CONNECT correctly pins the TCP remote address and leaves TLS/SNI and
certificate verification to curl/Chromium. It does not terminate TLS, so it
cannot inspect or rewrite SNI; this is acceptable for ordinary HTTPS only
because the client retains hostname verification. It is also why WSS requires
an explicit browser-side WebSocket denial rather than relying on CONNECT
payload inspection.

## deterministic_probe_matrix

All network probes used only `127.0.0.1`, injected admitted targets, and
loopback HTTP/TCP servers. No public internet was used.

| Probe                                     | Result                                                                                  |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| Focused Vitest file                       | PASS, `1` file / `20` tests                                                             |
| Private/mixed URL/DNS focused cases       | PASS; negative connector counts remain zero                                             |
| Proxy auth, origin-form, unsupported POST | PASS; four `502` responses, connector count zero                                        |
| Conflicting Host                          | PASS for pinning; origin received admitted host, not conflicting host                   |
| Dynamic hop-by-hop request headers        | FAIL; `X-Hop` and `TE` reached origin                                                   |
| Hop-by-hop response headers               | FAIL; `Connection`, `Keep-Alive`, and `Proxy-Authenticate` reached client               |
| `Trailer` request                         | FAIL; uncaught `ERR_HTTP_TRAILER_INVALID`, process exit 1                               |
| Malformed CONNECT query authority         | FAIL; `public.invalid?x` received `200`                                                 |
| CONNECT without explicit port             | FAIL; received `200` with implicit 443                                                  |
| Bracketed global IPv6 authority           | PASS through strict host admission seam                                                 |
| IPv4-mapped private address               | PASS; dotted and hexadecimal forms rejected                                             |
| Early CONNECT bytes                       | PASS; zero before verification, bytes only after verification                           |
| Remote mismatch                           | PASS; `502`, zero origin bytes, stable reason                                           |
| HTTP client abort during pending connect  | Partial; zero origin bytes, but pending outbound peer remained until close              |
| Plain HTTP Upgrade                        | Partial; no WebSocket tunnel, but `Upgrade` was forwarded as an ordinary request header |
| Installed Chromium ordinary route vs WS   | FAIL; route saw only document, WS upgraded and page observed `opened`                   |
| Live CONNECT close                        | FAIL; close unresolved after client and origin teardown                                 |
| Post-connect socket error                 | FAIL; raw unhandled error, process exit 1                                               |
| 50 idle open/close cycles                 | PASS; active-handle delta zero                                                          |
| Scoped export/dependency/Gateway scan     | PASS for A1 owner diff                                                                  |
| `git diff --check` before packet          | PASS                                                                                    |

The direct malformed-header and socket-error probes intentionally ran in
child Node processes because the observed defect terminates the process.
The live-tunnel probes were terminated after bounded races proved `close()`
did not settle; that is negative product cleanup evidence, not a successful
cleanup claim.

## required_bounded_corrections

Keep the correction internal and owner-local:

1. In `runtime-network-egress-proxy.ts`, strictly parse absolute HTTP targets
   and explicit CONNECT `host:port` authorities. Reject query/fragment,
   userinfo, whitespace, missing port, invalid brackets, unsupported Upgrade,
   and unexpected request bodies before connector use.
2. Sanitize both request and response headers. Remove the standard
   hop-by-hop set and every header named by `Connection`; reconstruct framing
   locally. Catch outbound construction/stream errors and translate them into
   stable failure without throwing from event callbacks.
3. Track accepted client sockets and both tunnel ends. Add stable error,
   abort, end, and close coupling; destroy both sides on any terminal event.
   Recheck `closed` after every awaited admission/connect, destroy late
   sockets, and make `close()` bounded and resolving.
4. Apply limits to inbound connections, pending connectors, tunnel/request/
   response bytes, idle time, and total lease lifetime. The limit must prevent
   bytes, not merely notice them after they have been forwarded.
5. In `browser-fetch.ts`, install an explicit supported Playwright WebSocket
   interception/denial mechanism before `newPage` (for the installed version,
   `routeWebSocket` is the likely seam) and fail the whole fetch on an attempt.
   Do not rely on ordinary `context.route` or CONNECT inspection.
6. Extend only the focused A1 test with raw loopback HTTP/CONNECT cases for
   the findings above, plus an installed Chromium loopback WS/WSS denial case
   and repeated live-tunnel teardown. Assert zero offending-target connects,
   zero pre-verification bytes, stable value-free failures, bounded close, and
   no active-handle growth.

The smallest expected correction set is the internal proxy, browser adapter,
and focused A1 test. `local-tool-context.ts` should change only if an existing
internal timeout/cancellation seam must be threaded; no new public signal,
package export, dependency, Gateway change, capability, root configuration,
or plan change is justified.

## recommendation

`RETURN` the completed A1 network portion for the bounded corrections above.
The positive URL/DNS pinning, proxy-auth rejection, Host override,
remote-address verification, early-byte ordering, proxy-env removal, and
private-subresource behavior are useful and should be preserved, but they do
not close the selected contract while malformed headers can crash the
process, live CONNECT prevents cleanup, post-connect errors escape stable
evidence, WSS is not rejected, and required bounds are missing.

This is not authorization to activate A1, A3/A4, Track B, or P1-P4. G2 remains
deferred after correction and requires a fresh independent A1 rerun before
fan-in reconsideration.
