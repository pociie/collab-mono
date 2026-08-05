# A1 Strict Host Admission Independent Validation

## execution_provenance

- execution_mode: `orca_orchestration`
- validation_role: independent review-only validator
- executor: `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_c8860d2b050b` / `ctx_12413f1b1f0b`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T17:21:40+09:00`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- selected_slice:
  `g2-track-a-agent-runtime-host-input-admission-v1`
- owner: `apps/components/core-domain/agent-runtime`
- enforcement_mode: `strict_only`
- policy_version: `g2-a1-v1`
- gate_state: `G2=defer`
- authorization: review only; no product, test, plan, prior report, public
  contract, package entry, Gateway, root configuration, dependency, lockfile,
  A2/A3/A4, Track B, or P1-P4 edit
- file_written:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/93-a1-host-admission-validation-report.md`

The shared worktree contains pre-existing A2, Gateway, Harness, plan, and
generated-evidence changes. This validation isolated the exact A1 ten-file set
recorded by reports 30 and 31 and did not edit those files.

One exploratory `npx tsx` helper command was aborted when `npx` attempted to
install an unavailable helper package. It produced no product probe evidence
and changed no repository file. All authoritative product/network probes
below ran with installed Node 22 modules and deterministic fakes or
loopback-only servers; none contacted a public model, DNS server, or internet
host.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
  (Execution Scope Lock, hard-safety floor, Phase 2B, G2, validation, and stop
  conditions)
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- A2 final PASS:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/92-a2-final-revalidation-report.md`
- A1 readiness contract:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/30-a1-host-admission-readiness-report.md`
- A1 implementation claim:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/31-a1-host-admission-implementation-report.md`
- Complete authorized A1 source/test diff, current installed executable
  resolution, built output used only for read-only direct probes, package
  exports, and adjacent Gateway consumers

## validation_outcome

**FAIL.**

The implementation adds meaningful strict prevention and all declared package
checks pass, but independent adversarial probes reproduce multiple requirements
that the focused test does not cover:

1. the installed Claude and Codex commands are rejected because canonical
   symlink resolution changes their basename;
2. outside-sandbox path-valued environment material is forwarded without
   canonical admission;
3. multiple IANA special-purpose IPv6 ranges are classified as global;
4. an unobserved final browser URL is admitted after navigation and its body
   is read;
5. a proxy-side network block still permits the fallback `goto`;
6. a CONNECT authority without an explicit port reaches the outbound
   connector; and
7. cleanup is unbounded when Playwright context close does not settle, leaving
   the proxy close uncalled.

These are contract and hard-safety acceptance failures, not merely missing
test assertions. A1 therefore does not pass independent validation, A3 must
not begin on an assumption that A1 is closed, and G2 remains deferred.

## authorized_diff_audit

The exact A1 product/test set is:

1. new
   `domain/tooling/runtime-host-invocation-policy.ts`
2. new
   `application/runtime-host-invocation-admission.ts`
3. new
   `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. `adapters/outbound/model-execution/cli-command-runner.ts`
