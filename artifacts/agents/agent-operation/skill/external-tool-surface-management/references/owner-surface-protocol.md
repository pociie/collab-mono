# Owner Surface Protocol

## Purpose

Use this protocol to acquire exact externally owned tool information through a
qualified Artifact Plugin without turning provider details into common
framework policy or a copied manual.

## Source Record

For each selected surface record:

| Field | Meaning |
| --- | --- |
| `pluginId` | exact task-relative Artifact Plugin package |
| `provider` and `surface` | CLI, API, MCP, connected app or local binary |
| `capability` | provider-neutral capability required by the consumer |
| `profileRef` | exact package-local external-surface profile section |
| `ownerSourceRef` | exact runtime official or version-matched evidence locator |
| `ownerRevision` | advertised revision, installed version or `unknown` |
| `observedAt` | timestamp for the actual observation |
| `inputOutputErrorContract` | schemas/fields and documented failures, by reference |
| `projectPolicyRef` | separate authority, target and effect rule |
| `freshness` | current, stale or unknown plus invalidation triggers |
| `limitations` | conflicts, missing guarantees and unsupported inferences |

Never combine CLI, plugin, connector, server and API revisions into one
version unless the owner explicitly publishes that compatibility guarantee.

## Retrieval Procedure

1. Discover candidates from `artifacts/plugins/*/*/plugin.md` front matter.
2. Read only plausible descriptors and require the selected external-surface
   capability's `ref` and `ownerRef` to remain inside that package.
3. Follow the package Skill and relevant profile section. Use its provider
   discovery command or current official locator at runtime when freshness is
   material.
4. Record only the Plugin ID, profile revision, sanitized capability evidence,
   and unresolved gaps. Authentication, mutable connections, absolute paths,
   sessions, and raw provider output stay local.
5. Apply the package rubric, then run Tool Capability Resolution and effect
   admission separately.

Current domain packages are `tooling/workspace-agent-operations` for Orca and
Codex, `tooling/source-collaboration` for Git and GitHub, and
`tooling/container-build-delivery` for Docker, BuildKit, Buildx, and Bake.

## Compatibility Decision

Return one of:

- `ready`: all required capability and freshness evidence is present;
- `ready_with_limitations`: non-blocking gaps are owned and bounded;
- `ask_human`: project authority or a material tradeoff is unresolved;
- `blocked`: a required capability, target, source or safety boundary is
  absent.

On version mismatch, prefer version-matched owner evidence plus current
observation for exact provider semantics, preserve package-profile drift, and
open a Plugin lifecycle improvement through its owner. Do not silently rewrite
the profile during unrelated work.
