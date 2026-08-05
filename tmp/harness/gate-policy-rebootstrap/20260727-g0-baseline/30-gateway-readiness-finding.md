# Chat Gateway Developer-Readiness And Compatibility Finding

## Outcome

- Current strict/default developer baseline: **pass with declared controls**.
  Lockfile bootstrap, gateway build, typecheck, all gateway tests, process
  health, deterministic CLI prompt, and a real Socket.IO same-run prompt/reply
  were reproduced on Node 22/npm 10.
- Fresh-checkout standalone runtime profile: **partial**. The deterministic
  prompt path still requires team-settings HTTP responses, while the selected
  infra profile neither starts the team/admin service nor provides a
  deterministic stub.
- Formal G0B: **defer**. The selected plan also requires recorded
  default/enforced and scoped `development_open` start/rollback paths, but
  `COLLAB_GATE_ENFORCEMENT_MODE` and its owner-contract mappings do not exist
  yet.
- This finding does not select or authorize any P1-P4 feature.

## Scope Inspected

- Phase 0 shared evidence and the selected gate-policy rebootstrap plan.
- Root routing/safety instructions, module-boundary map, project structure,
  module operating model, and agent workflow.
- Chat Gateway README, package scripts, Nest process entrypoint, CLI
  entrypoint/parser/runner, provider composition, runtime adapters, routing
  knowledge adapter, team/workspace HTTP clients, prompt-run orchestration,
  route/interruption projection, WebSocket adapter, and focused tests.
- `apps/infra/dapr/profiles/runtime-start.json`, its Dapr launch scripts, root
  start scripts, and `.env.example`.
- Chat-runtime E2E policy, README, package scripts, live spec/runner, and the
  MCP Socket.IO client used by that runner.
- Runtime commands under the repository-pinned Node/npm versions.

## Current Enforcement Points

1. `main.ts` composes the Nest process, selects `CHAT_PORT`, installs the
   Socket.IO adapter, and starts the process. `app.module.ts` exposes
   `GET /health`.
2. `cli.ts` creates the same `AppModule` application context as the server and
   resolves `SUBMIT_PROMPT`; therefore CLI and socket ingress share prompt-run
   composition rather than maintaining separate policy implementations.
3. `ChatGateway` owns transport ingress only. Its `/chat`
   `send_chat_prompt` handler delegates the request and client connection to
   `SUBMIT_PROMPT`.
4. Prompt opening asks the conversation-owned route capability for a route
   contract. `projectPromptRunRouteWorkflowExpectation` calls
   `projectConversationRouteWorkflowExpectation` and only adds the
   gateway-local source label.
5. Runtime preparation, model adapters, runtime policy hooks, filesystem
   sandbox, and driver selection arrive through agent-runtime composition and
   gateway outbound ports. `PromptRunPreparedExecutionFlow` stops at the
   owner-produced pre-execution interruption instead of executing prepared
   work.
6. `projectPromptRunInterruptionProjection` is an internal projection boundary:
   conversation coordination becomes conversation-owned interruption evidence,
   and supplied runtime interruption evidence becomes agent-runtime-owned
   evidence.
7. The current base handoff calls that projector without
   `runtimeInterruptionEvidence`. The CLI evidence summarizer can observe a
   projection only if it appears in an emitted event. Consequently the type and
   summarizer anticipate agent-runtime interruption evidence, but current
   composition does not yet prove an end-to-end original/effective runtime
   decision projection.
8. No current source, env example, infra profile, or E2E configuration consumes
   `COLLAB_GATE_ENFORCEMENT_MODE`, `development_open`, `evaluatedDecision`,
   `effectiveDecision`, or `wouldBlock`. This absence is planned Track A work,
   not evidence that the current strict policy has been bypassed.

## Owner And Non-Owner Rules

| Concern                                                      | Owner                               | Gateway responsibility                                                    | Gateway must not do                                                           |
| ------------------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Route meaning, authority, denial, approval expectation       | `conversation`                      | Call the conversation inbound/composition contract and project its result | Reclassify a route, upgrade an explicit denial, or invent approval authority  |
| Runtime tools, hooks, sandbox, grants, driver, A2A lifecycle | `agent-runtime`                     | Wire adapters and project owner-produced evaluation evidence              | Invent a grant, weaken a sandbox, or recalculate a runtime decision           |
| Process/env configuration                                    | `chat-gateway` composition/adapters | Parse and validate process input, then map it to owner-native contracts   | Read env from gateway domain or create a neutral cross-owner policy warehouse |
| CLI, Socket.IO, RSC transport                                | `chat-gateway`                      | Preserve ingress and existing event envelopes                             | Change public event names/payloads without a public-contract gate             |
| Team/workspace data                                          | owning sibling apps                 | Invoke declared HTTP clients through outbound adapters                    | Treat sibling data or provider credentials as gateway-owned state             |
| Cross-module runtime scenario                                | `e2e`                               | Supply a stable process and socket contract                               | Encode product policy in an E2E helper                                        |
| Harness evidence/readiness                                   | harness support scripts             | Expose internal evidence for capture                                      | Let report-only Python decide runtime permission                              |