5. `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
6. `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
7. `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
8. `adapters/outbound/model-execution/local-tool-context.ts`
9. `adapters/outbound/model-execution/browser-fetch.ts`
10. new `test/runtime-host-invocation-admission.test.ts`

No A1 symbol is exported from the package root, `./inbound`, `./read-model`,
`./runtime-orchestration`, or `./composition`. The exact set contains no
package manifest, lockfile, Gateway, root configuration, provider/MCP
registration, grant, A2 driver/classifier, A3, A4, or P1-P4 file.

`local-tool-context.ts:178-230` still accumulates local results in plan order
and maps every success/failure result through exactly one
`runAfterToolResultHooks` call before `withAgentToolResultContext`. The full A2
focused/full suites and adjacent Gateway tests remain green. A1 changes when
the hook runs relative to later local fetches, but it does not admit any result
to context before the hook or invoke a result hook twice.

No capability was activated. Provider-enabling Ollama flags are removed from
the strict command, provider-enabling Claude shapes are rejected by the host
grammar, MCP/grants/external actions remain untouched, and
`development_open` has no A1 exception.

## commands_and_results

All authoritative commands below ran after `nvm use 22`.

| Command or probe                                             | Result                                                                                                                          |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Focused Agent Runtime matrix from report 30                  | PASS; 6 files / 134 tests                                                                                                       |
| Full Agent Runtime suite                                     | PASS; 98 files / 927 tests                                                                                                      |
| Agent Runtime `typecheck`                                    | PASS                                                                                                                            |
| Agent Runtime `build`                                        | PASS                                                                                                                            |
| Agent Runtime package lint with `--no-cache`                 | PASS; zero errors                                                                                                               |
| Adjacent Gateway unified-stream and terminal-client tests    | PASS; 2 files / 4 tests                                                                                                         |
| Adjacent Gateway `typecheck`                                 | PASS                                                                                                                            |
| `npm run fitness`                                            | PASS; governance, strict module documentation, plugin contract, and Turbo command completed; Turbo had no package fitness tasks |
| Installed executable/canonical-profile probe with fake spawn | FAIL compatibility: Claude `unexpected_executable`; Codex `unexpected_executable`; Ollama reached the one fake spawn            |
| IP literal/special-range probe                               | FAIL: six special-purpose IPv6 examples returned `true`; mapped loopback forms returned `false`                                 |
| Environment-path/sandbox-accessor probe                      | FAIL: outside-root `HOME`, `PATH`, and `TMPDIR` were admitted; sandbox getter ran once before stable rejection                  |
| Browser final-consistency/fallback probe                     | FAIL: unobserved final URL returned success and body read count 1; proxy-side failure caused 2 `goto` calls                     |
| Proxy grammar probe                                          | Partial: relative-form HTTP produced zero connector calls; missing-port CONNECT produced 1 connector call                       |
| Remote-address mismatch probe                                | PASS: 1 connector call to the admitted target, 0 bytes written, 502 returned, mismatched socket destroyed                       |
| Cleanup/cancellation probe                                   | FAIL: a non-settling context close left the operation pending and proxy close count 0 after the bounded observation window      |
| Real installed Chromium loopback-only proxy probe            | PASS: ordinary page succeeded; private subresource failed the fetch; public connects 2, private connects 0                      |
| Real installed curl loopback-only redirect probe             | PASS: public connect 1, private connects 0, retained failure `non_global_address_denied`                                        |
| Scoped synthetic-marker/non-leak scan                        | PASS: all seven marker occurrences are confined to the focused test                                                             |
| Public-export/scope scan                                     | PASS for the A1 set; no A1 public/composition/Gateway reference                                                                 |
| `git diff --check`                                           | PASS                                                                                                                            |

The focused command was:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-host-invocation-admission.test.ts \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts \
  test/agent-runtime-driver.test.ts
```

The complete report-30 matrix was also run:

