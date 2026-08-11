# Issue 63 Engineering Operating Model Reference

## Purpose

This packet preserves the research and source map used by issue #63 and draft
PR #64. It supports the executable issue contract but does not replace its
scope, acceptance criteria, or current PR state.

## Authoritative Repository Sources

Observed against `pociie/collab-mono` at `main@27225c737ba7e9cb84ecfb4290c8e2685ffd3ed2`
on 2026-08-11:

| Source                                        | Use                                                                                      |
| --------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `docs/architecture/project-structure.md`      | current source layout and ownership                                                      |
| `docs/architecture/module-operating-model.md` | DDD and hexagonal dependency direction                                                   |
| `docs/operations/agent-workflow.md`           | planning, execution, validation, worktree, and delivery gates                            |
| `artifacts/agents/engineering/**`             | engineering roles, quality review, and decision support                                  |
| `artifacts/agents/agent-operation/**`         | context, planning, coordination, and document integration                                |
| `artifacts/loop-architecture/**`              | provider-neutral authority, execution, contribution, recovery, and settlement vocabulary |

The accepted implementation is being reviewed in PR #64. Refresh the base,
tree, and PR evidence before reusing this packet for a new change.

## External Lenses

These sources are comparison lenses, not Collab conformance claims or automatic
priority authority:

- Eric Evans, _Domain-Driven Design Reference_ — Domain Vision Statement
  responsibility boundary;
- ISO/IEC 25010:2023 — quality characteristic exploration;
- SEI Quality Attribute Workshop and ATAM material — scenario and tradeoff
  framing;
- NIST SP 800-218 SSDF — secure-development vocabulary;
- Google SRE SLO guidance — selected service journey and response discussion;
- DORA and SPACE — balanced delivery and developer-experience guardrails.

The canonical links, reviewed date, mapping, and applicability limits are in
`docs/architecture/engineering-operating-model.md#eom-references`.

## Conclusions Carried Into The Work Item

- Safety, authority, semantic correctness, evidence integrity, and recovery are
  floors, not characteristics that throughput can outweigh.
- Stable engineering guidance must separate project decision support from live
  Run, Task, Dispatch, worktree, contribution, and effect state.
- Unknown evidence is not permission and is not zero.
- Report-only learning precedes enforcement unless current authority and
  accepted promotion evidence say otherwise.
- Product/domain value direction and engineering quality decisions have related
  but distinct owners.

## Open Questions

- A selected product Domain Vision Statement remains a product/domain-owner
  decision.
- Scenario priorities, response measures, and promotion thresholds remain
  stakeholder decisions.
- Runtime telemetry and local-production profiles remain separate work items
  (#60 and #62).

## Non-Authority And Refresh Boundary

This packet does not authorize source mutation, runtime enforcement, external
effects, PR merge, or issue closure. Refresh it when a cited owner document,
issue relationship, accepted PR base, or external edition changes materially.
