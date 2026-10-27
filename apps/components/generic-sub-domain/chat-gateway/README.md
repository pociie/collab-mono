# Chat Gateway

## Boundary

- Package: `@collab/app-chat-gateway`
- Boundary key: `app-chat-gateway`
- Source path: `apps/components/generic-sub-domain/chat-gateway`
- Governance role: `runtime-app`
- Shape: `runtime-app`

This module owns the runtime gateway that exposes conversation and agent-runtime
capabilities through WebSocket, CLI, RSC, and local NestJS composition.

## Responsibilities

- Start the chat gateway process and health endpoint.
- Bind WebSocket, CLI, CQRS, RSC, and local runtime adapters to conversation and
  agent-runtime use cases.
- Compose prompt submission, routing knowledge, workflow support, runtime
  sessions, workspace approval, and client projection providers.
- Provide local evidence CLIs for prompt and socket parity workflows.
- Keep runtime wiring close to the gateway without moving core conversation or
  agent logic into this package.
- Authenticate browser WebSocket handshakes through Admin session discovery,
  revalidate each event, and carry protected Admin/Board calls through a
  request-scoped on-behalf-of context.

## Does Not Own

- Conversation domain policy, route expectations, or chat session aggregate
  ownership.
- Agent runtime domain policy, model driver contracts, or execution quality
  rules.
- Workspace document, mission, goal, team, report, or provenance ownership.
- Public package exports for reusable domain contracts.

## Provided Collaborations

- Runtime Adapter: WebSocket gateway, CLI runners, RSC composition, CQRS
  handlers, and NestJS module wiring.
- Composition Bundle: provider sets that assemble conversation, runtime,
  workspace approval, and prompt-run capabilities for this process.
- Event Subscriber: command/event handlers used by the local CQRS runtime.

## Consumed Collaborations

- Inbound Port: conversation and agent-runtime use-case contracts.
- Read Model: conversation, workspace, and agent-runtime projections needed to
  render or route chat work.
- Runtime Adapter: NestJS, Socket.IO, Dapr, RSC, and local process environment.

## Public Surfaces

This package has no public `exports` map. Treat it as a runtime app entrypoint,
not as a reusable library contract.

### Model reasoning summary stream

`/chat` publishes `chat_reasoning_delta` only for a provider-originated
`reasoning_summary_delta`. Every payload identifies `source: "model"` and
`format: "summary_delta"`; browser clients reject untagged or non-model values.
The stream is a provider-safe reasoning summary, not raw private chain-of-thought.

Runtime routing, planning, tool, validation, and output progress remain typed
`run_trace_event` evidence. The web client may place those observed events under
the same reasoning UI as an execution path, but the Gateway does not convert
static progress narration or deterministic lifecycle text into model reasoning.

### Effective operating-shape gate and private shadow

Prompt opening first converts either the closed browser `executionShape` contract or the
Conversation-owned typed route contract into Agent Runtime's deterministic operating-shape
input. Resolved `communication`, `investigation`, and `single_task` selections may continue to
the existing workspace, model, capability, approval, and effect gates. An unresolved selection
stops before runtime/model preparation. The selection has authority effect `none`; Conversation
topology and prompt wording do not promote it to `loop`, `orchestration`, or `session_control`.

The existing composition-private shadow remains a separate report-only comparison. Trusted
mode, workstream, and capability inputs are empty by default. The shadow projects workspace as
`not_requested`, `unavailable`, or `present_untrusted` without resolving positive authority,
and its bounded value-free records have no Socket, CLI, RSC, trace, status, or React publisher.
It does not replace or supply evidence to the effective operating-shape gate.

The composition-private `COLLAB_PROMPT_RUN_SHADOW_MODE` process setting is the one-step
rollback switch. An absent setting or the exact value `enabled` selects the real private
observer (the rollout default). The exact value `disabled` selects a frozen no-op observer;
any other value also fails closed to that no-op. This setting is not a public prompt, CLI,
Socket, or RSC field and changes no effective route or public payload.

Runtime confidence is observation data, not a model-execution admission gate. A score below its
configured threshold, including a confidence policy suggestion to request approval, does not
suppress a reply-only model call. `context_required` is opened only when preparation identifies
a concrete user-owned requirement gap; technical discovery gaps remain with the runtime owner.
Tool use and workspace or external effects still pass through their independent capability,
guardrail, approval, and effect gates.