```text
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

## findings_by_severity

### critical

None.

### high — acceptance blockers

#### H1. Canonical executable identity rejects two installed supported commands

`resolveNodeExecutable` returns `realpath(candidate)`
(`cli-command-runner.ts:133-145`), then the policy compares the canonical
basename with `claude`, `codex`, `ollama`, or `curl`
(`runtime-host-invocation-admission.ts:264-265,431-447`).

On this required validation environment:

- `claude` resolves from
  `/Users/judangs/.nvm/versions/node/v24.16.0/bin/claude` to
  `.../@anthropic-ai/claude-code/bin/claude.exe`;
- `codex` resolves from `/opt/homebrew/bin/codex` to
  `/opt/homebrew/Caskroom/codex/0.145.0/codex-aarch64-apple-darwin`;
- `ollama` resolves to
  `/Applications/Ollama.app/Contents/Resources/ollama`; and
- curl resolves to `/usr/bin/curl`.

The Node 22 fake-spawn probe returned `unexpected_executable` before spawn for
Claude and Codex, while Ollama reached the fake spawn. The focused tests hide
the defect by making `resolveExecutable` return `/usr/bin/<profile>`.

This violates report 30's known-command compatibility requirement and makes
ordinary installed Claude/Codex runtime execution unavailable. A correction
needs to bind the requested/located entry identity to its canonical target
without treating the target's packaging-specific basename as the profile
name. It must retain symlink-escape and same-basename protection.

#### H2. Path-valued environment material bypasses canonical sandbox admission

The owner allowlist includes `HOME`, `PATH`, `TMPDIR`, `OLLAMA_MODELS`,
`CURL_CA_BUNDLE`, `SSL_CERT_DIR`, and `SSL_CERT_FILE`
(`runtime-host-invocation-admission.ts:80-114`). `curatedEnvironment` validates
only type, NUL, and length, then forwards the values unchanged
(`:299-340,450-458`).

An injected environment whose workspace root was `/workspace` admitted
outside-root values for `HOME`, `PATH`, and `TMPDIR`. The same logic applies
to the other path-bearing keys. This contradicts report 30's mandatory
canonical sandbox/cwd/path admission and its explicit rejection of
unclassified certificate, config, temp, and executable paths.

These variables can direct a launched process to configuration, credential,
certificate, model, temp, or executable-discovery paths outside the approved
root. Merely curating key names is not sufficient path admission. The
correction must classify each environment key by role, canonicalize
path/path-list values before spawn, apply the sandbox decision, and define an
explicit compatibility exception only where the hard-safety owner accepts it.

#### H3. Special-purpose IPv6 ranges are admitted as globally routable

The IPv6 classifier rejects a short set and then accepts every syntactically
matching address beginning with `2` or `3`
(`runtime-host-invocation-policy.ts:464-485`). The independent Node 22 probe
returned `true` for:

- `2001::1` (IETF protocol-assignment/Teredo space),
- `2001:2::1` (benchmarking),
- `2001:10::1` (ORCHID),
- `2001:20::1` (ORCHIDv2),
- `2002:7f00:1::1` (6to4 embedding loopback), and
- `3fff::1` (documentation range).

IPv4-mapped dotted and hexadecimal loopback forms did return `false`, and the
reviewed IPv4 private/link-local/CGN/benchmark/documentation/multicast/reserved
cases returned `false`.

The permissive IPv6 suffix rule does not satisfy the required global-address
classifier or fail-closed unknown classification. The 6to4 case is especially
material because a special transition address can embed a blocked IPv4
destination. A correction must use an explicit reviewed special-purpose range
table and reject unknown/unclassified forms; focused tests must cover each
range boundary, compressed/expanded forms, zone ids, and IPv4-embedded
variants.

#### H4. Browser final consistency is re-admission, not observation proof

After navigation, `fetchUrlWithBrowser` calls
`activeProxy.admitUrl(renderedUrl)` and then reads title/body
(`browser-fetch.ts:152-160`). The proxy `admitUrl` adds a newly admitted target
to its map (`runtime-network-egress-proxy.ts:226-230`). It does not prove that
the rendered URL was previously observed by the route or proxy.

The fake page probe routed only the initial URL, returned a different
unobserved final URL, and produced:

```text
status=success
bodyReads=1
admissionCalls=2
```

Report 30 requires a final URL absent from admitted route/proxy observations
to leave body/title/result-admission counters at zero. The correction needs an
immutable observation ledger separate from the admission operation; final
consistency may query that ledger but must not create the missing observation.

#### H5. Proxy-side failure does not suppress browser fallback

`gotoRenderedPage` decides fallback only from the route-local `blocked`
boolean (`browser-fetch.ts:74-85,149-150`). A proxy connection/address failure
is checked only after `gotoRenderedPage` returns.

With `proxy.failure()` already reporting
`network_connection_denied`, a first failed navigation still invoked the
`domcontentloaded` fallback. The independent counter was `gotoCalls=2`.

This violates the no-fallback-after-block contract. The block predicate must
include retained proxy failure before a second navigation, and the same rule
must apply to an asynchronous proxy failure that races the first `goto`
rejection.

#### H6. Missing-port CONNECT authority reaches the outbound connector

`connectAuthorityUrl` accepts a host without an explicit port and lets URL
parsing default it to 443
(`runtime-network-egress-proxy.ts:118-125`). `handleConnect` then admits and
connects it (`:361-384`).

A raw loopback proxy request using
`CONNECT public.example.invalid HTTP/1.1` caused one connector call. A
relative-form ordinary HTTP request correctly caused zero connector calls.

Report 30 requires strict host/port CONNECT parsing and zero host calls for
malformed forms. The correction must require exactly one valid authority port,
handle bracketed IPv6 explicitly, and reject whitespace, userinfo, path,
query, fragment, missing/empty port, and ambiguous colon forms before
admission or connector use.

#### H7. Browser cleanup is not bounded and can strand the proxy

Cleanup awaits context, browser, and proxy sequentially without a timeout or
independent settlement (`browser-fetch.ts:186-190`). With a context `close`
that never settles, the bounded probe timed out and `proxy.close` remained
uncalled.

This violates bounded cleanup on failure/cancellation and can leave the
loopback listener or outbound sockets alive. Cleanup must attempt all three
resources independently (for example, bounded all-settled closures) and proxy
closure must not be blocked by a hung Playwright close.

### medium

#### M1. Nested sandbox accessors execute before fail-closed normalization

Top-level command and argv accessors are inspected by descriptor and are not
invoked, as the focused tests prove. The sandbox is only checked as an object,
then accessed directly for `readRoots`, `execution`, `mounts`, blocked
patterns, and executable settings
(`runtime-host-invocation-admission.ts:218-227,268-289,377-421`).

A hostile `readRoots` getter ran once and then produced a stable
`path_not_admitted` error. No spawn occurred and the thrown value did not leak,
but the implementation report's broad accessor-backed-material claim is too
strong. The correction should snapshot the complete sandbox material through
own data descriptors or explicitly narrow the trusted boundary and test that
decision.

#### M2. DNS answers are normalized and sorted but not deduplicated

`admitNetworkTarget` validates the complete answer list and sorts it
(`runtime-host-invocation-admission.ts:488-510`) but does not deduplicate
equivalent answers, despite the readiness contract. This is fail-closed rather
than an egress bypass, but duplicates can inflate the count, alter the
16-answer bound, and make deterministic evidence depend on resolver
duplication.

### low

- The strict IPv4 implementation overblocks some globally reachable
  addresses. This is safe by default but should be captured as a compatibility
  decision rather than an accidental range approximation.
- Direct CLI child failures retain the existing sanitized stderr detail in
  `CliCommandError`. A1 admission/proxy failures are value-free, and A2 still
  admits delegate errors before egress, so no new leak was reproduced; the
  distinction should stay explicit.

## requirements_matrix

| Requirement                                                       | Result                          | Evidence                                                                                                                                         |
| ----------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Exact named profiles and policy version                           | PASS                            | Unknown/missing/stale profile and unknown grammar block in both runner paths                                                                     |
| Known installed command compatibility                             | **FAIL**                        | Claude/Codex canonical target basenames reject                                                                                                   |
| Mandatory sandbox/cwd/declared argv path admission                | PASS for direct material        | Missing sandbox, outside cwd, real symlink escape, and Claude add-dir path reject before spawn                                                   |
| Every path-valued environment admitted                            | **FAIL**                        | Outside-root HOME/PATH/TMPDIR accepted; certificate/model path keys use same mechanism                                                           |
| No shell/eval/command-string/option injection                     | PASS for reviewed grammar       | `shell:false`; shell executable, unknown flag, provider-enable flag, curl config/file indirection shape, and option-like prompt negatives reject |
| Curated environment; no wholesale `process.env`                   | PARTIAL                         | Finite keys only, but path-bearing values are not role/canonicalized                                                                             |
| Stable value-free admission/proxy/browser failure                 | PASS                            | Fixed message/reason/category/count; hostile values absent from error/probe output                                                               |
| Zero spawn on command negatives                                   | PASS                            | Both run and stream counters remain zero in focused matrix                                                                                       |
| IPv4/IPv6/mapped/special ranges                                   | **FAIL**                        | Mapped loopback denied; six special IPv6 examples allowed                                                                                        |
| Resolver failure/empty/mixed answers fail closed                  | PASS                            | Source and focused mixed-answer counter evidence                                                                                                 |
| Pinned address and remote identity                                | PASS                            | Mismatch wrote zero bytes, destroyed socket, returned 502                                                                                        |
| Curl bounded/no-bypass redirects                                  | PASS for reviewed loopback case | Real curl: public connect 1, private connect 0, retained stable failure                                                                          |
| Browser proxy, route-before-page, service-worker ordering         | PASS                            | Source ordering and real/fake Chromium tests                                                                                                     |
| Blocked redirect/subresource/unsupported scheme fails whole fetch | PASS for route-side cases       | Private subresource returns failed and private connect remains zero                                                                              |
| No fallback after any block                                       | **FAIL**                        | Proxy-side failure causes second `goto`                                                                                                          |
| Final URL consistency observation                                 | **FAIL**                        | Unobserved final URL is newly admitted and body read                                                                                             |
| Strict malformed absolute/CONNECT grammar                         | **FAIL**                        | Missing-port CONNECT reaches connector                                                                                                           |
| Bounded cleanup/cancellation                                      | **FAIL**                        | Hung context close prevents proxy close                                                                                                          |
| A2 result ordering and secret-first boundary                      | PASS                            | One hook pass per result before context; focused/full A2 regressions green                                                                       |
| No public internet in authoritative network tests                 | PASS                            | Fakes/reserved names/loopback connectors only                                                                                                    |
| No public/export/Gateway/root/dependency/capability change        | PASS for A1 diff                | Exact ten-file owner set and scans                                                                                                               |

## compatibility_evidence

### preserved

- Claude prompt-on-stdin and strict stream command construction remain
  snapshot-compatible before the canonical executable defect is reached.
- Codex uses the installed CLI's documented `-` stdin prompt carrier; ordinary
  prompt bytes are no longer argv options.
- Ollama ordinary, Korean, multiline, and leading-hyphen prompt carrier tests
  pass; the installed executable reaches exactly one fake spawn with
  `shell:false`.
- Exact fixed command grammar rejects provider-enabling Claude/Ollama flags,
  unknown output/config options, and explicit unknown environment overrides.
- Canonical cwd/read roots and a real symlink escape behave fail closed.
- Real installed curl preserved redirect handling through the pinned proxy and
  produced no private connector call.
- Real installed Chromium preserved ordinary title/body output and failed the
  whole fetch on a private subresource with zero private connector calls.
- Mixed DNS, private literal, local hostname, URL credential, mapped loopback,
  proxy remote-address mismatch, and relative proxy-request negatives retain
  zero forbidden side effects.
- Full Agent Runtime, adjacent Gateway, fitness, and A2 result-admission
  regressions are green.

### not preserved or not proved

- Installed Claude and Codex execution is not compatible.
- Provider authentication/config behavior involving allowed path-bearing
  environment variables is not sandbox-proved.
- Cross-platform CLI resolution is not covered by the fake resolver fixture.
- All special-purpose IPv6 ranges and transition mechanisms are not covered.
- Final URL observation identity, proxy-failure fallback suppression, strict
  CONNECT grammar, and bounded cancellation cleanup are not covered by the
  focused test.

## zero_side_effect_proof

### proved

- Shell executable, missing profile, stale policy, missing sandbox, unknown
  option, provider enable flag, unknown explicit env, and option-like
  unclassified Ollama prompt cause zero run/stream spawn calls.
- Top-level command and argv getters cause zero getter calls and zero spawn.
- Canonical symlink escape causes zero spawn and stdin writes.
- Private initial target causes zero Playwright load/launch.
- Mixed public/private DNS causes zero outbound connect.
- Public-to-private redirect allows the public connector only and causes zero
  private connector calls.
- Route-blocked private browser subresource causes zero private continuation,
  zero fallback, and zero body read in the focused case.
- Pinned remote-address mismatch forwards zero client bytes and destroys the
  outbound socket.
- Real loopback curl/Chromium probes made no public internet connection.

### disproved

- Missing-port CONNECT causes one outbound connector call instead of zero.
- A retained proxy network failure causes a second browser navigation instead
  of zero fallback calls.
- An unobserved final URL causes one body read instead of zero.
- A hostile nested sandbox getter executes once.
- A non-settling context close prevents proxy close during the bounded
  observation window.

## non_leak_proof

- `RuntimeHostInvocationAdmissionError` has the fixed message
  `runtime host invocation blocked` and only profile, category, reason code,
  and count (`runtime-host-invocation-admission.ts:64-77`).
- Unknown proxy/connector failures are normalized to stable reason codes before
  recording. Raw URL, selected address, socket error, and connector exception
  did not appear in the direct outputs.
- Browser failure returns only `runtime_browser_fetch_failed`
  (`browser-fetch.ts:177-185`).
- Hostile command/argv/sandbox getter exceptions were not reproduced in error
  messages; the nested sandbox getter side effect is a separate M1 issue.
- The scoped marker scan found all occurrences only in
  `test/runtime-host-invocation-admission.test.ts`, never in the nine
  production files.
- No prompt, argv, URL query, path, environment value, raw DNS address, raw
  proxy error, or synthetic marker was written to this report.

This proves value-free failure evidence for the reviewed admission/proxy
paths. It does not claim raw command material is absent from the admitted
command object or that existing CLI stderr contains no user/provider text; A2
remains responsible for downstream driver error/result admission.

## correction_scope_and_stop_conditions

A correction can remain inside the existing Agent Runtime owner and authorized
A1 concepts. It should:

1. preserve entrypoint provenance while canonicalizing the target, rather than
   comparing the target's packaging basename to the entrypoint name;
2. classify and canonicalize every path/path-list environment role, with
   explicit owner-approved compatibility rules;
3. replace the IPv6 prefix heuristic with a reviewed fail-closed
   special-purpose range table and boundary tests;
4. maintain a distinct route/proxy observation ledger for final consistency;
5. include `proxy.failure()` in the no-fallback decision;
6. require strict explicit CONNECT port syntax;
7. make context/browser/proxy cleanup bounded and independent; and
8. add the complete adversarial cases above to the focused test.

Stop and return for a new scope decision if a correction requires:

- a public type/export or Gateway computation;
- root configuration or a dependency/lockfile change;
- weakening canonical root, mixed-answer, pinned-address, no-bypass, stable
  evidence, or A2 admission behavior;
- treating a special/unknown address as global for compatibility;
- wholesale environment inheritance;
- a provider-native tool, MCP, shell/eval, grant, credential-source
  expansion, external action, distributed A2A, or P1-P4 activation; or
- crediting route/final observation as a substitute for pre-connect proxy
  enforcement.

## residual_risk_and_gate_state

The working protections are substantial: exact argv grammar, canonical direct
path checks, shared pre-spawn admission, curated key selection, mixed-answer
denial, pinned proxy connections, remote-address verification, route-before-
navigation ordering, blocked service workers, whole-fetch failure for tested
subresources, and preserved A2 egress admission.

They are insufficient for A1 acceptance while the high findings remain. The
A1 slice is **FAIL**, A3 must remain pending an A1 correction and independent
revalidation, and **G2 remains deferred** regardless of the green package
matrix.
