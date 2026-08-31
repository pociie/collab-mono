---
name: external-tool-surface-management
description: Use when agent engineering must select, document, refresh, compare, or bind an externally owned CLI, API, MCP, connected-app, or provider guide without copying provider manuals into common contracts or treating tool availability as project authority.
---

# External Tool Surface Management

Produce portable readiness evidence for one bounded consumer objective.

## Workflow

1. Resolve the six-mode route and separate consumer-side tool use from product
   implementation. Stop if that distinction is unresolved.
2. Freeze the required capability, effect intent, exact-target rule, risk,
   authority ceiling, output contract and non-scope before selecting a tool.
3. Load the project owner policy and reusable tool profile. Load only the
   selected provider's current official or version-matched owner guide.
4. Compare owner semantics with a dated installed observation when the result
   depends on the environment. Preserve revision conflicts and unknowns.
5. Select the smallest surface and capability set. Treat visibility as
   capability evidence only; obtain authority, phase and effect admission from
   their separate owners.
6. Compose `external-tool-context/v1` and, when an operation is being designed,
   reference a reviewed adapter manifest or operation binding. Keep mutable
   locators and raw receipts outside tracked artifacts.
7. Validate the portable record and return an
   `external-tool-surface-readiness-report`. State limitations, invalidation
   triggers, validation owner and `authorityEffect: none`.

## Fail Closed

- Do not infer permission, assignment, acceptance or settlement from a command,
  tool, connector, plugin or success response.
- Do not invent a tool ID when the current context schema lacks one. Record a
  migration gap instead.
- Do not copy a provider manual into this skill or a common contract. Retain a
  stable locator, observation date and bounded compatibility note.
- Do not store prompt bodies, transcripts, private reasoning, credentials, raw
  provider output, absolute paths, terminal/session handles or approval data.
- Stop on missing project authority, required stale evidence, capability gaps,
  target ambiguity, unresolved owner-source conflict or uncertain effect.

## References

Read [Owner Surface Protocol](references/owner-surface-protocol.md) for the
source and document convention. Compose against the project
[Agent Engineering External Tool Surfaces](../../../../../docs/reference/operations/agent-engineering-external-tool-surfaces.md)
reference, [Tool Capability Resolution Governance](../../../../agent-loop/execution-preparation/tool-capability-resolution/governance.md),
[Tool Adapter Contract](../../../../agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/contract.md),
and [Prompt Engineering Contract](../../../../agent-loop/execution-preparation/prompt-assistance/README.md).

## Reporting

Return objective and route refs, selected tool/surface/capabilities, effect and
authority ceiling, evidence sources and revisions, freshness, target policy,
adapter/binding refs, gaps, unknowns, decision, validation and promotion
boundary. Do not return executable runtime instructions.
