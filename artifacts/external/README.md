# External Artifacts

## Purpose

`artifacts/external/**` contains source-managed, sanitized, versioned artifacts
for providers and external domains consumed by reusable Loops and high-level
Workflows.

An external artifact may describe provider capabilities, public Tool/API/CLI
surfaces, MCP surfaces, compatibility, limitations, prices, and refresh rules.
It does not contain credentials, mutable provider state, raw responses,
runtime handles, effect attempts, or replayable authority.

## Standard Shape

```text
artifacts/external/<external-domain>/<artifact-name>/
  external-artifact.json
  <versioned fact files>
  references/                 optional sanitized owner references
```

The manifest conforms to the
[External Artifact Contract](spec/contract.md).
Provider-neutral intent, ports, effects, normalized results, and failure
semantics remain in Loop Architecture. Exact provider facts live here.
Runtime adapters live in their owning source module, and version-aware
operating procedures live in Skills.

## Composition Boundary

A high-level Workflow may bind an external artifact only through a declared
application port and qualification reference. Registration and qualification
remain evidence-only; they do not install a Tool, connect MCP, select a model,
grant permission, activate a Loop, or authorize an external effect.

When declarative facts are insufficient:

- use a Skill for a bounded repeatable procedure;
- use a Tool for deterministic transformation or validation;
- use an MCP binding for a discoverable multi-consumer remote capability;
- keep exact mutable locators, authentication, and effect state in the local
  execution envelope.

## Current External Domains

- `model-provider/`: model capability, compatibility, limit, and price
  snapshots consumed through Agent Runtime adapters.