The package is a private runtime app with no public `exports` map. Owner
contracts should continue to enter through the explicit conversation and
agent-runtime composition/inbound/read-model surfaces allowed by
`config/project-structure/module-boundary-map.mjs`.

## Hard Safety Floor

The following remain blocking under every future development profile:

- explicit user denial and approval requirements for writes or high-risk
  actions;
- filesystem access outside the resolved workspace and explicitly approved
  roots;
- secret-bearing paths, `.env*`, `.ssh`, token-like paths, unsafe symlink
  traversal, and existing read/write byte bounds;
- unauthenticated real providers, MCPs, native tools, or external actions;
- irreversible delete/deploy/payment/message actions;
- unbounded workers, retries, recursion, token/cost, or lifecycle loops;
- gateway reinterpretation of conversation route meaning or agent-runtime
  grants;
- implicit public Socket.IO event or payload changes;
- enabling `CHAT_GATEWAY_TEST_RUNTIME=1` in a production process;
- unknown/stale gate mode or a production `development_open` request.

## Development-Open Candidates

The gateway-owned Phase 2C candidate, after conversation and agent-runtime
composition contracts stabilize, is:

```text
validated process config
  -> conversation-owned route posture input
  -> agent-runtime-owned runtime posture input
  -> prompt-run internal original/effective/wouldBlock projection
```

The mapper should be composition-owned, default unset mode to `enforced`,
reject unknown values at startup, reject `development_open` in production, and
carry campaign scope/expiry/rollback metadata. Domain and application code must
not read `process.env`.

The bounded developer-readiness cleanup candidates are separate from policy
semantics:

- correct the moved Chat Gateway path printed by CLI `--help`;
- materialize a deterministic team-settings stub or explicit dependency in the
  G0B smoke;
- document the deterministic runtime/router/workspace variables;
- add a source-managed real Socket.IO same-run smoke;
- make the selected infra profile's env-file behavior and sibling dependency
  honest.

These candidates are Track A infrastructure/test/runbook work only. They do not
authorize a P1-P4 feature or a public socket change.

## Compatibility Constraints

- Preserve default behavior when no gate mode is supplied; the current
  strict/default command results and exit statuses are the baseline.
- Preserve `CHAT_PORT` default `3001`, `/health`, `/chat`,
  `send_chat_prompt`, `chat_reply`, `chat_reply_error`, and existing request-ref
  continuity.
- Preserve CLI pretty/JSON behavior and the existing request shape while fixing
  only the stale invocation path.
- Preserve provider/model selection through team settings plus optional CLI
  overrides. `CHAT_GATEWAY_TEST_RUNTIME` is a deterministic test adapter, not a
  production provider.
- Preserve the local routing-knowledge default; deterministic smoke should
  explicitly choose `COLLAB_ROUTING_KNOWLEDGE_PROVIDER=none` so LightRAG is not
  an accidental dependency.
- Preserve explicit workspace roots through `--workspace`/`COLLAB_ROOT`.
- Do not infer that missing credentials, an absent sibling process, or missing
  build output is a policy denial.
- Do not use the optional live E2E suite as the only G0B check: it additionally
  needs the MCP build and supporting services and is intentionally opt-in.
- Default/enforced and scoped development-open must use the same build, health,
  CLI, and socket command contracts so rollback is a process restart/config
  revert rather than a different runtime.

## Exact Source And Test References

- Package/entrypoints:
  - `apps/components/generic-sub-domain/chat-gateway/README.md`
  - `apps/components/generic-sub-domain/chat-gateway/package.json`
  - `apps/components/generic-sub-domain/chat-gateway/main.ts:8`
  - `apps/components/generic-sub-domain/chat-gateway/main.ts:10`
  - `apps/components/generic-sub-domain/chat-gateway/app.module.ts:9`
  - `apps/components/generic-sub-domain/chat-gateway/app.module.ts:10`
  - `apps/components/generic-sub-domain/chat-gateway/cli.ts:14`
- CLI:
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.ts:36`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.ts:37`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.ts`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.test.ts`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-runner.test.ts`
- WebSocket:
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts:79`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.ts:239`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/websocket/chat.gateway.test.ts:83`
  - `apps/agent/collab-agent-mcp/src/tools/chat-tools.ts:147`
  - `apps/agent/collab-agent-mcp/src/tools/chat-tools.ts:197`
  - `apps/agent/collab-agent-mcp/src/tools/chat-tools.ts:234`
  - `apps/agent/collab-agent-mcp/src/tools/chat-tools.ts:250`
