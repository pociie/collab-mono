# A1 Bounded Correction Final Revalidation

## execution_provenance

- execution_mode: `orca_orchestration`
- validation_role: independent, review-only validator of the bounded A1
  correction
- executor: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_6c780eb41559` / `ctx_b4f3f62a516e`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- validated_at: `2026-07-27T18:06:39+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-agent-runtime-host-input-admission-v1`
- owner: `apps/components/core-domain/agent-runtime`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- authorization: review only
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/94-a1-correction-final-revalidation-report.md`

This validator changed no product source, test, plan, prior report, public
contract, package entry, Gateway source, root configuration, dependency,
lockfile, A2/A3/A4, Track B, or P1-P4 artifact. The shared worktree contains
separately owned A2, Gateway, Harness, plan, and generated-evidence changes;
they were excluded from the A1 correction verdict and were not edited.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
  (active execution record, Execution Scope Lock, hard-safety floor, Phase
  2B, G2, validation ladder, and global stop conditions)
- A1 readiness:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/30-a1-host-admission-readiness-report.md`
- Original A1 implementation:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/31-a1-host-admission-implementation-report.md`
- Independent proxy audit:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/32-a1-proxy-security-audit.md`
- Bounded correction:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/33-a1-bounded-correction-report.md`
- A2 final acceptance:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/92-a2-final-revalidation-report.md`
- Failed first A1 validation:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/93-a1-host-admission-validation-report.md`
- The complete current authorized A1 owner diff, including the six corrected
  files and the unchanged portions of the original ten-file A1 slice
- Installed Claude, Codex, Ollama, curl, Playwright/Chromium mechanisms and
  their focused loopback-only regressions

## authorized_diff_and_scope_audit

The complete A1 product/test owner set remains:

1. `domain/tooling/runtime-host-invocation-policy.ts`
2. `application/runtime-host-invocation-admission.ts`
3. `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. `adapters/outbound/model-execution/cli-command-runner.ts`
5. `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
6. `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
7. `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
8. `adapters/outbound/model-execution/local-tool-context.ts`
9. `adapters/outbound/model-execution/browser-fetch.ts`
10. `test/runtime-host-invocation-admission.test.ts`

The bounded correction itself is confined to the six files recorded in
report 33: the domain policy, application admission, proxy, CLI runner,
browser adapter, and focused A1 test. Repository-wide A1-symbol and policy-id
searches found references only in the ten owner files above. No A1 symbol is
exported from an Agent Runtime public entry or package subpath and no A1
reference occurs in Gateway.

No package manifest, lockfile, boundary map, root configuration, provider or
MCP registration, grant surface, public type/export, capability registry,
A2/A3/A4 surface, or P1-P4 artifact is part of the A1 diff. The unrelated
dirty Gateway package manifest and Gateway source paths predate and remain
outside this owner verdict.

The A1 correction does not activate a capability. Provider-enabling CLI
shapes remain denied, WebSocket is explicitly denied in browser fetch, MCP
and provider-host behavior remain A3 work, grants remain A4 work, and
`development_open` has no A1 exception.

## command_results

Every authoritative Node command ran after selecting Node 22.

| Command or probe                                                                              | Result                                                                                              |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `node --version`; `npm --version`                                                             | PASS; `v22.23.1`, `10.9.8`                                                                          |
| Focused A1 file                                                                               | PASS; 1 file / 45 tests                                                                             |
| Report-30 six-file Agent Runtime matrix                                                       | PASS; 6 files / 159 tests                                                                           |
| Full Agent Runtime suite                                                                      | PASS; 98 files / 952 tests                                                                          |
| Agent Runtime `typecheck`                                                                     | PASS                                                                                                |
| Agent Runtime `build`                                                                         | PASS                                                                                                |
| Agent Runtime lint with `--no-cache`                                                          | PASS; zero errors                                                                                   |
| Adjacent Gateway unified-stream and terminal-client tests                                     | PASS; 2 files / 4 tests                                                                             |
| Adjacent Gateway `typecheck`                                                                  | PASS                                                                                                |
| `npm run fitness`                                                                             | PASS; governance, strict module documentation, plugin runtime contract, and Turbo command completed |
| Installed Claude/Codex/Ollama compatibility plus installed curl and Chromium loopback filters | PASS; 3 selected tests, 42 skipped                                                                  |
| Corrected proxy/browser adversarial filter                                                    | PASS; 13 selected tests, 32 skipped                                                                 |
| Independent built-policy IPv4/IPv6 boundary matrix                                            | PASS; 17 cases, zero mismatches                                                                     |
| A1 production synthetic-marker scan                                                           | PASS; no test fixture marker or reserved test hostname in the nine production files                 |
| A1 symbol/import/export/scope audit                                                           | PASS; only the ten internal owner files                                                             |
| Report Markdown Prettier check                                                                | PASS                                                                                                |
| `git diff --check` before and after report                                                    | PASS                                                                                                |

