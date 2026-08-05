# A1 Host Admission Implementation Report

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_dd4272da3f3a` / `ctx_57e16b09f322`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T14:24:43+09:00`
- selected_slice:
  `g2-track-a-agent-runtime-host-input-admission-v1`
- owner: `apps/components/core-domain/agent-runtime`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- gate_state: `G2=defer`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`

The implementation followed the exact atomic ten-file owner set selected in
report 30. It did not edit a package index/export, public port, factory, A2
driver/classifier, Gateway source, root configuration, dependency/lockfile,
A3/A4, Track B, or P1-P4 artifact.

## files_changed

Production:

1. New internal
   `apps/components/core-domain/agent-runtime/domain/tooling/runtime-host-invocation-policy.ts`
2. New internal
   `apps/components/core-domain/agent-runtime/application/runtime-host-invocation-admission.ts`
3. New internal
   `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli-command-runner.ts`
5. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
6. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
7. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
8. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/local-tool-context.ts`
9. `apps/components/core-domain/agent-runtime/adapters/outbound/model-execution/browser-fetch.ts`

Test:

10. New focused
    `apps/components/core-domain/agent-runtime/test/runtime-host-invocation-admission.test.ts`

Run-local evidence:

11. `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/31-a1-host-admission-implementation-report.md`

The pre-existing A2 changes in `local-tool-context.ts` remain intact: local
success and failure results still converge on one
`runAfterToolResultHooks` pass immediately before context admission.

## implemented_semantics

### strict invocation profiles

- Every production `NodeCliCommandRunner` invocation now requires one named
  profile and the exact internal policy version.
- The four accepted profiles are `claude_model`, `codex_model`,
  `ollama_model`, and `curl_public_fetch`.
- Unknown, missing, stale, malformed, accessor-backed, symbol-bearing, or
  unsupported command material fails with one fixed
  `runtime host invocation blocked` error.
- Stable evidence contains only profile, material category, reason code, and
  count. It never contains executable, argv, prompt, path, URL, environment
  value, DNS address, socket error, or provider output.
- Both `run` and `stream` consume the same admitted immutable command before
  calling the injected or Node spawn edge.
- Spawn always receives `shell: false`. Shell executables, command strings,
  eval/config/output-path flags, unknown option groups, provider-enabling
  flags, and unclassified tokens are denied by exact grammar.

### argv, stdin, and prompt carriers

- Claude preserves `-p` prompt-on-stdin behavior. Strict streaming preserves
  the existing verbose stream-json flags and admits each `--add-dir` only
  after canonical sandbox admission.
- Codex text, structured, repair, and stream commands now use the installed
  CLI's documented `-` prompt carrier and write the unchanged prompt to
  stdin. Option-looking prompt text can no longer become CLI configuration.
- Ollama retains the existing positional prompt contract. A prompt beginning
  with `-` receives one leading newline before it is placed after the model,
  making it option-safe without enabling `--experimental`,
  `--experimental-websearch`, or approval-bypass flags.
- Model identifiers and prompts are bounded and NUL-free. Model identifiers
  cannot be option- or path-shaped.

### canonical path and executable admission

- A sandbox is mandatory.
- The application boundary canonicalizes every read root, cwd, executable,
  and declared Claude path operand before the decision reaches spawn.
- The existing sandbox executable allowlist, canonical roots, and blocked
  patterns are applied to the canonical material.
- A symlink inside an approved root that resolves outside the root is denied.
- Bare executable discovery is targeted to the expected profile name across
  bounded common locations and configured PATH entries; absolute configured
  executables must resolve, be executable, and retain the exact profile
  basename.
- Missing files, failed canonicalization, empty roots, outside-root paths,
  blocked patterns, and uninspectable material deny before spawn or stdin
  write.

### curated environment

- The runner no longer forwards `{...process.env}`.
- It reads only the finite owner-defined union of common and per-profile key
  names, then the application boundary narrows that snapshot again for the
  selected profile.
- Claude, Codex, Ollama, and curl each receive only their classified
  authentication/configuration keys plus the bounded common process keys.
