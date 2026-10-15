# Container Build Capability Route

## Knowledge Identity

- Knowledge ID: `knowledge:tool:docker-buildkit-buildx-bake`
- Knowledge type: `system`
- Status: `superseded`
- Scope: `compatibility route for container build and delivery operations`
- Owners: `Artifact Plugin portfolio`
- Tags: `Docker, BuildKit, Buildx, Bake, Plugin, compatibility`
- Last reviewed: `2026-09-04`
- Review cadence: `on Plugin package move or route breakage`
- Content revision: `external capability ownership moved to tooling/container-build-delivery 0.1.0`

## Summary

This page preserves the former Knowledge ID only. Canonical provider guidance
and rubric are owned by
[Container Build Delivery](../../plugins/tooling/container-build-delivery/README.md).

## Scope And Applicability

Use only for legacy-reference migration; new work discovers the Plugin first.

## Knowledge Claims

| Claim ID | Kind | Statement | Confidence | Source refs |
| --- | --- | --- | --- | --- |
| `claim:container-route:owner` | fact | Canonical Docker/BuildKit capability ownership is package-local to `tooling/container-build-delivery`. | high | `source:container-route:plugin` |

## Sources And Provenance

| Source ID | Authority | Locator | Revision or observation | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:container-route:plugin` | owner-document | [Artifact Plugin descriptor](../../plugins/tooling/container-build-delivery/artifact-plugin.json) | package 0.1.0 | `claim:container-route:owner` | Selection grants no build, publication, or acceptance effect. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Artifact Plugin governance`
- Method: `package-local ownership and compatibility-link check`
- Residual uncertainty: `older consumers may still use the superseded ID`

## Relationships

- `tooling/container-build-delivery`

## Retrieval Cues

`legacy knowledge:tool:docker-buildkit-buildx-bake`, `container capability migration`.

## Unknowns And Conflicts

No provider semantics are maintained here.

## Invalidation And Refresh

Refresh only when the target Plugin identity or path changes.

## Non-Authority Boundary

This route authorizes no Docker, BuildKit, Buildx, or Bake operation.

## Change History

- 2026-09-04: Replaced duplicated provider content with a Plugin route.
