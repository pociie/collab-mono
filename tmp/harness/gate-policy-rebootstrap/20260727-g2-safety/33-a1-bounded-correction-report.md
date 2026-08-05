# A1 Strict Host Admission Bounded Correction

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_4a4794a285c2` / `ctx_d61d103ced3e`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T17:55:09+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-a1-bounded-host-admission-correction`
- owner: `apps/components/core-domain/agent-runtime`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- acceptance_authority:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/32-a1-proxy-security-audit.md`
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/93-a1-host-admission-validation-report.md`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`

The correction remained inside the coordinator-authorized A1 Agent Runtime
owner set. It did not edit `local-tool-context.ts`, an A2 file, a CLI adapter,
a public type/export/index, Gateway, a package or root manifest, a dependency
or lockfile, provider registration, MCP, grants, A3/A4, Track B, or P1-P4.

## files_changed

Production:

1. `apps/components/core-domain/agent-runtime/domain/tooling/runtime-host-invocation-policy.ts`
2. `apps/components/core-domain/agent-runtime/application/runtime-host-invocation-admission.ts`
3. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-command-runner.ts`
5. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/browser-fetch.ts`

Focused test:

6. `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

Run-local evidence:

7. `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/33-a1-bounded-correction-report.md`

The shared worktree still contains separately owned A2, Gateway, Harness, plan,
and generated-evidence changes. They were preserved and were not reformatted
or reverted.

## corrected_semantics

### executable, sandbox, and environment admission

- Executable resolution now returns a located entrypoint and its canonical
  target as one descriptor-safe record. The profile name is checked against
  the requested and located entrypoint, while spawn receives the proved
  canonical target. This preserves installed Claude and Codex packages whose
  canonical target basename differs from the supported command name.
- The application boundary canonicalizes the located entrypoint again and
  requires it to equal the resolver's canonical target before spawn. Both
  paths must be absolute, executable discovery remains targeted, and existing
  same-name and canonical path/symlink protections remain strict.
- The complete sandbox is snapshotted from own data descriptors, including
  roots, mounts, blocked patterns, execution policy, and nested arrays.
  Accessor, symbol, prototype, type, reflection, and malformed numeric material
  blocks without invoking a getter or reaching spawn.
- Environment keys retain finite per-profile selection. Path-bearing keys are
  classified as a single path or path list and canonicalized. A single path is
  retained only inside an admitted read root; an outside or uninspectable
  ambient path is omitted. `PATH` is reduced to canonical admitted entries and
  the two proved installed-entrypoint/canonical-target directories required
  for strict CLI compatibility. Explicit overrides remain limited to the
  existing non-path Ollama keys; unknown explicit material still blocks.
- Ambient environment snapshots are themselves descriptor-inspected. An
  accessor-backed or otherwise uninspectable snapshot blocks with stable
  environment evidence.

### address and DNS admission

- The IPv6 prefix heuristic was replaced with a full parser and a reviewed
  fail-closed table covering unspecified, loopback, discard-only, IETF
  protocol assignment, benchmarking, ORCHID, documentation, 6to4, AS112,
  unique-local, link-local, and multicast ranges.
- IPv4-mapped IPv6 is classified through the IPv4 table in both dotted and
  hexadecimal representations. Zone identifiers, malformed compression,
  unknown forms, and addresses outside reviewed global unicast block.
- DNS answers receive canonical address identities, are deduplicated before
  the answer bound and deterministic selection, and still fail as a whole on
  any non-global member. Raw addresses remain absent from evidence.

### proxy grammar, framing, and observation

- Ordinary proxy requests now require strict absolute-form `http://` targets,
  read-only methods, no authentication, no upgrade, and no request body or
  transfer framing. CONNECT requires an explicit decimal port and either one
  hostname/IPv4 authority or bracketed IPv6; userinfo, whitespace, path,
  query, fragment, ambiguous colons, missing/empty ports, and invalid ranges
  block before admission or connector use.
- Forwarded IPv6 `Host` authorities are bracketed. The request and response
  paths remove the standard hop-by-hop set and every header named by
  `Connection`. Response framing is reconstructed from a bounded complete
  body, and request bodies are never piped, closing the prior trailer/body
  race.
- Every HTTP construction, stream, socket, server, and callback failure is
  contained behind a stable value-free network admission error. No raw socket,
  header, URL, DNS, or connector error is copied.
