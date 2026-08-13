# Tool Adapter And Procedural Extension Contract

## Purpose

This package defines the provider-neutral manifest used to bind an external
tool adapter or a necessary procedural extension into a loop. The manifest
describes capabilities and boundaries; it never grants an assignment authority
or activates an external effect.

It also defines a portable external-tool context record. That record proves
that a consumer selected current knowledge, observed the chosen CLI/MCP/API
surface, classified gaps and bound safe target references before use. It does
not replace the adapter manifest or the runtime-only execution envelope.

## Files

- `schemas/tool-adapter-manifest.schema.json`: adapter and extension shape;
- `schemas/external-tool-context.schema.json`: task-bound tool-selection,
  evidence, gap, and readiness shape;
- `examples/orchestration-adapter.example.json`: report-only example;
- `examples/external-tool-context.example.json`: Orca, Git, and GitHub
  consumer-context example;
- `examples/external-tool-context.pilot-2026-08-13.json`: sanitized read-only
  pilot bound to one observed Collab-mono candidate;
- `scripts/check_tool_adapter_manifest.py`: deterministic boundary checker;
- `scripts/check_external_tool_context.py`: semantic readiness, evidence,
  target, and privacy checker;
- `../../core/tool-integration-governance.md`: selection and guardrails.

## Resolution

Resolve the requested capability first, then select a compatible adapter in the
composition layer. Bind the selected manifest to the current objective and
assignment revision. Confirm capability, authority, deterministic input,
idempotency, sensitive-content policy, and fallback immediately before use.

The core loop consumes normalized results and typed failures. Provider refs may
be retained as opaque evidence, but provider commands, credentials, mutable
sessions, and raw outputs stay outside the manifest.

## Procedural Extension Gate

`extension.mode: procedural` is valid only with a non-empty justification and
all safety fields. It must wrap a named application port, not bypass one. A
declarative alternative is preferred whenever the operation has a stable,
closed state space and deterministic validation.

The example is `report_only`; it documents a possible Orca binding without
requiring Orca for the common architecture.

Worker-backed orchestration resolves granular capabilities rather than one
aggregate `orchestration_mutate` claim. Placement, instruction submission,
worker-side Task acknowledgement observation, completion send/observation,
Dispatch terminal observation, terminal disposition, and resource
release/result observation are separate capabilities. The report-only Orca
example advertises observation only; it cannot activate placement, stop, or
release effects. A runtime adapter must bind the missing mutating capabilities,
exact installed-version fingerprint, freshness triggers, and typed
`lifecycle_rejected`/`release_rejected` outcomes before a completion probe can
be verified.

## External Tool Context Gate

Before a material external-tool effect, construct
`external-tool-context/v1` from the exact objective and target revision. Every
selected tool declares:

- the reusable knowledge ID and revision;
- the chosen surface and required/observed/missing capabilities;
- owner, official, installed, and project evidence actually consulted;
- freshness and refresh triggers;
- effect intent, exact-target requirement, provider-reread requirement,
  fallback, limitations, gaps, and unknowns.

`ready` and `ready_with_limitations` fail when a required capability is
missing, evidence is stale, a blocking gap/unknown remains, a mutation lacks an
exact target, or an external mutation lacks a provider reread. The portable
record rejects credentials, mutable terminal handles, absolute local paths,
raw provider output, and replayable authority. Those facts belong in a
retention-scoped local execution envelope.

When official documentation is missing, create a gap entry with the searched
evidence, classification, owner, bounded disposition, expiry/refresh trigger,
and blocking decision. Product source is not required merely to consume a
documented public surface.

## Check

```sh
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_tool_adapter_manifest.py \
  --input artifacts/loop-architecture/package/tool-adapter-contract/examples/orchestration-adapter.example.json

python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_external_tool_context.py \
  --input artifacts/loop-architecture/package/tool-adapter-contract/examples/external-tool-context.example.json
```