### Private runtime-context disclosure shadow

Route preparation can run a separate composition-private, report-only shadow
that discovers bounded agent, skill, MCP, and loop descriptors from the
requested workspace. A model proposes disclosure candidates from those
sanitized descriptors, and Agent Runtime applies deterministic admission
budgets before the Gateway emits a sanitized `context_assembly` trace. The
trace contains aggregate counts, digests, selector mode, rejection categories,
and the fixed authority effect `none`; it contains no capability bodies,
repository paths, MCP commands, arguments, environment values, or secrets.

`COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW` is disabled by default. Only the
exact values `1` and `true` enable it; removing the setting or assigning any
other value is the one-step rollback. When disabled, the observer performs no
repository scan, model call, or trace emission. When enabled, it remains
non-blocking and cannot change prompt content, manifests, routing, model or
provider selection, tools, MCP execution, runtime claims, or public Socket,
CLI, and RSC payloads.

This shadow is limited to one round, eight candidates, four admitted items, two
planned bodies, and 2,000 estimated context tokens. It currently records body
admission intent only; body materialization, sufficiency re-evaluation, and an
effective rollout require a later readiness gate.

## Structure Notes

Gateway code may wire concrete adapters, but domain rules should remain in the
core-domain packages. If another module needs a reusable contract, export it
from the owning feature or service package instead of deep-importing gateway
files.

Browser sockets accept only exact `COLLAB_TRUSTED_ORIGINS` values and the
`collab_session` Cookie header. Originless clients are not classified in this
slice and therefore fail closed. Process-global status, inspection,
cancellation, approval, coordination, negotiation, routing settlement, and
session search remain unavailable until their records carry a verifiable
principal/team owner.

Protected service reads require exactly two least-privilege records in
`COLLAB_CHAT_SERVICE_IDENTITIES_JSON`: one `admin` identity with only
`team:read`, and one `board` identity with only `workspace:read`. Their IDs and
tokens must exactly match records installed in Admin's
`COLLAB_ADMIN_SERVICE_IDENTITIES_JSON` and Board's
`COLLAB_BOARD_SERVICE_IDENTITIES_JSON`. Missing, duplicate, ambiguous, short,
or over-privileged configuration prevents startup; the gateway never falls
back to a browser cookie or a previous socket's authority. CLI execution is
explicitly disabled until a dedicated OBO acquisition contract exists.

Personal model-setting reads use the same protected Admin service identity and
principal projection. Model credentials remain write-only and are never
returned to the Gateway, conversation state, tool settings, or launch policy.

## Validation

### Fresh checkout and deterministic developer-ready smoke

Use the repository-pinned Node 22/npm 10 toolchain. A fresh checkout must
install from the root lockfile and build before typechecking or running the
smoke because the gateway consumes referenced package build outputs:

```sh
npm ci
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

`developer-ready-smoke` uses only Node built-ins and the already-built package.
It allocates ephemeral ports on `127.0.0.1`, starts an in-process Team settings
HTTP stub, starts the gateway, checks `/health`, runs a deterministic CLI
prompt, and completes a real Engine.IO/Socket.IO WebSocket handshake and
`send_chat_prompt`/`chat_reply` exchange on `/chat`. It verifies request-ref
continuity and closes the WebSocket, gateway child process, and Team stub on
success or failure. It does not contact a provider, LightRAG, Dapr, MCP, or any
non-loopback service.

One explicit `mkdtemp` directory is the child-process working directory,
`INIT_CWD`, `COLLAB_ROOT`, CLI `--workspace`, and Socket.IO `workspacePath`.
Only the built entrypoint locations use the package source path.

The smoke supplies this deterministic process contract:

| Setting                             | Smoke value and purpose                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `CHAT_PORT`                         | An ephemeral loopback gateway port.                                                                     |
| `TEAM_SERVICE_URL`                  | The ephemeral loopback Team settings stub.                                                              |
| `COLLAB_ROOT`                       | The exact isolated temporary root also used for CLI and socket workspaces, then removed during cleanup. |
| `COLLAB_ROUTING_KNOWLEDGE_PROVIDER` | `none`, so no LightRAG service is required.                                                             |
| `COLLAB_AGENT_EXECUTION_DRIVER`     | `unified`, selecting the package runtime-driver path.                                                   |
| `COLLAB_AGENT_EXECUTION_SURFACE`    | `local_cli`, the deterministic local surface.                                                           |
| `CHAT_GATEWAY_TEST_RUNTIME`         | `1`, enabling the credential-free deterministic model only for this smoke.                              |
| `NODE_ENV`                          | `test`, required by the production guard.                                                               |

`npm run live-codex-chat-canary` is the explicit provider-backed check. It
requires `COLLAB_LIVE_CODEX_CANARY=1` plus two runtime-only direct prompts in
`COLLAB_LIVE_CODEX_CANARY_DIRECT_PROMPT_1/2`, and a runtime-only Markdown
prompt/title in `COLLAB_LIVE_CODEX_CANARY_DOCUMENT_PROMPT` and
`COLLAB_LIVE_CODEX_CANARY_DOCUMENT_TITLE`. Prompt and reply bodies are neither
printed nor written by the canary. Its output contains only assertion flags,
counts, durations, provider/model identifiers, and cleanup status.
The first direct request also carries a blocked Mission/Goal execution context
and verifies that non-executable companion work does not suppress the primary
model reply.

### Local Codex CLI runtime

`npm run start` and `npm run serve` both ask Node to load the repository-root
`.env` when it exists. Values already supplied by the operator environment
remain authoritative. This makes the root `serve:chat` and Dapr `start:chat`
paths consume one explicit local configuration path instead of depending on
ambient shell state.

The unified runtime driver is the default. Set `COLLAB_AGENT_EXECUTION_DRIVER=legacy` only for
an explicit legacy run; a selected unified driver never falls back to the legacy
`generateAgentReply` path after driver creation or attestation failure.

Codex CLI is disabled unless `COLLAB_CODEX_CLI_ENABLED=1`. The runtime attests the exact
`codex-cli 0.164.0` output before use. The Gateway uses an explicitly configured `CODEX_HOME`,
or the standard user `.codex` directory when the variable is absent, only when the selected
path already exists as a directory. It adds that directory only as a read-only sandbox root
and mount; it is never selected as the process working directory. Workspaceless runs use the
server-owned `<COLLAB_ROOT>/.collab/runtime/tmp` directory, and the Gateway creates the required
artifact, session, runtime, and temporary directories before launch.

The browser `contract:markdown-document-draft` route uses Agent Runtime's
validated bounded model-step executor with at most three candidates. Gateway
code validates a non-empty Markdown body, rejects fences, YAML frontmatter,
conversational wrappers, and follow-up questions, and requires the requested
title. Rejected candidates and findings are supplied only to the next private
model input; only an accepted candidate is published to the chat client. Other
text response contracts remain single-step. This is not a provider-native
thread or Codex app-server session, and it grants no workspace mutation,
browser fetch, or web-search authority.

Before handoff, the Gateway projects the authenticated request into the scoped
agent hierarchy: a fixed framework reference, a SHA-256-derived opaque team
reference, an identity-free personal-template reference, and a private
request-scoped individual assignment. Only selected-model policy, bounded
capability/effect identifiers, instruction references, retention, and turn
limits cross into Agent Runtime. User IDs, raw prompt bodies, private profile
instructions, model output, and reasoning do not enter Mastra Workflow input or
RequestContext. Conversation remains the route/scope owner, Agent Runtime owns
the validated `while` loop and configuration invariants, and Mastra delegates
one already-authorized driver step at a time.

When `CHAT_GATEWAY_TEST_RUNTIME` is omitted, server and CLI behavior is
unchanged. `CHAT_GATEWAY_TEST_RUNTIME=1` is rejected when
`NODE_ENV=production` before the server starts or the CLI constructs a prompt
application context. The test runtime server binds to `127.0.0.1`; it is
development evidence only and does not grant gate, provider, tool, or runtime
authority.

CLI help and prompt examples use the current package path:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- --help
npm --prefix apps/components/generic-sub-domain/chat-gateway run cli -- \
  --content "질문" --workspace . --json
```

### Package checks

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm run fitness:module-docs
```
