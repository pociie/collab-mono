# A1 Host Admission Readiness Report

## execution_provenance

- execution_mode: `orca_orchestration`
- executor: `term_902be2fb-f491-418b-99af-962d7375325f`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task_or_agent_ref:
  `task_f140c463822d` / `ctx_009164b7d7f2`
- baseline_commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- completed_at: `2026-07-27T13:50:26+09:00`
- owner: `apps/components/core-domain/agent-runtime`
- track: `Track A`
- gate_state: `G2=defer`
- enforcement_mode: `strict_only`
- activation_scope: none
- product_feature_state: `P1-P4=not_selected`
- files_written:
  - `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/30-a1-host-admission-readiness-report.md`

This was a review-only lane. No product source, test, plan, public type, package
entry, Gateway, root configuration, dependency, prior report, A2/A3/A4, or
P1-P4 artifact was edited.

## evidence_reviewed

- `AGENTS.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/00-shared-evidence.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/10-agent-runtime-hard-safety-finding.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-safety/80-g2-safety-fan-in-report.md`
- Complete current A2 reports:
  `20`, `21`, `22`, `90`, `91`, and `92`
- Complete current A2 source/test diff
- Current Agent Runtime host, command-generator, sandbox, local-fetch, and
  focused-test sources named below
- Installed CLI help for Claude, Codex, and Ollama plus curl version evidence

A2 final revalidation report `92` is `PASS`. A1 may therefore build on the
post-A2 local-result ordering, but it must not reopen or bypass A2 admission.

## current_command_shape_matrix

<!-- prettier-ignore -->
| Producer and source | Current executable and argv | Current stdin/env/cwd | Classified today | A1 compatibility requirement |
| --- | --- | --- | --- | --- |
| Claude text/structured/repair (`cli/claude-cli-model-adapter.ts:35-50,85-95`) | configured `COLLAB_CLAUDE_CLI` or `claude`; `["-p"]` | prompt on stdin; inherited process env; workspace root cwd; sandbox attached | executable basename and lexical cwd only | Preserve `-p`, prompt bytes, cwd, and output behavior after explicit `claude_model` profiling, canonical cwd admission, curated env, and prompt-stdin classification. |
| Claude stream (`cli/claude-cli-model-adapter.ts:52-80`) | `-p --verbose --output-format stream-json --include-partial-messages`; optional `--tools default --permission-mode auto [--disallowedTools Bash]`; repeated `--add-dir <root>` | prompt on stdin; inherited process env; workspace root cwd | executable/cwd only; root args and optional provider flags are not host-admitted | Preserve the strict/default no-provider-tools shape. Canonicalize every `--add-dir` operand. Provider-enabling groups remain A3-denied and cannot gain acceptance through A1. |
| Codex text/stream (`cli/codex-cli-model-adapter.ts:43-55,123-125,143-149`) | configured `COLLAB_CODEX_CLI` or `codex`; `exec --json --model <model> <prompt>` | no stdin; inherited process env; workspace root cwd | executable/cwd only; model and prompt are unclassified argv | Preserve the model/prompt semantics, moving prompt to the installed CLI's documented `-` stdin form so a leading option-like prompt cannot become CLI configuration. |
| Codex structured/repair (`cli/codex-cli-model-adapter.ts:58-65,127-133`) | `exec --model <model> <prompt>` | no stdin; inherited process env; workspace root cwd | same gap | Preserve structured generation/repair with the same stdin hardening and exact fixed option grammar. |
| Ollama text/stream (`cli/ollama-cli-model-adapter.ts:26-54,73-75,94-120`) | configured `COLLAB_OLLAMA_CLI` or `ollama`; `run --nowordwrap --think=<level> [--experimental] [--experimental-websearch] <model> <prompt>` | `TERM`, `NO_COLOR`, `OLLAMA_NOHISTORY` overlay on full process env; workspace root cwd | executable/cwd only; all argv/env roles unclassified | Preserve default run/model/prompt behavior. Ensure the prompt cannot be parsed as a flag, and admit only the fixed non-capability flags and three generated env overrides. Experimental provider/web flags remain A3-denied. |
| Ollama structured/repair (`cli/ollama-cli-model-adapter.ts:56-68,77-83`) | `run --nowordwrap --think=medium <model> <prompt>` | same three env overrides, inherited env, workspace root cwd | executable/cwd only | Preserve the known fixed shape with an option-safe prompt carrier and curated environment. |
| Local curl (`local-tool-context.ts:107-139`) | discovered absolute curl path; `-L --silent --show-error --max-time 12 --max-filesize 120000 --compressed -H <fixed> -A <fixed> <url>` | no explicit stdin/env/cwd; runner supplies ambient env and sandbox execution cwd | original URL hook plus executable/cwd only | Preserve headers, timeout, size bound, compression, body compaction, and redirects, but force all HTTP(S) hops through the runtime-owned pinned egress proxy with a bounded redirect count and no proxy bypass. |
| Browser fetch (`browser-fetch.ts:49-114`) | Playwright Chromium launch, context, page, two possible `goto` calls | locale/user-agent/viewport only | original URL hook only | Preserve successful public rendering/title/body/final-URL behavior behind a no-bypass pinned proxy and request interception installed before the first page navigation. |

