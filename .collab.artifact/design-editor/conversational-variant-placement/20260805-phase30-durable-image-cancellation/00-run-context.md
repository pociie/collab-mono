# Phase 30 Run Context

- Scope: converge image cancellation across process boundaries and runtime
  restart without treating an HTTP abort as proof that provider work did not
  finish or incur cost.
- Owners: `apps/agent/collab-agent-mcp/` and
  `apps/tools/design-editor/`.
- Execution mode: `local_coordinator_only`.
- Parallel workers: none; artifact revision, runtime abort, governance
  settlement, and UI projection form one serial consistency boundary.
- Paid provider calls: none. Provider behavior was exercised with bounded test
  adapters.
- Source apply: none.
- Stop condition: never report a remote cancellation as `not-active` merely
  because the receiving process does not own the local `AbortController`.