- The proxy now has an append-only private observation ledger. Route admission
  and actual proxy requests add normalized observed URLs; final browser
  consistency performs a read-only lookup and cannot create a missing
  observation.

### transport ownership and cleanup

- Accepted inbound sockets, pending connector leases, and verified outbound
  sockets are tracked independently. A close or abort marks pending work
  cancelled, and any connector resolving afterward is destroyed before use.
- Remote address identity is verified before the CONNECT response, held early
  bytes, or ordinary outbound material can cross. Both tunnel directions have
  paired `error`, `end`, and `close` termination with fixed failure evidence.
- The proxy enforces accepted/outbound connection counts, request and response
  byte bounds, combined tunnel-byte bounds, socket and tunnel idle bounds,
  connector timeout, per-tunnel total lifetime, overall proxy lease, and
  bounded server cleanup.
- `close()` is idempotent, destroys both inbound and outbound sockets, cancels
  pending leases, quarantines late connectors, and resolves within its cleanup
  bound even with a live CONNECT tunnel.

### browser enforcement

- HTTP routing and the installed Playwright `routeWebSocket` interception are
  both installed before `newPage`. Missing WebSocket routing fails closed
  before page creation. WS and WSS routes are closed without connecting to a
  server.
- Navigation fallback now consults both route state and retained proxy
  failure, including the race after the first `goto` rejection. A block cannot
  trigger the `domcontentloaded` retry.
- Final URL consistency requires an existing route/proxy observation before
  title or body reads. A second block check runs after those reads and before
  constructing a success result.
- Context, browser, and proxy cleanup are started concurrently and bounded
  independently, so a hung Playwright close cannot prevent proxy teardown.
  Browser failures remain the existing fixed value-free result and continue
  through the unchanged A2 local-result admission order.

## focused_adversarial_evidence

The focused file now contains `45` tests. In addition to the previous A1
matrix, it proves:

- actual installed Claude, Codex, and Ollama entrypoints reach one fake
  `shell:false` spawn each even when canonical package target names differ;
- a mismatched entrypoint/canonical-target claim, sandbox getter, and ambient
  environment getter block with zero unsafe getter calls;
- outside sandbox path-bearing environment is absent while an inside canonical
  path and the proved executable search directories remain compatible;
- IPv6 special/transition/documentation and both mapped-private forms block,
  representative global compressed/expanded forms allow, and duplicate
  resolver forms count once;
- raw `Trailer`, dynamic request hop headers, and dynamic response hop headers
  neither reach the origin/client nor crash the process;
- relative absolute-form, request body, missing-port CONNECT, and malformed
  CONNECT authorities produce zero connector calls;
- IPv6 origin `Host` formatting is bracketed;
- a live CONNECT proxy close settles within the bound and closes both ends;
- a post-connect socket error is contained with no raw error material;
- a late connector is destroyed after proxy close;
- excess response and tunnel bytes are not forwarded;
- connection, idle, total-lease, and repeated open/close cases leave no server
  handle growth;
- a retained proxy failure causes one navigation attempt, an unobserved final
  URL causes zero title/body reads, and a post-read failure prevents success;
- missing Playwright WebSocket routing stops before `newPage`, and fake routing
  order is HTTP route, WebSocket route, then page creation;
- real installed curl follows a loopback-only public redirect through the
  proxy and makes zero private connector calls; and
- real installed Chromium loads a loopback-only page through the proxy, while
  both page-created WS and WSS attempts make zero WebSocket-origin connects
  and fail the entire fetch.

All network cases used injected decisions, reserved hostnames, local processes,
or `127.0.0.1`. No test resolved or contacted a public internet host.

## validation

All authoritative commands ran after `nvm use 22`.

| Validation                                                | Result                                                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Focused Agent Runtime matrix from report 30               | PASS; `6` files / `159` tests                                                                                |
| Full Agent Runtime suite                                  | PASS; `98` files / `952` tests                                                                               |
| Agent Runtime `typecheck`                                 | PASS                                                                                                         |
| Agent Runtime `build`                                     | PASS                                                                                                         |
| Agent Runtime package lint with `--no-cache`              | PASS; zero errors                                                                                            |
| Adjacent Gateway unified-stream and terminal-client tests | PASS; `2` files / `4` tests                                                                                  |
| Adjacent Gateway `typecheck`                              | PASS                                                                                                         |
| `npm run fitness`                                         | PASS; governance, strict module docs, plugin contract, and Turbo command; Turbo had no package fitness tasks |
| Real installed CLI/curl/Chromium probes                   | PASS inside the focused file; no model execution or public internet                                          |
| Scoped fixture/value scan                                 | PASS; `78` candidate occurrences, all confined to the focused test                                           |
| Public/export/Gateway/root/dependency scope scan          | PASS; no A1 symbol added to those surfaces                                                                   |
| `git diff --check`                                        | PASS for the complete shared worktree                                                                        |