The installed `codex exec --help` explicitly documents `-` as stdin prompt
input. Ollama help shows the prompt as an optional positional argument but does
not explicitly document stdin or the option terminator; the implementation
must prove an option-safe carrier before changing that adapter. A leading
newline only for option-like prompts is an acceptable compatibility fallback
if it is covered by exact command-shape and output tests.

## host_edge_inventory

<!-- prettier-ignore -->
| Host edge | Exact current source | Current classification | Gap |
| --- | --- | --- | --- |
| Broad executable discovery | `local-tool-context.ts:49-96` reads every directory from common paths plus ambient `PATH`, then calls `readdir`, `stat`, and `access` | Host filesystem observation before a command decision | Arbitrary PATH directories and same-basename binaries are not provenance-admitted. A1 needs targeted resolution for the four profiles rather than broad tool inventory as authority. |
| Executable and cwd check | `cli-command-runner.ts:119-136` | Prevention, but only basename plus lexical sandbox read | Missing invocation profile, canonical realpath, symlink handling, argv, stdin, and env classification. Missing sandbox currently allows. |
| Stream spawn | `cli-command-runner.ts:141-149` | Direct host invocation | Admission runs immediately before spawn but is incomplete. `shell` is implicitly false rather than asserted. |
| Run spawn | `cli-command-runner.ts:242-252` | Direct host invocation | Same gap as stream; this is a second physical edge that needs the identical admitted material. |
| Child stdin | `cli-command-runner.ts:217-218,304-305` | Direct child input after spawn | Any string is written; profiles do not state whether stdin is prompt, forbidden, or another material class. |
| Child environment | `cli-command-runner.ts:104-117,145-147,248-250` | Direct host input | Full `process.env` is forwarded, then arbitrary command env overrides win. `execution.inheritEnvironment` is not used to bound keys. |
| Curl initial URL | `tool-guard-policy.ts:223-253`; consumed at `local-tool-context.ts:163-171` | Prevention for parse, protocol, and literal private host | Hostname DNS results, mixed public/private answers, credentials, proxy env, and non-global special-use addresses are unclassified. |
| Curl redirect | `local-tool-context.ts:118-136` uses `-L` | Unprevented host behavior | Curl follows internally before Agent Runtime can admit the next URL/address. |
| Browser initial navigation/fallback | `browser-fetch.ts:49-54,65-80` | Direct host behavior after only literal-host input check | Fallback can call `goto` again; neither call owns DNS/address admission. |
| Browser redirect/subresource | `browser-fetch.ts:72-90` | Unprevented host behavior | No `context.route`, no service-worker block, no proxy, and no per-request DNS/pinning seam. |
| Browser final URL | `browser-fetch.ts:81-100` | Observation after access | Recording `page.url()` cannot prove the redirected address was safe before connection. |
| Filesystem sandbox | `runtime-filesystem-sandbox.ts:134-218,240-269,302-345,476-556` | Pure lexical decision | Reusable roots/patterns/executable names exist, but `allowSymlink=false` is metadata; no host edge canonicalizes with `realpath`. |
| Provider child behavior | Claude/Codex/Ollama event parsing at their stream adapters | Observation after provider process action | A1 can secure process launch material only. Provider-internal shell/file/network tools remain A3-denied. |
| Result/error admission | post-A2 `local-tool-context.ts:214-215` and driver admission wrapper | Prevention before context/egress after host execution | Reusable A2 boundary; it cannot substitute for A1 pre-host admission. |

