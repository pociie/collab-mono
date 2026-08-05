# G0B Chat Gateway Developer-Ready Validation

## execution_provenance

- Validation role: independent, review-only validator of the final corrected
  G0B developer-ready slice.
- Orca task: `task_4a2985de4cd1`.
- Orca dispatch: `ctx_fc97dcd906e4`.
- Validator terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Reviewed commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Validation completed: `2026-07-27T03:47:38Z`.
- Toolchain: Node `v22.23.1`, npm `10.9.8`, Python `3.9.6`.
- Validation restarted after coordinator correction
  `task_19381dacfb8d`, then ran against the final diff and updated
  implementation report.

## evidence_reviewed

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `e2e/AGENTS.md`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Shared G0B packet:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0b-developer-ready/00-shared-evidence.md`
- Parent readiness finding:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/30-gateway-readiness-finding.md`
- Parent developer-ready baseline:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/03-developer-ready-baseline.md`
- G2 fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/80-g2-fan-in-report.md`
- Final implementation report:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0b-developer-ready/10-implementation-report.md`
- Only the final authorized Chat Gateway source/test/documentation diff.

## authorized_diff

The package diff contains exactly these nine authorized files:

1. `apps/components/generic-sub-domain/chat-gateway/README.md`
2. `apps/components/generic-sub-domain/chat-gateway/package.json`
3. `apps/components/generic-sub-domain/chat-gateway/main.ts`
4. `apps/components/generic-sub-domain/chat-gateway/cli.ts`
5. `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway-test-runtime.ts`
6. `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway-test-runtime.test.ts`
7. `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.ts`
8. `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.test.ts`
9. `apps/components/generic-sub-domain/chat-gateway/scripts/developer-ready-smoke.mjs`

The only additional file written by this validator is this report.

Automated scope comparison reported:

- authorized diff only: `true`
- actual authorized package file count: `9`
- unexpected paths: none
- missing expected paths: none

## commands_and_results

### Package build and tests

| Command | Result |
| --- | --- |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run build` | PASS, exit `0`, `tsc -b tsconfig.json` |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` | PASS, exit `0`, `tsc -p tsconfig.json --noEmit` |
| `npm --prefix apps/components/generic-sub-domain/chat-gateway run test` | PASS, exit `0`, 257 files / 652 tests |
| Focused Vitest guard and CLI-help files | PASS, exit `0`, 2 files / 10 tests |

All commands used the repository-pinned Node 22/npm 10 runtime.

### Developer-ready smoke, repeated

`npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke`
passed twice:

| Run | Gateway port | Team stub port | Result |
| --- | ---: | ---: | --- |
| 1 | `53592` | `53591` | PASS, status `passed`, all seven assertions including cleanup `true` |
| 2 | `53613` | `53612` | PASS, status `passed`, all seven assertions including cleanup `true` |

Each run proved:

- loopback host `127.0.0.1`;
- exact `/health` response;
- deterministic CLI terminal `chat_reply`;
- CLI request-ref continuity;
- real Engine.IO 4 WebSocket transport and Socket.IO `/chat` namespace
  handshake;
- `send_chat_prompt` through terminal `chat_reply`;
- socket request-ref continuity;
- cleanup.

### Production-negative checks

| Surface | Command condition | Result |
| --- | --- | --- |
| Pure guard | focused Vitest with `CHAT_GATEWAY_TEST_RUNTIME=1`, `NODE_ENV=production` | PASS; throws `ChatGatewayTestRuntimeProductionError` |
| Built server | production + test runtime, `CHAT_PORT=53701` | expected exit `1`, named guard error, no listener |
| Built CLI prompt | production + test runtime, `--content blocked-before-prompt --json` | expected exit `1`, named guard error before application-context/prompt use |

Source order confirms the server invokes the guard before
`NestFactory.create(...)`, and the CLI invokes it before
`NestFactory.createApplicationContext(...)`. CLI `--help` remains available
because it constructs no prompt runtime.

### Default compatibility

The built server was started without `CHAT_GATEWAY_TEST_RUNTIME` on port
`53670`. It returned exactly:

```json
{"ok":true,"service":"chat-gateway"}
```

The process then terminated cleanly and left no listener. Source and focused
tests also verify that omitted test-runtime configuration resolves to `false`;
the normal server retains its original `app.listen(port)` behavior, CLI request
shape and pretty/JSON modes are untouched, and the CLI help command exits
successfully.

### CLI path

`npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --help`
prints both examples with:

```text
apps/components/generic-sub-domain/chat-gateway
```

The stale `apps/components/chat-gateway` form is absent and the focused test
asserts both conditions.

### Cleanup failure injection

The smoke was run under Node's permission model with filesystem access to the
test path but child-process spawn denied. This forces failure after the exact
temporary root and Team server are created:

- expected exit: `1`
- denial observed: `ERR_ACCESS_DENIED`/permission denial
- matching `/tmp/collab-chat-gateway-smoke-*` roots before: none
- matching roots after: none
- remaining built Chat Gateway server or CLI processes: none

This independently exercises the top-level `finally` cleanup path. Source
review also confirms WebSocket close, gateway `SIGTERM` with bounded `SIGKILL`
fallback, Team-server close, and recursive removal of only the exact
`mkdtemp` path.

### Fitness and hygiene

| Command/check | Result |
| --- | --- |
| `npm run fitness` | PASS: governance, strict module documentation, plugin runtime contract, and Turbo fitness completed |
| `git diff --check` | PASS, no output |
| Root `package.json` and `package-lock.json` diff | empty |
| Chat Gateway `dependencies` comparison with `HEAD` | identical |
| Chat Gateway `devDependencies` comparison with `HEAD` | identical |
| Chat Gateway scripts comparison | only `developer-ready-smoke` added; none removed |

An attempted `npm run fitness:module-docs`, copied from the package README's
pre-existing Package Checks section, failed because the root package has no
such script. The actual repository fitness entrypoint, `npm run fitness`,
passed and includes strict module-documentation fitness.

## requirement_results

| Requirement | Result | Evidence |
| --- | --- | --- |
| No dependency or lockfile drift | PASS | dependency maps identical; root manifest/lockfile unchanged |
| Correct CLI usage path | PASS | runtime help and focused positive/negative assertions |
| Pure fail-closed production guard | PASS | injectable helper, focused tests, built server and CLI exit `1` before runtime creation |
| Default compatibility | PASS | omitted flag unit behavior, unchanged branches, live default health check |
| Loopback-only ephemeral Team stub and gateway | PASS | source binding plus two independent runtime outputs |
| Real Socket.IO protocol and terminal reply | PASS | Engine.IO open/ping, `/chat` connect, event frame, terminal `chat_reply` |
| Request-ref continuity | PASS | CLI multi-event continuity; socket orchestrator and terminal refs equal the supplied ref |
| Health and deterministic CLI prompt | PASS | both smoke runs |
| Cleanup on success and failure | PASS | two success assertions, process/listener checks, permission-denied failure injection |
| Exact temporary workspace consistency | PASS | one `mkdtemp` result is passed unchanged as `COLLAB_ROOT`, child `cwd`, `INIT_CWD`, CLI `--workspace`, and socket `workspacePath`, then removed |
| No public Socket.IO payload change | PASS | no socket DTO/gateway file in diff; event names/payload construction unchanged |
| No gate semantics or owner public contract change | PASS | no campaign mapping, Conversation/Agent Runtime source, exports, or owner contract change |
| No P1-P4, external provider, credential, infra, E2E, or root change | PASS | exact file-set audit and loopback deterministic configuration |

## findings_by_severity

### critical

None.

### high

None.

### medium

None.

### low / informational

1. The package README's pre-existing Package Checks section names
   `npm run fitness:module-docs`, but the root package has no such script.
   This does not invalidate the selected fresh-checkout sequence or the slice:
   `npm run fitness` is the repository source of truth and its strict
   module-documentation stage passed. The stale standalone command should be
   corrected in a later documentation-only slice.
2. Cleanup operations run sequentially in one `finally` block. The validated
   normal and injected-failure paths clean every resource, but an exceptional
   failure inside one cleanup primitive could prevent later cleanup calls.
   A future hardening slice could use independent best-effort cleanup steps or
   aggregate cleanup errors without changing the smoke contract.

## G0B_recommendation

### Bounded source-managed developer-ready slice

**PASS.**

The final corrected implementation satisfies the selected Track A
`developer-ready-smoke` capability: it is deterministic, loopback-only,
credential-free, package-local, fail-closed in production, default-compatible,
socket-real, request-ref continuous, and clean on success and an injected
failure.

### Formal active-plan G0B gate

**CONDITIONAL / NOT YET CLOSED.**

This slice supplies the current strict/default developer command contract and
the source-managed readiness proof. Formal G0B still requires the same command
contract to prove scoped `development_open` start and rollback after the
deferred G2 owner posture work and Phase 3 activation are authorized and
implemented. Smoke success is not G2 acceptance, runtime grant authority,
campaign activation, or Track B/P1-P4 selection.

## residual_risks

- Ephemeral gateway port selection has a small bind handoff race between
  releasing the reservation socket and starting the child. Failure remains
  bounded and cleanup was proven.
- The raw protocol client intentionally targets the installed Engine.IO 4 /
  Socket.IO framing; a future protocol-major upgrade may require a smoke
  update without implying a public DTO change.
- The Team stub covers only the settings endpoints exercised by the
  deterministic prompt path.
- The deterministic test runtime does not prove provider authentication,
  streaming quality, timeout, retry, or recovery.
- Formal G0B closure awaits post-G2/G3 scoped development-open activation and
  rollback evidence.
- G2's write-access, path/shell, secret-result, provider-host, grant-approval,
  and duplicated-policy safety vetoes remain unresolved; this slice does not
  weaken or bypass them.