- Only the existing Ollama-generated `TERM`, `NO_COLOR`, and
  `OLLAMA_NOHISTORY` overrides are accepted.
- Proxy/no-proxy, loader injection, Node option injection, unknown explicit
  overrides, non-string values, NUL, and oversized values fail closed or are
  omitted according to whether they were explicit or ambient.

### URL, DNS, and address admission

- HTTP(S) syntax is admitted before browser launch or proxy startup.
- Credentials, malformed ports, unsupported schemes, local/internal host
  forms, empty hostnames, and fragments as authority are denied.
- Literal addresses are classified without DNS. Hostnames use an all-answer,
  verbatim resolver.
- Resolver failure, empty or excessive answers, malformed answers, and any
  mixed public/non-global answer set fail as a whole.
- The address classifier denies IPv4/IPv6 unspecified, loopback, private,
  link-local, carrier-grade NAT, benchmark, multicast, documentation,
  reserved, unique-local, and IPv4-mapped blocked ranges.
- One deterministic admitted address is carried as the only outbound connect
  authority; raw addresses never enter error evidence.

### pinned no-bypass egress proxy

- Curl and browser fetch create an ephemeral runtime-owned proxy bound only to
  `127.0.0.1` after the initial target is admitted.
- The proxy seeds the exact initial address decision and admits every new
  HTTP absolute target or HTTPS CONNECT authority before opening its outbound
  socket.
- Outbound sockets connect directly to the selected address and are checked
  against the selected remote address before client bytes are forwarded.
- Proxy authentication, malformed forms, unsupported HTTP methods, excess
  body/connection material, address mismatch, and connection failure block
  with stable metadata.
- The authority object is tracked by identity while the proxy is active. The
  curl command must carry that exact active authority and exact server URL;
  a forged or stale loopback proxy string is denied.
- Connections, request bytes, headers, lifetime, and curl redirect count are
  bounded, and every socket/proxy is closed on success or failure.

### curl enforcement

- Existing timeout, response-size, compression, headers, user-agent,
  redirect, compaction, summary, and result-admission behavior is preserved.
- Curl is restricted to HTTP(S) for both the initial and redirect protocol.
- `--proxy` points to the active runtime lease, `--noproxy ""` denies bypass,
  ambient proxy variables are not forwarded, and redirects are capped at
  five.
- A proxy-side redirect denial wins over curl's exit status and becomes a
  stable failed local result before A2 admission.

### browser enforcement

- Initial URL admission completes before loading or launching Chromium.
- The context uses the active proxy with empty bypass and
  `serviceWorkers: "block"`.
- `context.route("**/*", ...)` is installed before `newPage` and the first
  navigation.
- HTTP(S) main, redirect, and subresource URLs are admitted; inline
  `about:`, `data:`, and `blob:` material may continue; file, FTP,
  WebSocket, malformed, and unknown schemes abort.
- Any route/proxy block fails the whole fetch. A blocked first navigation
  cannot reach the `domcontentloaded` fallback.
- Final URL admission occurs before title/body reads as a consistency check;
  the pinned proxy remains the credited pre-connect enforcement.
- Browser failures expose only `runtime_browser_fetch_failed`, then continue
  through the existing A2 result boundary.

## zero_host_call_and_no_bypass_proof

The focused test uses injected fakes, temporary directories, and loopback-only
servers. It proves:

- shell executable, missing profile, stale policy version, missing sandbox,
  unknown flag, provider-enabling flag, unknown environment override, and
  option-like unclassified prompt all leave both run and stream spawn
  counters at zero;
- command and argv accessors are not invoked and leave spawn at zero;
- canonical symlink escape leaves spawn at zero;
- private literals do not call DNS or proxy connect;
- mixed public/private DNS produces zero outbound connect;
- a public source redirect may connect once, while the private-target
  connector remains zero;
- initial browser denial produces zero Playwright load/launch;
- private browser subresource denial produces zero private route continuation,
  zero fallback navigation, and zero title/body read;
