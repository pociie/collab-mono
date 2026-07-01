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
cd artifacts/mcp/collab-agent-mcp && npm run build
cd ../../..
npm run smoke:mcp-chat -- \
  --via-react-app \
  --content "docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘."
```
