# Issue 63 Engineering Operating Model Reference

## Knowledge Identity

- Knowledge ID: `knowledge:work-item:issue-63`
- Knowledge type: `work-item-research`
- Status: `current`
- Scope: issue #63 and draft PR #64 engineering-governance handoff
- Owners: engineering-governance document owner and PR #64 integration owner
- Tags: `issue-63`, `pr-64`, `engineering-operating-model`, `quality-attributes`, `loop-architecture`, `handoff`
- Last reviewed: `2026-08-11`
- Content revision: `pociie/collab-mono main@27225c737ba7e9cb84ecfb4290c8e2685ffd3ed2`; candidate PR #64

## Summary

This page preserves the source map, bounded conclusions, relationships,
unknowns, and refresh rules needed to reconstruct why issue #63 requested an
engineering operating model. The issue owns the executable handoff and PR #64
owns the current candidate; this page supplies durable knowledge rather than a
substitute scope.

## Scope And Applicability

The conclusions apply to project-level engineering decision support and its
boundary with provider-neutral loop execution. They do not select a product
Domain Vision Statement, set live runtime policy, prioritize unrelated backlog
items, or approve production activation. Revalidate source revisions before
using the page for a new implementation after PR #64 changes or merges.

## Knowledge Claims

| Claim ID                   | Kind               | Statement                                                                                                                              | Confidence | Source refs                                     |
| -------------------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------- |
| `issue63.boundary.vision`  | `fact`             | Product/domain owners select the Core Domain value direction; engineering guidance protects it through quality and tradeoff decisions. | high       | `repo:eom`, `external:ddd-reference`            |
| `issue63.boundary.loop`    | `fact`             | Loop architecture owns execution, convergence, recovery, integration, and settlement mechanisms, not stakeholder value selection.      | high       | `repo:loop-architecture`, `repo:agent-workflow` |
| `issue63.quality.floor`    | `decision-context` | Safety, authority, semantic correctness, evidence integrity, and recovery are floors that throughput cannot outweigh.                  | high       | `repo:eom`, `repo:issue-63`                     |
| `issue63.state.separation` | `fact`             | Stable engineering knowledge must remain separate from live Run, Task, Dispatch, worktree, contribution, gate, and effect state.       | high       | `repo:loop-architecture`, `repo:agent-workflow` |
| `issue63.unknown`          | `decision-context` | Missing evidence remains unknown; it is neither permission nor a zero-valued measurement.                                              | high       | `repo:eom`, `repo:observability-governance`     |
| `issue63.promotion`        | `procedure`        | New policy and fitness signals begin report-only and become gates only through accepted promotion evidence and authority.              | high       | `repo:eom`, `repo:governance-fitness`           |

## Sources And Provenance

Observed against `pociie/collab-mono` at
`main@27225c737ba7e9cb84ecfb4290c8e2685ffd3ed2` on 2026-08-11:

| Source ID                 | Source                                                       | Use                                                                             |
| ------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `repo:eom`                | `docs/architecture/engineering-operating-model.md` in PR #64 | project quality priorities, tradeoffs, and decision protocol                    |
| `repo:project-structure`  | `docs/architecture/project-structure.md`                     | current source layout and ownership                                             |
| `repo:module-model`       | `docs/architecture/module-operating-model.md`                | DDD and hexagonal dependency direction                                          |
| `repo:agent-workflow`     | `docs/operations/agent-workflow.md`                          | planning, execution, validation, worktree, and delivery gates                   |
| `repo:engineering-agents` | `artifacts/agents/engineering/**`                            | engineering roles, quality review, and decision support                         |
| `repo:operation-agents`   | `artifacts/agents/agent-operation/**`                        | context, planning, coordination, and document integration                       |
| `repo:loop-architecture`  | `artifacts/loop-architecture/**`                             | provider-neutral authority, execution, recovery, and settlement vocabulary      |
| `repo:issue-63`           | GitHub issue #63 managed handoff                             | sanitized requested outcome, acceptance, relationships, and current next action |

External comparison lenses are not Collab conformance claims or automatic
priority authority:

- `external:ddd-reference`: Eric Evans, _Domain-Driven Design Reference_ for
  the Domain Vision Statement responsibility boundary;
- ISO/IEC 25010:2023 for quality-characteristic exploration;
- SEI Quality Attribute Workshop and ATAM material for scenario and tradeoff
  framing;
- NIST SP 800-218 SSDF for secure-development vocabulary;
- Google SRE SLO guidance for selected service-journey discussion;
- DORA and SPACE for balanced delivery and developer-experience guardrails.

Canonical links, review date, mapping, and applicability limits are retained in
`docs/architecture/engineering-operating-model.md#eom-references`.

## Relationships

- Work item: GitHub issue #63 (`status:in-review`, `priority:p1`,
  `lane:engineering-governance`).
- Candidate: draft PR #64 on `agent/issue-63-engineering-model`.
- Related runtime/DevEx outcomes: issues #60 and #62 remain separate work.
- Governing docs: engineering operating model, project structure, module
  operating model, agent workflow, and loop architecture.
- Related knowledge: `knowledge:snapshot:open-issues:2026-08-11`.

## Retrieval Cues

Search this page for: `#63`, `PR #64`, engineering vision, Domain Vision
Statement, quality attributes, tradeoff policy, report-only promotion, unknown
is not zero, task-root worktree, engineering governance, and handoff model.

## Unknowns And Conflicts

- A selected product Domain Vision Statement remains a product/domain-owner
  decision.
- Scenario priorities, response measures, and promotion thresholds remain
  stakeholder decisions.
- Runtime telemetry and local-production profiles remain separate issues (#60
  and #62).
- PR #64 is a candidate until review, validation, and merge settlement complete.

## Invalidation And Refresh

Refresh the page when a cited owner document, issue relationship, PR candidate,
accepted base, external edition, or promotion decision changes materially.
After PR #64 merges, replace the candidate revision with the merge commit while
preserving this provenance.

## Non-Authority Boundary

This page does not authorize source mutation, runtime enforcement, external
effects, PR merge, issue closure, or product prioritization. A receiving session
must refresh its work item, Git base, worktree ownership, and applicable gates.

## Change History

- 2026-08-11: created as issue #63 research packet.
- 2026-08-11: normalized into the project knowledge-page contract with claims,
  relationships, retrieval cues, and cross-session refresh rules.