- a positive admitted Codex command produces exactly one fake spawn with
  `shell:false`, canonical cwd, documented stdin carrier, and curated env.

Two additional installed-mechanism probes ran without public internet:

1. Real installed Chromium fetched a reserved-hostname main page through a
   loopback-only injected proxy, then failed a page containing a private
   subresource. Results were `success` and `failed`, public proxy connects were
   `2`, and private connects were `0`.
2. Real installed curl followed a loopback-only public source redirect toward
   a denied private hostname. Public proxy connects were `1`, private connects
   were `0`, and the proxy retained
   `non_global_address_denied`; local context would convert that retained
   failure to the stable failed result even though curl itself returned zero.

These probes used reserved synthetic hostnames, injected address decisions,
and loopback connectors only.

## compatibility

Preserved:

- strict/default Claude print and stream decoding;
- Codex text/structured/repair/stream decoding, with only the documented
  prompt carrier moved from argv to stdin;
- Ollama model, think level, no-word-wrap, history/color behavior, output
  decoding, Korean/English/multiline prompt content, and ordinary positional
  prompt behavior;
- strict denial of provider-native Ollama tool/web flags;
- canonical workspace and approved Claude read roots;
- curl headers, timeout, size cap, compression, redirect semantics, content
  compaction, and local result summaries;
- browser title/rendered-URL/body output for an ordinary public page;
- A2 secret-first result/error admission ordering and driver protections;
- adjacent Gateway stream and terminal consumption without recomputation;
- package exports, public ports, driver selection, root configuration, and
  dependencies.

Installed CLI help confirmed:

- Codex `exec` explicitly accepts `-` and reads instructions from stdin.
- Ollama documents `MODEL [PROMPT]`; the focused regression proves that a
  leading-hyphen prompt is carried as one newline-prefixed positional token,
  never as a flag.

Intentionally changed:

- missing sandbox and unprofiled direct Node runner calls no longer inherit a
  permissive default;
- unknown CLI flags and unclassified environment no longer reach spawn;
- Ollama provider-native experimental/web-search flags are no longer emitted
  by this strict path;
- browser failure detail is stable and value-free rather than forwarding a
  Playwright message;
- private/mixed DNS, redirects, subresources, and unsupported browser schemes
  fail the complete fetch.

## validation

All authoritative commands ran after loading Node `v22.23.1` / npm `10.9.8`.
An initial exploratory pass inherited Node `v24.16.0` / npm `11.13.0`; those
results were discarded as non-authoritative, and the complete matrix below was
rerun under the required toolchain.

1. Focused Agent Runtime matrix:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test -- \
     test/runtime-host-invocation-admission.test.ts \
     test/runtime-filesystem-sandbox.test.ts \
     test/cli-workflow-ai-client-dip.test.ts \
     test/codex-cli-model-adapter.test.ts \
     test/chat-runtime-context.test.ts \
     test/agent-runtime-driver.test.ts
   ```

   Result: PASS, `6` files / `134` tests.

2. Full Agent Runtime suite:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run test
   ```

   Result: PASS, `98` files / `927` tests.

3. Agent Runtime static/package checks:

   ```text
   npm --prefix apps/components/core-domain/agent-runtime run typecheck
   npm --prefix apps/components/core-domain/agent-runtime run build
   npm --prefix apps/components/core-domain/agent-runtime run lint -- --no-cache
   ```

   Result: PASS for all three commands; package lint reported zero errors.

4. Adjacent Gateway checks:

   ```text
   npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
     application/use-cases/chat-prompt/runtime-text/unified-runtime-text-stream.test.ts \
     adapters/inbound/cli/terminal-chat-client.test.ts
   npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
   ```

   Result: PASS, focused tests `2` files / `4` tests; typecheck passed.

5. Repository fitness:

   ```text
   npm run fitness
   ```

   Result: PASS for governance fitness, strict module documentation, plugin
   runtime contract, and Turbo fitness command. Turbo reported no package
   fitness tasks.

