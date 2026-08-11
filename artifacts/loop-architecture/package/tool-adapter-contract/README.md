# Tool Adapter And Procedural Extension Contract

## Purpose

This package defines the provider-neutral manifest used to bind an external
tool adapter or a necessary procedural extension into a loop. The manifest
describes capabilities and boundaries; it never grants an assignment authority
or activates an external effect.

## Files

- `schemas/tool-adapter-manifest.schema.json`: adapter and extension shape;
- `examples/orchestration-adapter.example.json`: report-only example;
- `scripts/check_tool_adapter_manifest.py`: deterministic boundary checker;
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

## Check

```sh
python3 artifacts/loop-architecture/package/tool-adapter-contract/scripts/check_tool_adapter_manifest.py \
  --input artifacts/loop-architecture/package/tool-adapter-contract/examples/orchestration-adapter.example.json
```
