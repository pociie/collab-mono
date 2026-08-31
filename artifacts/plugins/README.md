# Reusable Artifact Plugins

`artifacts/plugins/**` owns versioned, host-exportable composition of reusable
Skills, deterministic Tools, MCP bindings, and app bindings that already have
native semantic owners elsewhere under `artifacts/**`.

A Plugin is useful when the same compatible capability set must be selected,
validated, distributed, and observed by more than one Loop, Workflow, Agent
package, or Loop Architecture Composition. It is not a central capability
catalog and it does not move the referenced capability's meaning into this
family.

## Responsibility Boundary

| Concern                                             | Native owner                                                               | Plugin contribution                                                         |
| --------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| repeatable procedure and trigger                    | the narrowest owning Loop's `skill/**/SKILL.md`                            | exact Skill ref, version compatibility, and host projection                 |
| deterministic transformation or validation          | the owning Loop, Component, or adapter `scripts/**`/`tools/**`             | exact Tool ref, invocation shape, effect class, and packaging compatibility |
| least-capability Tool selection                     | `artifacts/agent-loop/execution-preparation/tool-capability-resolution/**` | a bounded candidate set only                                                |
| provider facts and MCP trust/auth                   | `artifacts/external/**` and reviewed adapter manifests                     | exact MCP/app refs and host export, never credentials or connection state   |
| functional lifecycle and acceptance                 | the consuming Loop/Workflow/Gate                                           | a reusable capability bundle only                                           |
| runtime install, assignment, permission, and effect | runtime owner and admission contracts                                      | no authority effect                                                         |

Plugin selection therefore means only that one qualified bundle may satisfy a
declared capability concern. It does not mean that every component was loaded,
that a Tool is callable, that a call was admitted, that an invocation
succeeded, or that the resulting outcome was accepted.

## Standard Shape

```text
artifacts/plugins/<domain>/<plugin-id>/
  artifact-plugin.json
  .codex-plugin/plugin.json       # optional validated Codex host projection
  skills/<projection-skill>/      # optional thin host router, not a semantic copy
    SKILL.md
  references/                     # optional projection-only guidance
```

`artifact-plugin.json` is the provider-neutral native descriptor. Host
manifests are projections and must state which capability kinds they actually
expose and which remain reference-only. Arbitrary repository scripts do not
become native Codex Tools merely because a Codex plugin manifest exists.

## Consumption

- Agent Loop v2 units may add `pluginRefs` while retaining their native
  `skillRefs`, Gate bindings, checker bindings, and completion contract.
- Loop Architecture Composition discovers Plugin descriptors as an eighth
  native family and routes qualified candidates through Artifact Reuse
  Resolution.
- Agent profiles and Agency envelopes may narrow a selected Plugin, but they
  still own responsibility and bounded initiative while authority remains a
  separate runtime admission.
- Workflows may pass a Plugin ref as capability context; they do not embed or
  redefine its member Skills and Tools.

The resolution order is:

1. resolve the requirement and native semantic owners;
2. qualify the Plugin descriptor with the Plugin rubric and checker;
3. use Artifact Reuse Resolution to compare compatible reusable candidates;
4. use Tool Capability Resolution for the exact runtime Tool or MCP surface;
5. run independent effect, instruction, authority, acceptance, and settlement
   decisions.

## Quality And Observability

The [Plugin specification](./spec/README.md) defines a non-compensatory rubric.
Mandatory ownership, integrity, effect, trust, privacy, compatibility,
validation, lifecycle, and observability failures cannot be hidden by a
weighted score.

Metrics are observational only. Keep stable, low-cardinality dimensions such
as Plugin id/version, component kind, stage, disposition, failure class, and
host profile. Keep prompts, people, task/run/worktree ids, paths, branches,
commits, and exact digests in access-controlled trace or log evidence rather
than metric attributes.

The structure follows the portable
[Agent Skills specification](https://agentskills.io/specification), the
[Model Context Protocol tool schema](https://modelcontextprotocol.io/specification/2025-11-25/schema),
and the [OpenTelemetry metric data model](https://opentelemetry.io/docs/specs/otel/metrics/data-model/).
MCP connection and annotations remain hints, not authority; authorization and
token handling follow the
[MCP authorization specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization).