- Composition/config:
  - `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.providers.ts`
  - `apps/components/generic-sub-domain/chat-gateway/composition/runtime-adapter.providers.ts`
  - `apps/components/generic-sub-domain/chat-gateway/composition/routing-knowledge.providers.ts:35`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts:37`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/team-settings/team-settings-client.ts:44`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/team-settings/team-settings-client.ts:52`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/runtime/local-runtime-execution-environment.service.ts:54`
  - `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/runtime/local-runtime-execution-environment.service.ts:128`
- Projection/enforcement:
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-route-workflow-expectation.ts:34`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-interruption-projection.ts:41`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-base-handoff.ts:111`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-execution-flow.ts:146`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-interruption-projection.test.ts`
  - `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-execution-flow.test.ts`
- Infra/env/E2E:
  - `.env.example:7`
  - `.env.example:10`
  - `.env.example:11`
  - `apps/infra/dapr/profiles/runtime-start.json`
  - `apps/infra/dapr/scripts/run-dapr-service.mjs:61`
  - `e2e/AGENTS.md:19`
  - `e2e/README.md:34`
  - `e2e/package.json:13`
  - `e2e/specs/chat-runtime/quality.spec.ts`
  - `e2e/scripts/e2e-chat-runtime.mjs`

## Environment Limitation Versus Product Defect

### Environment or build-order limitation

- The shared baseline's Node 24/npm 11 and missing `node_modules` were not
  gateway defects. Selecting `.nvmrc` Node `v22.23.1`/npm `10.9.8` and running
  `npm ci` resolved bootstrap.
- Gateway typecheck depends on referenced project outputs. The accepted
  fresh-checkout order is `npm ci`, gateway `build`, then gateway `typecheck`
  and `test`.
- `npm --prefix e2e run typecheck` failed because admin imports could not find
  built `@collab/feature-team-collaboration/{read-model,inbound}` declarations.
  This is cross-project build-order evidence, not a Chat Gateway source defect.
- Real provider credentials, LightRAG, the MCP build, and live sibling services
  are optional/external requirements for their respective live paths. Their
  absence must not be labeled a gateway defect.
- Thirty npm audit findings (17 moderate, 13 high) are existing dependency
  risk; no dependency update was authorized.

### Existing product/developer-contract defect or gap

- CLI help prints the removed path `apps/components/chat-gateway`; the executable
  command uses
  `apps/components/generic-sub-domain/chat-gateway`. This is a reproducible CLI
  documentation defect.
- Every prompt run fetches team and personal settings from
  `TEAM_SERVICE_URL`. The selected `runtime-start` profile includes chat and
  board but no admin/team service, so that profile alone cannot reproduce the
  deterministic prompt smoke. The dependency is legitimate; the incomplete
  developer profile is the gap.
- `runtime-start.json` declares `.env.develop`, which is absent in this
  checkout. `run-dapr-service.mjs` only exports its path as `COLLAB_ENV_FILE`;
  no inspected source loads the file. The profile's env-file contract is not
  self-executing.
- `.env.example` documents ports, service URLs, and `OPENAI_API_KEY`, but not
  `CHAT_GATEWAY_TEST_RUNTIME`, deterministic routing knowledge, workspace root,
  execution surface/driver, or the planned gate mode. This is a discoverability
  gap, while the planned gate variable's absence is expected pre-implementation.
- The WebSocket unit test delegates directly to `ChatGateway` methods; it is
  not a real Socket.IO transport test. Manual transport passed, so this is a
  coverage/reproducibility gap rather than a runtime defect.
- `CHAT_GATEWAY_TEST_RUNTIME=1` has no inspected production-environment guard.
  It must remain explicitly local/test and become startup-invalid in production.
- Internal interruption projection exists, but agent-runtime interruption
  evidence is not yet wired into the base handoff or proven in emitted events.
  This is the planned projection boundary gap for Phase 2C.
- Gate enforcement configuration, validated default/enforced selection,
  development-open campaign mapping, and rollback are absent. This is selected
  Track A work and the reason formal G0B remains deferred.

## Concrete G0B Validation Matrix

| Check                           | Reproduction contract                                                                                                                                        | Observed result                                                                  | Classification                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------- |
| Toolchain                       | `source "$HOME/.nvm/nvm.sh"; nvm use 22; node --version; npm --version`                                                                                      | `v22.23.1`, `10.9.8`                                                             | Pass                               |
| Lockfile bootstrap              | Pinned toolchain, then `npm ci`                                                                                                                              | 687 packages installed; exit 0                                                   | Pass                               |
| Build                           | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build`                                                                                     | Exit 0                                                                           | Pass                               |
| Typecheck                       | Run after build: `... run typecheck`                                                                                                                         | Exit 0                                                                           | Pass with required order           |
| Focused tests                   | CLI parser/runner, gateway delegation, provider composition, interruption, prepared-flow tests                                                               | 31 focused tests passed across 6 files                                           | Pass                               |
| Full gateway tests              | `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`                                                                                      | 256 files, 648 tests passed                                                      | Pass                               |
| Process health                  | `CHAT_PORT=43101 CHAT_GATEWAY_TEST_RUNTIME=1 COLLAB_ROUTING_KNOWLEDGE_PROVIDER=none node .../dist/main.js`; `curl http://127.0.0.1:43101/health`             | `{"ok":true,"service":"chat-gateway"}`                                           | Pass                               |
| CLI help                        | `npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --help`                                                                             | Exit 0; help rendered                                                            | Pass with stale-path defect        |
| Deterministic CLI prompt        | Test runtime, routing provider `none`, explicit workspace/provider/model, controlled team-settings HTTP stub                                                 | Final `chat_reply` from `test-runtime-model`; exit 0                             | Pass with declared sibling stub    |
| Socket connection               | `socket.io-client` WebSocket transport to `http://127.0.0.1:43101/chat`                                                                                      | `connected` received                                                             | Pass                               |
| WebSocket same-run              | Emit `send_chat_prompt` with request ref `g0b-socket-request`; require `orchestrator_run_started.requestRefId` and final `chat_reply.requestRef.id` to match | Run `orch-ms2mw6g7-n6exv`; both refs matched; deterministic final reply received | Pass                               |
| Infra profile alone             | `runtime-start.json` chat service contract                                                                                                                   | Health can start after build, but prompt dependency/env are incomplete           | Defer profile readiness            |
| E2E typecheck                   | `npm --prefix e2e run typecheck` after gateway-only build                                                                                                    | Missing team-collaboration declarations                                          | Environment/build-order limitation |
| Live chat E2E                   | Opt-in MCP-backed `test:chat-runtime`                                                                                                                        | Not used as G0B evidence because full supporting stack was not controlled        | Not run; no defect claim           |
| Default/enforced start          | Planned `COLLAB_GATE_ENFORCEMENT_MODE` unset/enforced                                                                                                        | No mapping exists                                                                | Pending Track A                    |
| Development-open start/rollback | Scoped campaign activation, production rejection, restart/config rollback                                                                                    | No mapping exists                                                                | Pending Track A; formal G0B defer  |

