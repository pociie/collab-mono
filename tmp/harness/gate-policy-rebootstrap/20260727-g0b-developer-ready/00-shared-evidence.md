# G0B Chat Gateway Developer-Ready Slice — Shared Evidence

## Run Authority

- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Parent finding:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/30-gateway-readiness-finding.md`
- Parent baseline:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/03-developer-ready-baseline.md`
- Campaign: `chat-gateway-gate-rebootstrap-core`
- Track: `Track A`
- Capability: `developer-ready-smoke`
- Environment: `local` and test-only fixtures
- Public contract changes: denied
- External actions: denied
- P1-P4 product features: `not_selected`

This packet selects one package-local developer-readiness slice. It does not
select gate runtime semantics, Conversation/Agent Runtime public signatures,
product features, external providers, remote MCP, credentials, deployment, or
distributed A2A.

## Allowed Paths

- `apps/components/generic-sub-domain/chat-gateway/README.md`
- `apps/components/generic-sub-domain/chat-gateway/package.json`
- `apps/components/generic-sub-domain/chat-gateway/main.ts`
- `apps/components/generic-sub-domain/chat-gateway/cli.ts`
- `apps/components/generic-sub-domain/chat-gateway/scripts/**`
- `apps/components/generic-sub-domain/chat-gateway/composition/**`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/chat-prompt-cli-request.test.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/model/server-ai-clients.ts`
- directly focused new or existing tests under the same package
- this run-local evidence directory

No root package, lockfile, workspace, TypeScript, Turbo, CI, infra profile,
E2E, public socket DTO, Conversation, Agent Runtime, or Harness policy file is
authorized by this slice.

## Exact Required Behavior

1. Correct CLI help to the actual
   `apps/components/generic-sub-domain/chat-gateway` path and add a focused
   assertion.
2. Add a source-managed developer-ready smoke that:
   - allocates loopback-only ephemeral ports;
   - starts a deterministic in-process Team settings HTTP stub;
   - starts the already-built Chat Gateway with
     `CHAT_GATEWAY_TEST_RUNTIME=1`;
   - checks `/health`;
   - executes one deterministic CLI prompt;
   - performs a real Socket.IO protocol connection to `/chat`;
   - sends one prompt and observes the terminal `chat_reply`;
   - checks request-ref continuity;
   - terminates child processes and servers on success or failure.
3. The smoke must not require a real provider, credential, LightRAG, Dapr,
   sibling service, MCP build, package-lock change, or network beyond
   loopback.
4. Reject `CHAT_GATEWAY_TEST_RUNTIME=1` when `NODE_ENV=production`. The guard
   must be pure/injectable enough for a deterministic focused test and must
   apply before a server or CLI prompt can use the test runtime.
5. Document the accepted fresh-checkout order and the deterministic
   `CHAT_PORT`, `TEAM_SERVICE_URL`, `COLLAB_ROOT`,
   `COLLAB_ROUTING_KNOWLEDGE_PROVIDER=none`, runtime driver/surface, test
   runtime, and production-guard contract in the package README.
6. Preserve default behavior when the test runtime flag is absent.

## Compatibility And Safety

- Preserve `/health`, `/chat`, `send_chat_prompt`, `chat_reply`,
  `chat_reply_error`, CLI request shape, and pretty/JSON modes.
- Do not add or change socket event fields.
- Do not embed secrets or enable a real provider.
- Bind stubs and gateway to loopback only.
- Do not make test runtime the default.
- Do not read or write a gate campaign configuration.
- Do not treat smoke success as runtime gate authority or G2 acceptance.
- Do not leave child processes or temporary files after the smoke.

## Validation

Use repository-pinned Node 22/npm 10:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

Also run `git diff --check`. The implementation report must record exact
commands, ports, assertions, cleanup evidence, and residual risk.

## Stop Conditions

Stop and report rather than expanding scope if:

- a package dependency or lockfile change is required;
- a public socket or package export change is required;
- the smoke requires a real credential, provider, MCP build, Dapr, or
  non-loopback network;
- production can still activate the deterministic runtime;
- a process remains alive after a failure;
- the work begins to implement gate configuration or owner policy;
- any P1-P4 feature is pulled into the slice.

