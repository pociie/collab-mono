# collab-agent MCP

`collab-agent` is a local MCP server that exposes Collab application capabilities
to external agents. It is an inbound adapter: tools call existing Collab service
APIs and do not write directly to storage, React state, or plugin internals.

The MCP server is a development and external-agent harness. Product behavior must
not depend on MCP internals. When a tool needs new behavior, add the feature/use
case or service API first, then keep the MCP tool as a thin caller.

## Build

```bash
npm run build
```

## Run

```bash
node dist/server.js
```

Recommended environment:

```bash
COLLAB_USER_ID=test.collab
COLLAB_TEAM_ID=product
COLLAB_TEAM_API=http://127.0.0.1:3003
COLLAB_WORKSPACE_API=http://127.0.0.1:3002
COLLAB_CHAT_API=http://127.0.0.1:3001
COLLAB_WEB_URL=http://127.0.0.1:5173
COLLAB_ROOT=/path/to/Collab
# Optional colon-separated extra roots for workspace.attachFile:
COLLAB_WORKSPACE_ROOTS=/path/to/Collab:/path/to/notes
```

`COLLAB_USER_ID` may be omitted when the parent process already provides
`ACTIVE_USER_ID`.

### Design Editor image generation

The image adapter currently consumes the following names at its child-process
boundary. They are an internal launch projection, not project-wide `.env`
configuration:

```bash
COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER=openai
COLLAB_DESIGN_EDITOR_IMAGE_MODEL=<explicit-image-model>
OPENAI_API_KEY=<secret>

# Operator-supplied minor currency units; the runtime never guesses current pricing.
COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR=<unit-cost>
COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR=<per-runtime-run-cost-ceiling>
COLLAB_DESIGN_EDITOR_IMAGE_QUOTA=<per-runtime-run-image-ceiling>

# Optional, independently configured vision-quality critic.
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER=openai
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL=<explicit-vision-model>
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR=<logical-evaluation-cost>
COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA=<per-runtime-run-critic-evaluation-ceiling>
COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS=180000
```

The target React launch path reads the user's authenticated model-connection
metadata, combines it with non-secret Design Editor image policy, and asks a
trusted server-side launcher to create a short-lived tool session. The launcher
resolves the credential without returning it to the browser and injects the
values above only into the MCP child for that session. Do not serialize
`OPENAI_API_KEY`, another raw credential, or a resolved child environment into a
tool-settings URL, browser storage, an artifact, diagnostics, or a development
webhook.

The executable owner is `apps/tools/design-editor/`. Mutable local run data is
stored under ignored `.collab/runtime/design-editor/`; sanitized immutable
execution evidence is materialized separately under `.collab/artifacts/**`.

The current subprocess transport deliberately uses a per-session child
environment rather than command-line arguments. Non-secret values could be
represented as arguments, but a credential must not appear in process listings;
keeping one validated projection also prevents the two transports from drifting.

The Design Editor Vite parent does not read these image names or
`OPENAI_API_KEY` from project environment as an implicit launch. A trusted
launcher must pass a validated, tool-session-specific projection explicitly to
`createCollabAgentMcpServerParams`. Direct adapter tests may still construct an
isolated environment fixture, but that test mechanism is not a development
runtime fallback and must not be copied into the root `.env`. A Codex CLI or
ChatGPT-account connection is eligible for text generation only unless its
server-side capability record explicitly includes the OpenAI Images HTTP
operation; CLI authentication alone does not satisfy the image adapter.

