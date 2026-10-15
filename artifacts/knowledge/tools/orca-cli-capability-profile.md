# Orca CLI Capability Route

## Knowledge Identity

- Knowledge ID: `knowledge:tool:orca-cli`
- Knowledge type: `system`
- Status: `superseded`
- Scope: `compatibility route for Orca workspace and agent operations`
- Owners: `Artifact Plugin portfolio`
- Tags: `Orca, Plugin, compatibility`
- Last reviewed: `2026-09-04`
- Review cadence: `on Plugin package move or route breakage`
- Content revision: `external capability ownership moved to tooling/workspace-agent-operations 0.1.0`

## Summary

This page preserves the former Knowledge ID only. The canonical Orca profile,
Skill, safety rubric, lifecycle policy, and current observations are owned by
[Workspace Agent Operations](../../plugins/tooling/workspace-agent-operations/README.md).

## Scope And Applicability

Use this record only to migrate an older reference. New work discovers the
Artifact Plugin from its front matter and then runs Tool Capability Resolution.

## Knowledge Claims

| Claim ID | Kind | Statement | Confidence | Source refs |
| --- | --- | --- | --- | --- |
| `claim:orca-route:owner` | fact | Canonical Orca capability ownership is package-local to `tooling/workspace-agent-operations`. | high | `source:orca-route:plugin` |

## Sources And Provenance

| Source ID | Authority | Locator | Revision or observation | Supports | Limitations |
| --- | --- | --- | --- | --- | --- |
| `source:orca-route:plugin` | owner-document | [Artifact Plugin descriptor](../../plugins/tooling/workspace-agent-operations/artifact-plugin.json) | package 0.1.0 | `claim:orca-route:owner` | Selection grants no invocation or authority. |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `Artifact Plugin governance`
- Method: `package-local ownership and compatibility-link check`
- Residual uncertainty: `older consumers may still use the superseded ID`

## Relationships

- `tooling/workspace-agent-operations`

## Retrieval Cues

`legacy knowledge:tool:orca-cli`, `Orca capability profile migration`.

## Unknowns And Conflicts

No provider semantics are maintained here.

## Invalidation And Refresh

Refresh only when the target Plugin identity or path changes.

## Non-Authority Boundary

This route authorizes no Orca operation.

## Change History

- 2026-09-04: Replaced duplicated provider content with a Plugin route.