## reusable_abstractions_and_missing_contracts

### Reusable without modification

- `CliCommand` already separates executable, argv, stdin, env, cwd, and
  sandbox, and Node uses argv-array spawn.
- `RuntimeFilesystemSandboxPolicy`, `decideSandboxRead`,
  `SandboxPathAccess`, blocked patterns, read roots, and
  `sandboxAllowsExecutable` provide the pure lexical baseline.
- `runBeforeToolUseHooks` remains defense in depth for the initially requested
  URL.
- Post-A2 `runAfterToolResultHooks` admits every local curl/browser
  success/failure before context, and the A2 driver wrapper protects later
  egress.
- `CliCommandRunner` and the local-tool discovery/browser injection options
  already support fake-driven tests without a real model, network, or browser.
- Playwright's installed internal surface supports context routing, a context
  proxy, and `serviceWorkers: "block"`.
- Node built-ins are sufficient for `dns.lookup`, canonical filesystem
  inspection, a loopback HTTP/CONNECT proxy, and a pinned outbound socket; no
  dependency is required.

### Missing and required

- A required internal invocation profile on every command:
  `claude_model`, `codex_model`, `ollama_model`, or `curl_public_fetch`.
- Exact per-profile argv grammar and material roles:
  fixed option, model id, model prompt, sandbox path, public URL, static header,
  runtime-owned proxy endpoint.
- A canonical path service that resolves cwd and every declared path operand,
  canonicalizes each sandbox root, applies the existing read decision, and
  rejects missing/uninspectable/symlink-escaping material.
- A curated environment builder. It selects explicit common and
  provider-profile keys from ambient env, validates generated overrides,
  drops all other ambient keys, and never records values. Unknown explicit
  overrides reject.
- Stable value-free host-admission errors containing only profile, material
  category, reason code, and count.
- An async DNS/address admission port and pure global-address classifier that
  handles IPv4, IPv6, IPv4-mapped IPv6, empty/mixed answer sets, literal
  addresses, and special-use ranges.
- A runtime-owned no-bypass egress proxy that resolves and pins every HTTP
  request and HTTPS CONNECT to an admitted address before opening the outbound
  socket.
- Browser request interception installed before `newPage`/`goto`, blocked
  service workers, final-URL consistency validation, and a stable failure if
  any request is unsupported or blocked.
- Spawn, DNS, filesystem, proxy-connect, and Playwright seams whose counters
  prove zero forbidden host calls.

## smallest_internal_strict_slice

`featureSliceId`:
`g2-track-a-agent-runtime-host-input-admission-v1`

This is one atomic owner slice. Landing only its command half or only a
route-level browser check must not be reported as A1 closure.

### Exact proposed file owner set

Production:

1. New internal
   `domain/tooling/runtime-host-invocation-policy.ts`
2. New internal
   `application/runtime-host-invocation-admission.ts`
3. New internal
   `adapters/outbound/model-execution/runtime-network-egress-proxy.ts`
4. `adapters/outbound/model-execution/cli-command-runner.ts`
5. `adapters/outbound/model-execution/cli/claude-cli-model-adapter.ts`
6. `adapters/outbound/model-execution/cli/codex-cli-model-adapter.ts`
7. `adapters/outbound/model-execution/cli/ollama-cli-model-adapter.ts`
8. `adapters/outbound/model-execution/local-tool-context.ts`
9. `adapters/outbound/model-execution/browser-fetch.ts`