The initial paid smoke uses the OpenAI adapter, [`gpt-image-2`](https://developers.openai.com/api/docs/models/gpt-image-2)
as the current recommended model after the authenticated connection confirms
access, generator quota `12`, critic disabled, and timeout `180000`. This is a
manual smoke recommendation, not a repository default; the launcher never
silently replaces the operator's model selection. The repository also does not
guess provider pricing. The operator supplies the current per-candidate
estimate, and the max-cost ceiling must be at least
`12 * per-candidate estimate`. When the critic is enabled in a later smoke, its
capability-confirmed model and estimate are configured independently, its quota
is `12`, and the shared ceiling must cover both reservations.

Metered generation and the optional metered critic are authorized together before
either provider dispatch. The shared max-cost ceiling covers both lines while image
and critic quotas remain independent. The operator-supplied
per-candidate estimate must include reference-image input cost for edit requests. A
missing or insufficient cost/quota gate returns an unavailable operation and makes
no provider request. Runtime-restart recovery reconciles the same run-local
transactional ledger before it terminalizes a stale authorized operation. A
reserved authorization is released idempotently; an authorization already settled
by a prior runtime keeps its recorded consumption. If the matching ledger or
authorization identity cannot be verified, recovery fails closed and does not
rewrite the operation as released.

The full configured candidate ceiling remains reserved until terminalization.
Settlement uses candidate starts observed from each provider dispatch round, not
the planned candidate count. A bounded regeneration of the same candidate is a new
observed unit; duplicate events inside one round are not. Success or failure is
treated as an implicit start for defensive adapter compatibility, while cancellation
before the first candidate settles zero units. A critic evaluation is journaled
after local PNG integrity validation and immediately before its first network
attempt; bounded HTTP retries remain inside that one logical unit.

The OpenAI adapter declares bounded PNG reference-image conditioning only when its
run-artifact resolver is configured. A selected provider image is re-read from the
contained run artifact, and its byte length, SHA-256, MIME type, and PNG dimensions
must match durable lineage before it is sent as `image[]` to `/v1/images/edits`.
Unconditioned candidates continue to use `/v1/images/generations`. See the official
[OpenAI image generation guide](https://developers.openai.com/api/docs/guides/image-generation).

Image prompt wording is owned by Design Editor rather than this provider host.
Design Editor supplies a `design-editor/image-prompt-plan/v1` plan using the
`design-editor/image-concept-prompt/v3` profile. This host verifies the plan identity,
target and direction bindings, candidate count, and every prompt/plan SHA-256 before
dispatch. Older persisted artifacts without the plan continue through the legacy
compiler only as a compatibility fallback.

## MVP tools

Document/dashboard:

- `document.list`
- `document.get`
- `document.create`
- `document.generateDraft`
- `document.extractMissions`
- `dashboard.getOverview`
- `dashboard.assignMission`
- `dashboard.moveMission`

Workspace:

- `workspace.getCurrentContext`
- `workspace.openMission`
- `workspace.getMission`
- `workspace.attachFile`
- `workspace.generateOutput`
- `workspace.submitMission`

Chat prompt harness:

- `chat.prompt`
- `chat.resolveApproval`

`workspace.openMission` calls the workspace service command endpoint. The other
workspace tools intentionally return validated context or route/prompt payloads
when the corresponding service command endpoint does not exist yet.

`chat.prompt` calls the real Chat Gateway Socket.IO prompt path. It collects
reply, trace, run, and approval events so the Workspace Chat prompting flow can
be tested through MCP without duplicating chat business logic inside this
artifact. By default it stops when an approval request is created and returns the
approval id for `chat.resolveApproval`.
Pass `connection: "react_app"` to connect through the React application's
`/socket.io` Vite proxy instead of calling the Chat Gateway URL directly. This
matches the browser app's Socket.IO route while still exercising the same
Chat Gateway business logic. Leave `providerId` and `model` unset when you want
MCP tests to follow the current team/user model settings used by the React app.
Pass them only when the test case intentionally targets a specific provider.

Fast smoke check from the repository root:

```bash
npm run build --workspace @collab/app-chat
cd apps/agent/collab-agent-mcp && npm run build
cd ../../..
npm run smoke:mcp-chat -- \
  --via-react-app \
  --content "docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘."
```