Exact package commands:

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
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
  adapters/inbound/cli/terminal-chat-client.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm run fitness
git diff --check
```

An additional non-authoritative whole-file `prettier --check` was read-only and
reported the six complete A1 files as not matching the repository formatter.
Those files already contain the prior A1 implementation in the shared
uncommitted diff, and rewriting them would have violated this task's explicit
no-incidental-churn and `apply_patch`-only constraints. No formatter write was
performed; package lint and diff whitespace validation are green.

## compatibility_and_A2_preservation

- The original CLI command shapes and prompt carriers remain unchanged. The
  installed entrypoint regression proves the canonical-target correction
  restores ordinary Claude/Codex compatibility while retaining Ollama.
- Only path-bearing ambient values changed: unproved outside paths are no
  longer forwarded, while canonical in-root paths and the proved executable
  directories remain available. Scalar authentication/configuration key
  selection is unchanged and wholesale environment inheritance remains absent.
- Curl headers, redirects, timeout, size, compression, compaction, and stable
  result semantics are unchanged behind the stricter proxy.
- Ordinary Chromium title/body/rendered-URL behavior remains green behind the
  proxy. WebSocket is explicitly denied rather than incidentally passed to
  CONNECT.
- Full `chat-runtime-context` and `agent-runtime-driver` focused regressions,
  the full Agent Runtime suite, and adjacent Gateway checks pass. The existing
  `local-tool-context.ts` success/failure convergence still performs exactly
  one A2 result admission before context and was not edited.
- No capability was enabled. Provider-native tools, MCP, shell evaluation,
  private network, grants, external actions, distributed A2A, and P1-P4 remain
  denied or unselected.

## stop_condition_audit

| Stop condition                                             | Result                                                                                   |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Public/export/Gateway/root/dependency change required      | No                                                                                       |
| Proxy or browser route can bypass admitted pinned connect  | No observed bypass; real curl and Chromium loopback probes pass                          |
| WS/WSS or service-worker traffic can bypass                | WS/WSS explicitly routed and denied before page creation; service workers remain blocked |
| Any malformed negative increments a forbidden host counter | No                                                                                       |
| Stable evidence requires raw material                      | No                                                                                       |
| Cleanup requires a public cancellation contract            | No; internal leases and bounded independent cleanup suffice                              |
| A2 ordering or secret-first precedence regresses           | No                                                                                       |
| Capability, A3/A4, Track B, or P1-P4 activation required   | No                                                                                       |

No stop condition required scope expansion or escalation.

## residual_risk

- Installed entrypoint provenance proves the located executable, canonical
  target, executable bit, entrypoint name, and resolver binding. It is not
  binary signing, notarization, or hash attestation.
- The IPv4/IPv6 policy intentionally overblocks unreviewed special-use space.
  A future range requires an owner-reviewed table and boundary regression
  before admission.
- HTTPS CONNECT pins the TCP peer and leaves TLS hostname/certificate
  verification to curl or Chromium. Agent Runtime does not inspect encrypted
  payloads; explicit browser WebSocket routing is therefore still required.
- JavaScript and Node cannot synchronously cancel every underlying resolver or
  third-party close implementation. The owner boundary prevents host use after
  cancellation, quarantines late connectors, and makes its own cleanup
  bounded, but an underlying platform defect can remain pending outside the
  admitted lease.
- Provider-internal shell, filesystem, network, provider-native tool, and MCP
  behavior is not made safe or enabled by A1. It remains the separate A3 veto.
  A4 execution-time grant compatibility also remains open.

## outcome

The bounded A1 correction closes every high and medium finding in reports 32
and 93 within the authorized internal Agent Runtime set. Required focused,
full-package, adjacent-consumer, architecture, non-leak, diff, and installed
loopback evidence is green, and final A2 PASS behavior remains preserved.

This packet is correction evidence for fresh independent A1 validation only.
It does not pass G2, activate `development_open`, or authorize A3/A4, Track B,
P1-P4, a provider, a tool, MCP, credentials, network capability, shell,
external action, grant, or distributed A2A.