Tests:

10. New focused
    `test/runtime-host-invocation-admission.test.ts`

No index or package export is required: application imports the domain policy
by an internal relative path, adapters consume the application admission, and
the focused test imports the internal files directly. No edit is proposed to
`tool-guard-policy.ts`, `runtime-policy-hooks.ts`, the filesystem-sandbox
public shape, any factory, Gateway, root configuration, or dependency
manifest.

`publicSurfaceImpact` is `none`. `runtimeBehaviorImpact` is strict prevention
immediately before spawn, stdin write, browser launch/navigation, and outbound
network connect. `hardSafetyFloorImpact` is strengthening only:
`effectiveDecision=evaluatedDecision`, with no activation or exception.

### Policy and admission split

- Domain policy owns profile grammar, material categories, stable reason
  codes, URL syntax, IP classification, and allow/block selection. It remains
  pure TypeScript and imports no Node or SDK mechanism.
- Application admission owns orchestration over internal filesystem and DNS
  ports and returns one normalized, immutable admitted invocation/network
  target. It never imports an adapter.
- Outbound adapters implement Node filesystem/DNS/spawn/socket and Playwright
  mechanisms and consume admission immediately before each host call.
- `run` and `stream` share one admission path. Neither may reconstruct or
  partially re-evaluate the decision.

## dns_redirect_and_browser_design

### Address decision

1. Parse an HTTP(S) URL and reject credentials, invalid/empty hostname,
   malformed port, and unsupported scheme. A fragment is never host authority;
   it may remain client-side data but is excluded from the proxy target.
2. Reject known local/internal hostname forms before DNS.
3. If the host is an IP literal, classify it directly.
4. Otherwise call an injected resolver equivalent to
   `dns.lookup(host, { all: true, verbatim: true })`.
5. Normalize and deduplicate every returned IPv4/IPv6 address. Empty,
   malformed, resolver-failed, or any non-global answer set blocks as a whole;
   a mixed public/private answer never selects the public member permissively.
6. Select one admitted public address deterministically and carry the original
   hostname, port, and selected address as the only connect authority.
7. Evidence records only reason code, address family/category, answer count,
   and profile. It records no URL credentials, query, prompt, env value, or raw
   address.

The global-address classifier must reject at least unspecified, loopback,
private, link-local, carrier-grade NAT, benchmark, multicast, documentation,
reserved/future-use, IPv4-mapped blocked IPv6, IPv6 unique-local, and IPv6
link-local ranges. Unknown classification fails closed.

### Runtime-owned pinned egress proxy

- Start an ephemeral loopback-only proxy inside the adapter only after the
  original target passes URL/DNS admission. Seed the proxy with that exact
  admitted initial hostname/port/address tuple so it does not independently
  re-resolve the first target.
- For an HTTP proxy request, parse the absolute target, admit it, and open the
  outbound request using the selected IP while preserving the admitted Host
  header.
- For HTTPS CONNECT, strictly parse host/port, admit it, connect to the selected
  IP, verify the socket remote address is the selected address, then establish
  the tunnel. No client bytes are forwarded before that check.
- Reject proxy authentication, malformed absolute requests, non-HTTP(S)
  methods/forms, DNS failure, private/mixed answers, and socket identity
  mismatch.
- Bound concurrent connections, headers, bytes, redirects, and lifetime.
  Close the proxy and all sockets on success, failure, timeout, or
  cancellation.

### Curl

- Keep curl's current body/time/size/header behavior and `-L`, but add an
  explicit bounded redirect count and force the runtime-owned proxy with proxy
  bypass disabled.
- Remove ambient proxy/no-proxy influence through the curated environment and
  explicit curl options.
- The proxy admits and pins the initial URL and every redirect target before
  curl can connect. A public-to-private redirect reaches the public source but
  produces zero outbound connects to the private target.

### Browser

- Admit the initial URL before `chromium.launch`; rejection produces zero
  launch/new-context/new-page/goto calls.
