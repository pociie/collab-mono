# G0B Chat Gateway Developer-Ready Implementation Report

## execution_provenance

- execution mode: Orca supervised bounded implementation
- executor: `term_47d959cf-6885-4dbb-98d3-9ba9405cab01`
- coordinator: `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`
- task: `task_8e4091dd4648`
- dispatch: `ctx_ae9fa31d500a`
- campaign: `chat-gateway-gate-rebootstrap-core`
- track/capability: `Track A` / `developer-ready-smoke`
- completed at: `2026-07-27T03:36:55Z`
- toolchain: Node `v22.23.1`, npm `10.9.8`
- source packet:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0b-developer-ready/00-shared-evidence.md`
- scope result: completed within the packet’s Chat Gateway-only write scope

Before editing, the implementation read the selected shared packet, repository
and E2E `AGENTS.md` instructions, module operating model, agent workflow, active
plan, parent readiness finding, developer-ready baseline, and G2 fan-in. The
pre-existing dirty Harness and plan changes were left untouched.

## files_changed

- `apps/components/generic-sub-domain/chat-gateway/README.md`
- `apps/components/generic-sub-domain/chat-gateway/package.json`
- `apps/components/generic-sub-domain/chat-gateway/main.ts`
- `apps/components/generic-sub-domain/chat-gateway/cli.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway-test-runtime.ts`
- `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway-test-runtime.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/scripts/developer-ready-smoke.mjs`
- `tmp/harness/gate-policy-rebootstrap/20260727-g0b-developer-ready/10-implementation-report.md`

No lockfile, root configuration, infra, E2E, Conversation, Agent Runtime,
Harness policy, gate configuration, public socket DTO, or P1-P4 file changed.
No dependency was added.

## implementation

### CLI help

Both help examples now use:

```text
apps/components/generic-sub-domain/chat-gateway
```

The CLI request test asserts the current path is present and the stale
`apps/components/chat-gateway` prefix is absent.

### Production guard

`chatGatewayTestRuntimeEnabled(env)` is a pure, injectable composition helper.
It returns `false` when the test-runtime flag is omitted, returns `true` for an
explicit non-production test runtime, and throws
`ChatGatewayTestRuntimeProductionError` when:

```text
CHAT_GATEWAY_TEST_RUNTIME=1
NODE_ENV=production
```

`main.ts` invokes it before `NestFactory.create`, and `cli.ts` invokes it before
creating the CLI application context. CLI help remains available because it
does not construct or use a prompt runtime. When enabled outside production,
the test-runtime server binds to `127.0.0.1`; when omitted, the existing server
listen behavior is unchanged.

### Source-managed smoke

The package-local `developer-ready-smoke` script:

1. requires the already-built `dist/main.js` and `dist/cli.js`;
2. binds an in-process Team settings HTTP stub to an ephemeral
   `127.0.0.1` port;
3. allocates an ephemeral loopback gateway port;
4. spawns the built gateway with deterministic test-only configuration;
5. checks `GET /health`;
6. spawns the built CLI for one JSON-mode deterministic prompt;
7. performs an Engine.IO 4 WebSocket transport handshake;
8. connects the Socket.IO `/chat` namespace using the real protocol frames;
9. emits `send_chat_prompt`;
10. observes `orchestrator_run_started` and terminal `chat_reply`;
11. checks request-ref continuity and deterministic reply text;
12. closes the WebSocket, terminates the gateway, and closes the Team stub in
    `finally`, with `SIGKILL` fallback after a bounded graceful timeout.

Only Node built-ins and the already-built package are used. There is no real
provider, credential, LightRAG, Dapr service, MCP build, sibling service, or
non-loopback network dependency.

## deterministic_environment

The successful final smoke supplied:

| Variable                            | Value                                               |
| ----------------------------------- | --------------------------------------------------- |
| `NODE_ENV`                          | `test`                                              |
| `CHAT_PORT`                         | ephemeral; final evidence run used `53253`          |
| `TEAM_SERVICE_URL`                  | `http://127.0.0.1:53252` in the final evidence run  |
| `COLLAB_ROOT`                       | exact isolated temporary runtime and workspace root |
| `COLLAB_ROUTING_KNOWLEDGE_PROVIDER` | `none`                                              |
| `COLLAB_AGENT_EXECUTION_DRIVER`     | `unified`                                           |
| `COLLAB_AGENT_EXECUTION_SURFACE`    | `local_cli`                                         |
| `CHAT_GATEWAY_TEST_RUNTIME`         | `1`                                                 |

The README records the accepted fresh-checkout order:

```sh
npm ci
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

The smoke intentionally does not run the build itself. Missing build outputs
are reported as an environment/bootstrap limitation with an explicit build
instruction.

The one path returned by `mkdtemp` is passed unchanged as `COLLAB_ROOT`, the
child-process working directory and `INIT_CWD`, the CLI `--workspace`, and the
Socket.IO prompt `workspacePath`. `packageRoot` is retained only to resolve the
already-built server and CLI entrypoints; no repository-root path is retained
as runtime or workspace state.

## commands_and_results

All required package commands used:

```sh
env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:/usr/local/bin:/usr/bin:/bin \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run build
```

- result: passed, exit `0`
- action: `tsc -b tsconfig.json`

```sh
env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:/usr/local/bin:/usr/bin:/bin \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

- result: passed, exit `0`
- action: `tsc -p tsconfig.json --noEmit`

```sh
env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:/usr/local/bin:/usr/bin:/bin \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run test
```

- result: passed, exit `0`
- test files: `257 passed`
- tests: `652 passed`
- duration reported by Vitest: `6.85s`

The focused guard and help tests were also run directly:

```sh
env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:/usr/local/bin:/usr/bin:/bin \
  npx vitest run \
  apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway-test-runtime.test.ts \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.test.ts
```

- result: passed, exit `0`
- test files: `2 passed`
- tests: `10 passed`

```sh
env PATH=/Users/judangs/.nvm/versions/node/v22.23.1/bin:/usr/local/bin:/usr/bin:/bin \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

- result: passed, exit `0`
- final ports: gateway `53253`, Team settings `53252`
- output status: `passed`
- output cleanup assertion: `true`

Production misuse was checked against both built entrypoints:

```sh
NODE_ENV=production CHAT_GATEWAY_TEST_RUNTIME=1 CHAT_PORT=53199 \
  node apps/components/generic-sub-domain/chat-gateway/dist/main.js

NODE_ENV=production CHAT_GATEWAY_TEST_RUNTIME=1 \
  node apps/components/generic-sub-domain/chat-gateway/dist/cli.js \
  --content blocked-before-prompt --json
```

- server result: expected rejection, exit `1`, before Nest server creation
- CLI result: expected rejection, exit `1`, before CLI application-context
  creation or prompt submission
- both reported the named production-guard error

```sh
git diff --check
```

- result: passed with no output

## socket_assertions

The final smoke proved:

- the gateway health response was exactly
  `{"ok":true,"service":"chat-gateway"}`;
- an Engine.IO open packet was received and answered through the WebSocket
  transport;
- the `/chat` Socket.IO namespace connected;
- `send_chat_prompt` was emitted with request ref
  `developer-ready-socket-request`;
- `orchestrator_run_started.run.requestRefId` equaled that request ref;
- terminal `chat_reply.requestRef.id` equaled that request ref;
- no `chat_reply_error` was accepted;
- reply content named `test-runtime-model`;
- reply content contained the deterministic socket prompt.

The CLI run separately asserted a terminal `chat_reply`, deterministic model
and prompt text, and one stable request-ref id across all emitted events that
carried a request ref.

## cleanup_evidence

- The smoke emits `cleanup: true` only after its `finally` block completes.
- The gateway child had an exit code or signal after cleanup.
- The Team HTTP server reported `listening=false`.
- The WebSocket was closed or given a bounded close interval.
- Post-run `lsof` checks found no listeners on final ports `53252`, `53253`, or
  production-guard probe port `53199`.
- A process-list check found no remaining `chat-gateway/dist/main.js` or
  `chat-gateway/dist/cli.js` process.
- The isolated temporary `COLLAB_ROOT` is recursively removed, and the smoke
  asserts that its path no longer exists.
- Recursive removal targets only the exact path returned by `mkdtemp`.

## compatibility

- `/health`, `/chat`, `send_chat_prompt`, `chat_reply`, and
  `chat_reply_error` names and payloads are unchanged.
- No public socket field or package export changed.
- CLI request shape and pretty/JSON modes are unchanged.
- Omitted `CHAT_GATEWAY_TEST_RUNTIME` preserves existing behavior.
- Test runtime remains explicit and credential-free.
- The only listen change is that explicit test-runtime server use is restricted
  to loopback.
- The production guard is independent of gate/campaign configuration and
  provides no runtime authority.
- G2 remains deferred; this smoke is developer-readiness evidence only.

## residual_risks

- The deterministic runtime proves gateway composition and ingress continuity,
  not real provider authentication, streaming quality, timeout, retry, or
  recovery.
- Ephemeral gateway port selection reserves and releases a loopback port before
  spawning the built server; another local process could theoretically claim
  that port in the small handoff window. A failure remains bounded and all
  owned resources are cleaned.
- The raw protocol client intentionally validates the current Engine.IO 4 /
  Socket.IO framing used by the installed server. A future protocol-major
  change may require updating the package-local smoke without implying a public
  socket DTO change.
- The Team stub covers only the two settings reads exercised by this
  deterministic path.
- This slice does not close the G2 write-access, path/shell, secret-result,
  provider-native host-enforcement, grant-approval, or duplicated runtime
  policy gaps and does not activate development-open behavior.