The deterministic CLI evidence already materialized by the run is
`tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/02-cli-evidence.json`.
The shared run summary is
`tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/03-developer-ready-baseline.md`.

## Accepted Phase 1 Recommendation

Accept only the plan's bounded Phase 1 support-lane change:

- keep the gateway unchanged in Phase 1;
- add explicit enforcement mode and original/effective/would-block reporting
  only to harness support owners;
- preserve current default outputs, P1-P4 evidence states, and report-only
  ownership;
- do not let a Python support tool grant product runtime capability.

Before claiming formal G0B pass, open a bounded Track A developer-readiness
closure packet for the stale CLI path, deterministic sibling stub/dependency,
source-managed socket smoke, and honest infra/env contract. Defer gateway
process-config mapping and internal original/effective projection to Phase 2C,
after Phase 2A/2B owner contracts stabilize.

## Stop Conditions

Stop the next slice if:

- conversation route meaning, runtime grant/tool policy, or public socket owner
  is uncertain;
- gateway code must recalculate an owner decision;
- environment access moves into gateway domain/application code;
- a neutral `shared/gate-contracts` warehouse appears necessary;
- existing Socket.IO event names or payloads would change without a selected
  public-contract gate;
- `development_open` becomes default, is accepted in production, or can widen
  the hard safety floor;
- deterministic smoke needs real credentials, production network, or
  undeclared sibling state;
- test runtime can be selected in production;
- unknown/stale config does not fail closed;
- missing build outputs or services are relabeled as product permission;
- a Phase 0 finding is used to authorize a P1-P4 edit.

## Residual Risk

- The manual real-socket proof is not yet source-managed and can drift.
- The deterministic test adapter proves gateway flow, not real provider SDK/CLI
  authentication, timeout, streaming, or recovery.
- The runtime-start Dapr profile and the live E2E profile are broader,
  differently bootstrapped surfaces; neither was proven as a one-command fresh
  checkout path.
- The team-settings stub is a necessary controlled dependency today but is not
  documented or packaged as a maintained smoke fixture.
- Current interruption evidence shows the internal projection shape, not an
  end-to-end original/effective/would-block trace.
- Existing npm audit findings remain untriaged in this review lane.
- Until production rejection is implemented, accidental test-runtime or future
  development-open configuration remains a startup-hardening risk.

## No Product Edits

This review changed no product source, plan document, root configuration, infra
profile, public contract, dependency manifest, or E2E source. The only authored
artifact is this assigned finding packet.