- Configure the browser context with the runtime-owned proxy, no bypass, and
  `serviceWorkers: "block"`. Installed Playwright proxy handling maps normal
  browser hosts through the proxy; implementation tests must prove no direct
  target connection remains.
- Install `context.route("**/*", ...)` before `newPage`. The route handler
  rejects unsupported schemes and records a stable block before
  `route.continue`; inline non-network `about`/`data` material may be accepted
  explicitly, while `file`, FTP, WebSocket, and unknown schemes reject.
- Redirect and subresource HTTP(S) requests go through both route admission and
  the pinned proxy. A blocked request aborts the whole fetch result rather than
  being treated as a harmless missing asset.
- Validate `page.url()` again before reading/returning content. This final check
  is consistency defense, not credited as pre-connect prevention; the proxy is
  the actual host enforcement.
- Retain the current `networkidle` to `domcontentloaded` fallback only if both
  attempts use the already-installed proxy and route. A blocked first attempt
  must not trigger the fallback.

Route-only DNS validation is rejected as the final design because browser DNS
could change between the application lookup and Chromium connection. The
pinned proxy is the minimum internal mechanism that closes that TOCTOU without
a public contract, dependency, or Gateway-owned evaluator.

## accepted_and_rejected_material

### Accepted

- Exactly one of the four named internal invocation profiles.
- The expected executable identity for that profile after targeted resolution.
- A mandatory sandbox with canonical cwd inside a canonical read root.
- Canonical Claude `--add-dir` paths inside admitted read roots and outside
  blocked patterns.
- Exact fixed options and values from the command-shape matrix.
- Bounded, NUL-free model identifiers and prompts in their declared material
  roles; prompt text is data, not a shell program or path operand.
- The three current generated Ollama overrides and a finite documented set of
  common/provider authentication/configuration ambient keys selected by
  profile. Unselected ambient variables are not forwarded.
- Public HTTP(S) URLs whose complete DNS answer set is globally routable,
  including each admitted redirect and browser subresource.
- The loopback proxy endpoint only when it is an unforgeable value created by
  the same admission session; it is not a general private-network exception.

### Rejected

- Missing/unknown profile, sandbox, command grammar, or material role.
- Shell executables, `shell:true`, eval/command-string forms, environment
  launchers, option-injection, NUL, unknown option groups, hidden output/config
  path options, and curl config/file indirection.
- Provider-enabling Claude/Ollama groups as proof of A1 safety; they remain A3
  work and denied under this strict packet.
- Missing, outside-root, blocked-pattern, traversal, or symlink-escaping cwd
  and path operands.
- Unknown explicit env keys; loader/injection keys; unclassified proxy,
  certificate, config, temp, or executable paths; and any attempt to include a
  raw env value in evidence.
- URL credentials, private/local/internal literals, DNS failure, empty/mixed
  answers, non-global addresses, socket-address mismatch, proxy bypass,
  excessive redirects, and unsupported browser network schemes.
- A raw CLI command supplied by an injected adapter without the required
  profile, even if its executable basename is currently allowed.

## fail_closed_behavior

- A missing classifier, resolver, filesystem inspection, sandbox, proxy,
  profile, or test seam is a block, never ambient fallback.
- Canonicalization/DNS/reflection errors become fixed host-admission errors.
  Raw executable, argv, prompt, path, URL, env value, DNS address, socket
  error, or provider output is not embedded.
- Admission completes before either spawn call, stdin write, browser launch,
  page navigation, or outbound proxy socket.
- A blocked redirect/subresource closes the related client request and causes
  a stable failed result; A2 then admits that result before context.
- The direct/effective decision is always the strict evaluated decision.
  There is no shadow, warn, synthetic approval, development-open exception, or
  would-block continuation.

## negative_test_matrix

The new focused test must use injected fakes and assert counters, not real
network/model/browser calls.