6. Installed local mechanism probes:

   ```text
   codex exec --help
   ollama run --help
   node --input-type=module <loopback-only Chromium proxy probe>
   node --input-type=module <loopback-only curl redirect proxy probe>
   ```

   Result: PASS. Codex stdin and Ollama positional contracts were present;
   Chromium and curl used the proxy; private connector counts remained zero.

7. Scoped non-leak/admission scans:

   ```text
   rg -n <synthetic-candidate-pattern> <nine-production-files>
   rg -n <shell/env/provider/proxy/admission-patterns> <authorized-files>
   ```

   Result: PASS. Synthetic candidate values are confined to the focused test.
   Production contains the finite environment snapshot, `shell:false`,
   strict proxy options, blocked service workers, pre-navigation routing, and
   the single preserved A2 result-admission convergence.

8. Diff integrity:

   ```text
   git diff --check
   ```

   Result: PASS. Existing-file changes are narrow semantic hunks; no formatter
   write or whole-file rewrite was performed.

## stop_condition_audit

| Stop condition                                                       | Result                                                                                                                                                                                   |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Curl or Chromium can bypass the pinned proxy                         | Not observed. Real loopback-only curl and Chromium probes crossed the proxy; private connect count stayed zero.                                                                          |
| Service worker, redirect, WebSocket, or subresource can bypass       | Service workers are blocked, route precedes navigation, unsupported schemes abort, and private redirect/subresource tests fail the complete fetch before forbidden continuation/connect. |
| Prompt carrier is ambiguous                                          | Closed for Codex by documented stdin `-`; closed for Ollama by the bounded newline-prefixed positional carrier regression.                                                               |
| Authentication requires wholesale ambient env                        | Not observed. A finite common/profile key union is read and narrowed; wholesale `process.env` forwarding is absent.                                                                      |
| Canonical path/executable admission occurs after spawn               | Not observed. Both runner edges await the same admission before spawn and stdin write.                                                                                                   |
| Missing or uninspectable material falls through                      | Not observed. Accessor, stale-version, missing sandbox/profile, proxy, DNS, and reflection cases fail closed.                                                                            |
| Evidence needs raw material                                          | Not observed. Admission errors contain only stable metadata.                                                                                                                             |
| Public/Gateway/root/dependency/provider registration change required | No.                                                                                                                                                                                      |
| A2 ordering or secret-first precedence regresses                     | No; focused A2 and full package/adjacent tests pass.                                                                                                                                     |
| A capability, A3/A4, Track B, or P1-P4 is activated                  | No.                                                                                                                                                                                      |
| Any negative fake host counter increments                            | No.                                                                                                                                                                                      |

## residual_risks

- A1 admits the process launch material and network hosts owned by current
  curl/browser fetch. It cannot prove or constrain shell, filesystem,
  provider-native tool, or network activity initiated inside a launched model
  CLI. Those capabilities remain denied and belong to A3.
- HTTPS CONNECT pins and validates the destination address but does not
  terminate or inspect encrypted browser/curl payloads. Browser route policy
  supplies scheme/request observation, while provider-owned encrypted
  behavior remains an A3 concern.
- The executable contract proves canonical executable identity, expected
  basename, executable bit, and targeted resolution. It is not code-signing
  or binary-hash attestation.
- The finite environment allowlist preserves current common
  authentication/configuration names. A future provider key must receive an
  explicit owner update and value-free regression; it must not restore
  wholesale environment inheritance.
- DNS admission pins one selected member only after rejecting the whole mixed
  answer set. It does not provide certificate pinning; curl/Chromium retain
  their normal TLS hostname verification through the CONNECT tunnel.
- Application-level global-address classification is intentionally strict and
  may reject future special-use ranges until reviewed.
- A4 execution-time grant approval compatibility remains blocked on its
  separate public-contract decision.

## outcome

The selected strict-only A1 owner slice is implemented and validated. It
closes the named Node CLI input/canonical-path and current curl/browser
private-network host edges without opening a capability or weakening A2.

This is evidence for a later A1 independent validation and eventual G2
re-review only. G2 remains deferred; A3 provider-native host enforcement and
A4 final-edge grant compatibility remain open.
