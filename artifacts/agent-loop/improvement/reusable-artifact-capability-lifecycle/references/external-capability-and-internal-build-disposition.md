# External Capability And Internal Build Disposition

- Record status: `report_only`
- Observation date: `2026-08-23`
- Authority effect: `none`
- Acceptance effect: `none`

## Residual Gap

The project had inventory and external-candidate assessment records but lacked
a single goal-aware deterministic selector, artifact discovery role,
workspace-memory evidence role, rubric fan-in role, and reusable operating
Skill/Loop joining those responsibilities.

## Reuse And Composition

Reused without copying:

- `context-curator` and context-engineering Skill;
- `knowledge-projection-curator` and knowledge discovery/context contracts;
- `skill-router`;
- `external-tool-surface-curator` and tool-surface management Skill;
- dynamic agent and loop designers;
- source-evidence reviewer;
- reusable-artifact assessment, engineering-rubric, workspace-memory,
  prompt-engineering, and tool-adapter contracts.

## External Skill, Tool, And MCP Disposition

The existing Agent Skills, tool, and MCP candidate examples remain
`require_context`. Owner specifications and registries establish format and
discovery semantics but do not establish the exact installable package,
publisher/maintainer trust, license, version/digest, local compatibility,
instruction/executable surface, data disclosure, effect authority, fallback,
rollback, or retirement needed for adoption.

No external Skill was installed or shared. No external tool was connected,
authenticated, or invoked. No MCP server was connected, published, or called.

## Internal Construction

Built as report-only candidates:

- `reusable-artifact-lifecycle-management` Skill because the procedure is
  repeatable, bounded, progressively disclosed, and has multiple local
  artifact consumers;
- deterministic reusable-artifact selector/checker because identity, graph,
  lexical, digest, budget, and failure behavior are more testable in code than
  prose;
- three project agent profiles for memory evidence, artifact discovery, and
  non-compensatory fan-in;
- one concrete loop package composing these with existing roles.

An internal MCP server was not built. The current capability is local,
read-only, repository-owned, and adequately exposed as a script plus Skill. No
accepted stable cross-runtime interface, independent multi-consumer server
need, authorization/data-custody owner, or operations lifecycle justifies an
MCP surface.

## Reassessment Triggers

Reassess when a consumer requires a cross-runtime interface, an exact external
package is nominated, current installed capabilities are observed, protocol or
license revisions change, the local selector cannot meet representative
retrieval targets, or a lifecycle owner accepts a bounded pilot.