<!-- prettier-ignore -->
| Negative case | Required zero-call proof |
| --- | --- |
| `sh`, `bash`, `zsh`, `cmd`, PowerShell, `env`, a command string, or any shell/eval flag | Both `run` and `stream` spawn counters remain zero. |
| Unknown profile/executable or same-basename executable with unproved resolution | Spawn counter zero; error contains only profile/category/reason/count. |
| Missing sandbox; cwd outside root; `..`; blocked pattern; canonical symlink escape; failing `realpath` | Spawn and stdin-write counters zero. |
| Unknown option, option-like prompt injection, path hidden in an unclassified token, or curl file/config indirection | Spawn counter zero. |
| Unexpected stdin, non-string runtime field, NUL, oversized prompt/model, or stdin on a profile that forbids it | Spawn and stdin-write counters zero. |
| Unknown explicit env override, loader/injection key, proxy bypass, or path-valued env without classification | Spawn zero and no rejected value in error/evidence. |
| Private literal initial curl/browser target | DNS, proxy outbound-connect, curl spawn, Chromium launch, and goto counters zero. |
| Resolver failure, empty answers, all-private answers, mixed public/private answers, IPv4-mapped private IPv6 | Outbound-connect, curl spawn/continue, Chromium launch/goto counters zero as applicable. |
| Public curl URL redirecting to private/link-local/loopback | One public-source connect is allowed; private-target connect counter remains zero and redirect continuation fails closed. |
| Public browser page redirecting to private address | Public source may connect; private-target proxy-connect and route-continue counters remain zero. |
| Public browser page requesting a private subresource or WebSocket | Offending-target connect/continue counters remain zero; the whole fetch fails instead of returning partial content. |
| Blocked first browser navigation | The `domcontentloaded` fallback goto counter remains zero. |
| Final URL not present in admitted route/proxy observations | Body/title/result-admission counters remain zero. |
| Proxy remote address differs from pinned selection | No client bytes forwarded; both sockets close and stable failure is returned. |

Positive/compatibility cases must prove exactly one fake spawn for each strict
Claude/Codex/Ollama shape with `shell:false`, canonical cwd, expected argv or
stdin carrier, curated env keys, and unchanged decoded output. Public curl and
browser fixtures must preserve current result summaries/content semantics and
still pass through A2 by identity when non-secret.

## compatibility_evidence_required

Before acceptance, implementation evidence must include:

- a snapshot table for every strict/default command shape in this report;
- actual installed Codex stdin compatibility and an explicit Ollama
  option-safe prompt-carrier proof;
- ordinary prompts including leading hyphen, path-looking text, shell-looking
  text, Korean, multiline, and large-but-bounded content treated as prompt
  data rather than host syntax;
- cloud-signin/API-key/local-provider smoke with the curated env key names
  only, never values;
- current absolute and bare executable resolution on macOS/Linux test seams;
- canonical workspace, approved-root, and Claude add-dir behavior, including a
  real symlink escape fixture under a temporary directory;
- public direct, relative redirect, cross-host redirect, IPv4, IPv6, and mixed
  DNS fixtures through the proxy;
- public Playwright main-document and subresource success with service workers
  blocked and no proxy bypass;
- preservation of current curl/browser timeout, size, compaction, summary, and
  A2 result-admission ordering;
- unchanged CLI decoded results and stream-event behavior;
- no new public export, package dependency, Gateway computation, provider
  registration, or capability enablement.

If provider authentication requires an ambient key outside the reviewed
allowlist, the owner must add that key as an explicit classified profile field
with value-free tests. It must not restore wholesale `process.env`.

## dependency_and_collision_notes

```text
A2 final PASS
  └─> A1 host admission implementation
        ├─> command/profile/canonical-path admission
        └─> pinned curl/browser egress admission
              └─> A1 owner validation
                    └─> A3 provider/MCP host enforcement

A1 + A2 + A3 + A4 closed or corresponding capability denied
  └─> G2 re-review
```

