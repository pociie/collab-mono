# Tool Surface Doctor

Private, report-only engineering CLI for external-tool qualification. It keeps
provider mechanics behind adapters and exposes no package API.

## Commands

```sh
npm --prefix apps/tools/tool-surface-doctor run build

node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js capabilities --json

node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js evaluate \
  --input artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/orca-orchestration-qualification.failed.example.json \
  --json

node apps/tools/tool-surface-doctor/dist/adapters/inbound/cli.js inspect \
  --profile orca-codex \
  --json
```

`evaluate` applies the provider-neutral qualification policy. `inspect` runs a
closed read-only Orca/Codex command allowlist and returns only sanitized
version, availability, capability-name, and count observations. It never sends
terminal input, creates or stops workers, mutates MCP configuration, changes
Git, or grants any authority.

The durable documentation convention is
[`docs/reference/operations/tool-adapter-qualification.md`](../../../docs/reference/operations/tool-adapter-qualification.md).
The machine contract and failed Orca fixture remain under the
`tool-adapter-contract` package rather than being duplicated here.