The focused/full commands were:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/agent-runtime run build
npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
```

Adjacent and repository commands were:

```text
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run fitness
git diff --check
```

The installed-mechanism and all network tests used fake spawn, injected
address admission, or loopback-only origin/proxy sockets. No model,
credential, public DNS resolver, public endpoint, or internet host was
contacted.

## replay_of_report_93_failures

| Prior finding                                             | Final result | Independent evidence                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Installed Claude/Codex canonical target basename rejected | **CLOSED**   | The resolver now retains located entrypoint and canonical target as separate admitted identities. The actual installed Claude, Codex, and Ollama entrypoints all reached one fake spawn; the spawned target may have its packaging-specific canonical basename. A mismatched entrypoint-to-target proof still fails before spawn.                                          |
| Outside-root path-valued environment forwarded            | **CLOSED**   | `HOME`, `TMPDIR`, provider model, certificate, and single-path material are canonicalized and retained only inside an admitted read root. `PATH` is canonicalized, deduplicated, and narrowed to admitted directories plus the proved entrypoint/target directories. Outside values were absent; an admitted in-root value was preserved.                                  |
| Nested sandbox getter invoked                             | **CLOSED**   | The complete sandbox descriptor is copied through own data descriptors. The adversarial nested getter count stayed zero and spawn stayed zero. Accessor-backed ambient environment likewise stayed uninvoked.                                                                                                                                                              |
| IPv6 special/transition ranges treated as global          | **CLOSED**   | The reviewed table denies protocol-assignment, benchmarking, ORCHID, ORCHIDv2, 6to4, documentation, mapped blocked IPv4, zone-id, unique-local, link-local, and multicast cases. A direct built-policy matrix also checked both sides of the `2001::/23`, `2001:db8::/32`, `2620:4f:8000::/48`, and `3fff::/20` boundaries plus IPv4/mapped boundaries with zero mismatch. |
| DNS results not deduplicated                              | **CLOSED**   | Expanded and compressed forms of the same IPv6 address collapse to one identity; selected address and `answerCount=1` are deterministic. Mixed answers still fail as a whole.                                                                                                                                                                                              |
| Unobserved final browser URL accepted                     | **CLOSED**   | Admission and observation are now separate. The final check is a read-only `hasObservedUrl`; an unobserved final URL caused zero title/body reads and a stable failed result.                                                                                                                                                                                              |
| Proxy failure allowed fallback navigation                 | **CLOSED**   | Both the route block flag and retained proxy failure participate in the fallback predicate. The retained-failure probe made exactly one `goto`.                                                                                                                                                                                                                            |
| Missing-port CONNECT reached connector                    | **CLOSED**   | Only strict `hostname:decimal-port` or `[IPv6]:decimal-port` authority grammar is accepted. Missing port, query, relative HTTP form, request body, whitespace/userinfo/path/fragment ambiguity, and invalid port all fail before the connector.                                                                                                                            |
| Hung Playwright context prevented proxy cleanup           | **CLOSED**   | Context, browser, and proxy cleanup are attempted independently and bounded. A permanently pending context close did not prevent proxy close and the fetch settled inside the test lease.                                                                                                                                                                                  |

All seven original high findings and both original medium findings from
report 93 are closed.

## replay_of_report_32_proxy_findings

### Grammar and header containment

- Absolute HTTP input is strict and rejects relative forms, HTTPS absolute
  forms at the cleartext handler, proxy authentication, request bodies,
  unsupported methods, Upgrade, and malformed authorities before connect.
- CONNECT requires one explicit valid port and either a non-ambiguous host or
  bracketed IPv6.
- Request and response sanitization removes the standard hop-by-hop set plus
  every valid token named by `Connection`.
- The raw `Trailer`, `TE`, dynamic connection-token, `Keep-Alive`, and
  `Proxy-Authenticate` regression completes without a process crash and none
  reaches the forbidden side.
- Response framing is reconstructed from the bounded buffered body.
- Forwarded IPv6 `Host` is bracketed and includes a port only when nondefault.

### Connection, error, cancellation, and cleanup

- Accepted inbound, pending connector, and established outbound sockets are
  all owned and bounded.
- Closing a live CONNECT lease destroys both ends and settles within the
  cleanup bound.
- Errors on either established tunnel end become fixed
  `network_connection_denied` evidence; the injected raw error is absent.
- Client abort and proxy close mark pending work cancelled. A connector that
  resolves late is destroyed before use.
- Remote-address mismatch still forwards zero client bytes and destroys the
  candidate.
- The connection count, request/response/tunnel byte limits, idle timeout,
  connector timeout, tunnel total lifetime, proxy lease, and cleanup timeout
  all have focused regressions.
- An over-limit response is not forwarded as content. An over-limit tunnel
  chunk is rejected before it reaches the peer.
- Repeated bounded open/close/lease cycles leave no server-handle growth.

### Browser ordering and WebSocket denial

- Initial target admission occurs before Playwright load/launch.
- Context proxy with empty bypass and blocked service workers is constructed
  before routing.
- HTTP routing and `routeWebSocket` denial are installed before `newPage`.
  Absence of the installed WebSocket routing API fails closed before page
  creation.
- Installed Chromium attempted both WS and WSS against loopback-only
  fixtures. The fetch failed as a whole and the WebSocket origin observed
  zero connections.
- A route/proxy block suppresses fallback. An unobserved final URL blocks
  before reads, and a failure raised while reading is checked once more before
  content can be returned.
- Browser/context/proxy cleanup is parallel, independent, and bounded.

All original high and medium findings from report 32 are closed. Its earlier
positive controls—proxy-auth denial, Host replacement, mixed DNS denial,
pinned remote verification, zero early bytes before verification, curl
no-bypass flags, and route-before-navigation ordering—remain green.

## findings_by_severity

### critical

None.

### high

None.

### medium

None.

### low

None.

### informational

- The IPv4/IPv6 classifier deliberately favors fail-closed over acceptance of
  future or newly reassigned special-purpose ranges. A registry change may
  require an owner-reviewed compatibility update, but unknown material does
  not become reachable by default.
- Playwright WebSocket denial is tied to the installed `routeWebSocket`
  mechanism. Missing mechanism/version drift fails before `newPage`; it does
  not silently fall back to CONNECT inspection.
- Canonical executable admission is provenance and path enforcement, not
  code-signing or binary-hash attestation.

## zero_forbidden_side_effect_proof

The corrected and preserved negatives prove:

- zero spawn and zero stdin write for missing/unknown/stale profile, missing
  sandbox, shell/eval shape, unknown flag, provider-enabling flag,
  unclassified environment, malformed command, accessor-backed input,
  outside/symlink-escaping path, and mismatched executable provenance;
- zero forbidden connector calls for private/mixed DNS, malformed absolute
  HTTP, malformed CONNECT, proxy authentication, blocked redirect, and
  address mismatch;
- zero pre-verification bytes on CONNECT and zero over-limit tunnel bytes at
  the peer;
- zero fallback calls after route, WebSocket, or retained proxy block;
- zero title/body reads for an unobserved or pre-read-blocked final URL;
- zero WebSocket-origin connections for installed Chromium WS and WSS
  attempts;
- proxy cleanup occurs even when Playwright context cleanup never settles;
  and
- repeated proxy cycles do not grow server-handle count.

No negative case reached a shell, public network, model/provider, credential,
MCP host, Gateway recomputation, public contract, or newly enabled
capability.

## non_leak_proof

- `RuntimeHostInvocationAdmissionError` retains the fixed message
  `runtime host invocation blocked` and only profile, category, reason code,
  and finding count.
- DNS, canonicalization, resolver, proxy, connector, stream, and reflection
  failures are normalized before evidence recording. Raw executable, argv,
  prompt, path, environment value, URL, address, header, and socket error do
  not enter A1 evidence.
- The post-connect error regression serialized only stable metadata; its
  injected error material was absent.
- Browser failure remains the fixed `runtime_browser_fetch_failed`.
- Descriptor-safe command, argv, sandbox, environment, proxy authority, and
  resolver-return checks do not permissively invoke rejected accessors.
- The scoped production scan found no synthetic candidate marker or reserved
  test hostname in the nine A1 production files.
- Existing CLI stderr behavior remains downstream of A1 admission and is
  still subject to A2 driver/result admission; it is not represented as A1
  policy evidence.

## compatibility_and_A2_ordering

Preserved:

- actual installed Claude, Codex, and Ollama entrypoint resolution through
  their symlink/packaging-specific canonical targets;
- Claude stdin and strict stream shape, Codex documented `-` stdin carrier,
  and Ollama option-safe positional prompt behavior;
- canonical in-root `HOME` and narrowed `PATH` compatibility without
  wholesale `process.env`;
- curl headers, compression, timeout, maximum file size, bounded redirects,
  compaction, summary, and no-bypass proxy behavior;
- ordinary browser rendered title/final URL/body behavior behind the proxy;
- whole-fetch failure for blocked redirect/subresource/WebSocket and fixed
  browser error behavior;
- strict mixed-DNS and pinned-address behavior;
- ordinary A2 tool result/event identity and secret-first/prompt-injection/
  size behavior, as demonstrated by the A2-focused files inside the 159-test
  matrix and the 952-test full package suite; and
- adjacent Gateway stream/terminal consumption without policy recomputation.

`local-tool-context.ts` still collects local results and then maps every
success or failure through exactly one `runAfterToolResultHooks` pass before
`withAgentToolResultContext`. The A1 pre-host decision does not reorder,
duplicate, or bypass that A2 result boundary. Stable A1 failures therefore
remain value-free before A2, while any existing downstream provider/result
material retains A2 admission.

Intentionally not claimed:

- restriction of filesystem, shell, tool, or network behavior performed
  internally by a launched model provider;
- provider-native tool or MCP host enforcement;
- public runtime grant approval compatibility; or
- development-open, external action, provider credential, or product-feature
  activation.

Those remain A3/A4 or unselected capability work, not A1 closure evidence.

## stop_condition_audit

| Stop condition                                                    | Result                                   |
| ----------------------------------------------------------------- | ---------------------------------------- |
| Public/export/Gateway/root/dependency change required             | Not observed                             |
| Wholesale environment inheritance required                        | No                                       |
| Canonical material reaches host before admission                  | No                                       |
| Missing resolver/sandbox/profile/mechanism falls through          | No; fails closed                         |
| Curl or Chromium can bypass the runtime proxy                     | Not observed in loopback mechanism tests |
| Redirect/subresource/WS/WSS reaches a forbidden host              | No                                       |
| Malformed proxy input reaches connector or crashes owner          | No                                       |
| Live tunnel, late connector, or browser cleanup remains unbounded | No                                       |
| Raw rejected material is needed in evidence                       | No                                       |
| A2 result ordering or secret-first behavior regresses             | No                                       |
| A3/A4, Track B, P1-P4, or a capability is activated               | No                                       |

No task stop condition fired.

## residual_risk

- Provider-internal tool, shell, filesystem, or network activity remains
  outside A1's process-launch and runtime-owned fetch edges. It stays denied
  pending A3 rather than being overclaimed here.
- HTTPS CONNECT pins and verifies the network address but does not decrypt
  TLS. Browser-owned WebSocket denial is therefore a required independent
  control and remains a version-sensitive compatibility tripwire.
- The finite environment key/role table must be owner-reviewed when a future
  provider needs a new authentication or path input; wholesale inheritance
  must not return.
- The short-lived proxy is bounded and loopback-only, but it is an internal
  process mechanism rather than an OS network namespace.
- G2 still requires the separate A3 and A4 vetoes plus owner posture and
  rollback evidence.

## A1_final_revalidation

**PASS.**

The bounded correction closes every high and medium finding from reports 32
and 93 while preserving the original positive controls, installed command
compatibility, A2 result ordering, stable value-free evidence, and owner
scope. The focused/full package, adjacent Gateway, typecheck/build/lint,
fitness, real loopback curl/Chromium, direct address-boundary, scope, fixture,
and diff-integrity checks are green under Node 22/npm 10.

This accepts only the strict internal A1 host invocation/network admission
slice. **G2 remains deferred** regardless of this A1 result; this report does
not authorize A3, A4, G3, `development_open`, Track B, P1-P4, a provider,
tool, MCP connection, credential, shell, public network, external action,
grant, or distributed A2A.