<!-- prettier-ignore -->
| Area | Collision | Serialization |
| --- | --- | --- |
| `local-tool-context.ts` | A2 owns post-result convergence; A1 must insert pre-host/proxy behavior without moving or bypassing line 214 result admission. | A2 report `92` is accepted first; A1 is the sole next writer and reruns the full A2 focused matrix. |
| `tool-guard-policy.ts`, `runtime-policy-hooks.ts`, `chat-runtime-context.test.ts` | A2 changed policy/evidence and tests. | A1 deliberately avoids these files; its new focused test consumes existing hooks as compatibility evidence. |
| CLI adapters and `cli-command-runner.ts` | A1 invocation profiles precede A3 provider-version tool-disable mapping. | Land and validate A1 first. A3 later consumes the admitted host profile and may narrow provider flags; it must not create a bypass runner. |
| Browser/curl egress proxy | A3 HTTP MCP will eventually need the same host decision. | Keep v1 internal to model-execution adapters; A3 may reuse the application contract, not duplicate DNS policy or export it publicly. |
| A2 driver files and OpenAI SDK projection | No A1 edit required. | Do not touch; A1 local results continue through current A2 admission. |
| A4 configuration/grant files and Gateway | No A1 dependency or authority. | Remain blocked on their separate decision; no Gateway-first enforcement. |

## validation_commands

Required implementation validation under Node 22/npm 10:

```sh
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

Also run a scoped scan proving that errors/evidence contain no raw prompt,
argv, path, URL, env value, DNS address, proxy error, or synthetic fixture.
Network tests must be deterministic fakes or loopback-only servers whose
outbound connector is injected; they must not contact the public internet.

## current_read_only_baseline

Commands executed under Node `v22.23.1` and npm `10.9.8`:

```text
npm --prefix apps/components/core-domain/agent-runtime run test -- \
  test/runtime-filesystem-sandbox.test.ts \
  test/cli-workflow-ai-client-dip.test.ts \
  test/codex-cli-model-adapter.test.ts \
  test/chat-runtime-context.test.ts
```

Result: PASS, `4` files / `77` tests.

```text
npm --prefix apps/components/core-domain/agent-runtime run typecheck
```

Result: PASS.

Read-only installed-tool probes confirmed the current executables and help
shapes without running a model or making a fetch. These baselines prove the
current lexical sandbox, adapter DIP, Codex stream decoding, local tool guard,
and accepted A2 behavior. They do not prove argv/env/path/DNS/redirect/browser
host admission.

## stop_conditions

Stop implementation and return a scope/contract obstruction if:

- the runtime-owned proxy cannot force all curl and Chromium HTTP(S) traffic
  through one pinned connector before a target connection;
- service-worker, redirect, WebSocket, or subresource traffic can bypass the
  proxy/route, or negative tests observe an offending-target connect;
- an accepted CLI cannot carry prompt data without option ambiguity;
- ordinary authentication requires wholesale ambient environment forwarding;
- cwd/path/executable canonicalization cannot be completed before spawn;
- any missing/uninspectable material falls through to spawn, stdin write,
  browser launch, navigation, or socket connect;
- stable evidence would need raw command, prompt, path, URL, env value, or
  address material;
- a public type/export, Gateway edit, root configuration, new dependency, or
  provider registration is required;
- A2 result/error admission or secret-first precedence regresses;
- the packet would enable provider-native tools, MCP, shell, web search, a new
  credential source/authorization, external actions, grants, distributed A2A,
  or P1-P4; or
- the implementation needs A3/A4 authority to describe provider child
  behavior as A1 prevention.

## readiness_recommendation

**READY — select one bounded, strict-only Agent Runtime owner implementation
after A2 final acceptance, with the exact ten-file set above.**

The current abstractions are sufficient to implement the policy,
canonicalization, deterministic seams, and a no-bypass pinned egress proxy
entirely inside Agent Runtime using Node built-ins and the installed
Playwright surface. The proxy is mandatory: a smaller route-only or
post-response design is `DEFER`, because it cannot close DNS rebinding or prove
redirect/subresource prevention.

This recommendation opens no capability and does not pass G2. Direct shell
evaluation, unclassified host material, root escape, and private web-fetch
egress become strict blocks at the named host edges, while provider-internal
shell/file/network behavior remains denied and explicitly belongs to A3.
