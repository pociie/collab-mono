# GitHub Capability Route

## Knowledge Identity

- Knowledge ID: `knowledge:tool:github`
- Knowledge type: `system`
- Status: `superseded`
- Scope: `compatibility route for hosted source-collaboration operations`
- Owners: `Artifact Plugin portfolio`
- Tags: `GitHub, Plugin, compatibility`
- Last reviewed: `2026-09-04`
- Review cadence: `on Plugin package move or route breakage`
- Content revision: `external capability ownership moved to tooling/source-collaboration 0.1.0`

## Summary

This page preserves the former Knowledge ID only. Canonical GitHub capability
guidance and rubric are owned by
[Source Collaboration](../../plugins/tooling/source-collaboration/README.md).

## Scope And Applicability

Use only for legacy-reference migration; new work discovers the Plugin first.

## Knowledge Claims

| Claim ID | Kind | Statement | Confidence | Source refs |
| --- | --- | --- | --- | --- |
| `claim:github-route:owner` | fact | Canonical GitHub capability ownership is package-local to `tooling/source-collaboration`. | high | `source:github-route:plugin` |

## Sources And Provenance

| Source ID | Authority | Locator | Revision or observation | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:github-route:plugin` | owner-document | [Artifact Plugin descriptor](../../plugins/tooling/source-collaboration/artifact-plugin.json) | package 0.1.0 | `claim:github-route:owner` | Selection grants no provider effect or acceptance. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Artifact Plugin governance`
- Method: `package-local ownership and compatibility-link check`
- Residual uncertainty: `older consumers may still use the superseded ID`

## Relationships

- `tooling/source-collaboration`

## Retrieval Cues

`legacy knowledge:tool:github`, `GitHub capability profile migration`.

## Unknowns And Conflicts

No provider semantics are maintained here.

## Invalidation And Refresh

Refresh only when the target Plugin identity or path changes.

## Non-Authority Boundary

This route authorizes no GitHub operation.

## Change History

- 2026-09-04: Replaced duplicated provider content with a Plugin route.
