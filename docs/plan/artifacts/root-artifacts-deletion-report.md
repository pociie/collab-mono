# Root Artifacts Deletion Report

## Purpose

This report records the execution decisions used to remove the root
`artifacts/` directory.

It complements [Root Artifacts Deletion Plan](./root-artifacts-deletion-plan.md)
and records what was converted, superseded, redirected, or removed.

## Deletion Summary

Root `artifacts/` is removed as a live repository surface.

Current canonical surfaces are:

| Former Purpose                       | Current Surface                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------ |
| Agent skill guidance                 | `resources/artifacts/agents/agent-operation/`                                        |
| Code skill guidance                  | `resources/artifacts/agents/engineering/` and `resources/artifacts/agents/refactor/` |
| Design skill guidance                | `resources/artifacts/agent-loop/design/`                                             |
| MCP server source                    | `apps/agent/collab-agent-mcp/`                                                       |
| LightRAG planning corpus and storage | `resources/plan/rag/lightrag/`                                                       |
| Design-editor runtime evidence       | `.collab.artifact/tools/design-editor/`                                              |
| Migration/deletion records           | `resources/plan/artifacts/`                                                          |

## Routing Map Decision

Former file: `artifacts/routing_map.md`.

Decision: superseded, not copied.

Rationale:

- The routing map encoded a broad skill catalog and goal-to-skill mapping.
- Current loop routing is governed by:
  - [Pre-Route Workflow Resolution](../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
  - [Agent Composition Governance](../../../artifacts/loop-architecture/core/agent-composition-governance.md)
  - [Agent Operation Governance Structure](../../../artifacts/agents/agent-operation/agent-operation-governance-structure.md)
- Keeping the old routing map would create a second routing authority outside
  the loop registry and role profile model.
- Useful routing behavior is now expressed through local loop packages,
  registry entries, role profiles, and active plan documents.

## Skill Bundle Decisions

Former agent and code skill bundles were not moved verbatim. Their reusable
behavior was converted into local loop packages:

- `context-engineering`, `planning-and-task-breakdown`, and
  `incremental-implementation` are represented under
  `resources/artifacts/agents/agent-operation/`.
- `source-driven-development`, `deprecation-and-migration`, and
  `code-review-and-quality` are represented under
  `resources/artifacts/agents/engineering/`.
- Design-source and design-review guidance selected from former design bundles
  is represented under `resources/artifacts/agent-loop/design/`.

Unconverted skill bundles are removed from current operation. They may be
reintroduced only through a future loop package with a named owner, context
boundary, and validation contract.

## Support Directory Decisions

Former cache, marketplace, and design backup directories are removed with root
`artifacts/`.

They are not promoted into common loop architecture because they are cache,
mirror, or backup material rather than stable package contracts.

## Live Reference Redirects

Runtime and script references were redirected away from root `artifacts/`:

- MCP build and server paths now use `apps/agent/collab-agent-mcp/`.
- LightRAG script defaults now use `resources/plan/rag/lightrag/`.
- Agent runtime local skill refs now use canonical `resources/artifacts/`
  package skill paths.

## Validation Evidence

Deletion validation completed with these checks:

```sh
test ! -e artifacts
rg "artifacts/skills|artifacts/routing_map\\.md|\\]\\([^)]*artifacts/" resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
```

Additional runtime-reference check:

```sh
rg "artifacts/(mcp|rag|routing_map|skills)" package.json scripts apps --line-number
```

This command should return no live runtime references.

## Validation Limitation

The MCP build was also attempted after redirecting MCP paths:

```sh
npm --prefix apps/agent/collab-agent-mcp run build
```

It did not pass because the current worktree's broader workspace relocation has
stale package links and TypeScript base config paths outside the root artifacts
deletion scope. Evidence:

- `@collab/app-tool-runtime` resolves through an old workspace link.
- `npm --prefix apps/components/supporting-domain/tool-runtime run build` fails
  because `apps/tsconfig.base.json` is missing.

This is a bounded follow-up for the project-structure reorganization. It does
not reintroduce a root `artifacts/` dependency.
