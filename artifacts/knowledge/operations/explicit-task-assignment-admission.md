# Explicit Task Assignment Admission

## Knowledge Identity

- Knowledge ID: `knowledge:operation:explicit-task-assignment-admission`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `command-scoped team routing, requester-owned fallback, staffing/capacity admission, and manual local execution`
- Owners: `team collaboration steward and platform engineering integration owner`
- Tags: `task-assignment, explicit-invocation, team-routing, capacity, scheduling, local-execution`
- Last reviewed: `2026-08-14`
- Review cadence: `90 days or on command, role matrix, capacity model, GitHub Project, or Orca orchestration change`
- Content revision: `explicit-task-assignment-admission/v1`

## Summary

Automatic work distribution should be a visible opt-in operation, not an
implicit consequence of a conversation, Issue, team membership, or AI routing
confidence. An exact explicit command admits automatic routing; ordinary work
stays with the requester in the requester team. Required role and bounded
capacity gaps become reviewable local Issue drafts, while ready work becomes a
manual local execution handoff. Neither result is an external effect.

## Scope And Applicability

Use this procedure when a project wants a source-managed AI command to classify
and admit work across domain teams while preserving human authority and local
operation. It applies to command/request boundaries, team/role selection,
bounded capacity, schedule forecasts, and effect separation. It does not define
a GitHub webhook service or replace domain ownership decisions.

## Knowledge Claims

| Claim ID                                 | Kind      | Statement                                                                                                                        | Confidence | Source refs                         |
| ---------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------- |
| `claim:task-admission:explicit-boundary` | decision  | Automatic team routing requires an exact explicit command; implicit matching retains requester ownership.                        | high       | `source:local:assignment-policy`    |
| `claim:task-admission:separation`        | procedure | Admission, provider Issue creation, Orca dispatch, Git contribution, review, integration, and effects require separate evidence. | high       | `source:local:loop-governance`      |
| `claim:task-admission:capacity`          | procedure | Admission checks the smallest required worker, review, integration, and iteration capacity rather than nominal member count.     | high       | `source:local:capacity-policy`      |
| `claim:task-admission:manual-pilot`      | decision  | Manual local Issue and execution operation precedes webhook automation so routing and schedule errors can be observed safely.    | high       | `source:local:assignment-operation` |

## Sources And Provenance

| Source ID                           | Authority      | Locator                                                                                  | Supports                                      | Limitations                         |
| ----------------------------------- | -------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------- |
| `source:local:assignment-policy`    | owner-document | `config/github/team-responsibility-registry.json`                                        | command boundary and bootstrap candidates     | mutable assignments remain external |
| `source:local:assignment-operation` | owner-document | `docs/project-management/task-assignment-and-local-execution.md`                         | decision and manual operating procedure       | does not prove a current execution  |
| `source:local:capacity-policy`      | owner-document | `docs/project-management/capacity-and-scheduling.md`                                     | scheduling axes and forecast semantics        | capacity must be refreshed          |
| `source:local:loop-governance`      | owner-document | `artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/contract.md` | deterministic decisions and effect separation | project-specific provider mapping   |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `team collaboration and platform engineering author review`
- Method: `deterministic planner tests, explicit skill validation, GitHub UI fitness, and authority-boundary comparison`
- Residual uncertainty: `future membership, provider field values, operational capacity, and routing-cue quality require manual pilot evidence`

## Procedure

1. Verify exact explicit invocation before enabling automatic routing.
2. For ordinary work, retain requester team and compatible requester roles;
   never satisfy independent review with the author.
3. For explicit work, select a requested team or one unambiguous source-backed
   candidate; route ties or no evidence to a human.
4. Apply category roles and explicit source-delivery, tradeoff, and effect
   conditions.
5. Check worker, review, integration, and remaining iteration capacity.
6. Produce one of requester-owned, ask-human, local-gap-draft, or execute-now.
7. Require a human to create/update the Issue or start Orca locally. Preserve
   the actual provider/runtime evidence separately.
8. Learn from pilot routing correction, gap usefulness, operator effort,
   capacity error, and rollover reason before considering webhook automation.

## Relationships

- `knowledge:operation:domain-team-work-category-role-model`
- `knowledge:operation:team-knowledge-mediated-collaboration`
- `knowledge:operation:bounded-parallel-lane-planning`
- `knowledge:operation:event-driven-orchestration`

## Retrieval Cues

`task assignment`, `/task-assignment`, `$task-assignment`, `requester owned`,
`staffing gap`, `capacity gap`, `execute now`, `manual local execution`,
`webhook deferred`.

## Unknowns And Conflicts

Future membership, availability, task duration, and cross-team priority cannot
be inferred from the registry. Routing cues may tie. One member cannot provide
independent review. A Project field may be stale even when a local decision was
correct at capture time.

## Invalidation And Refresh

Refresh when command discovery, team registry/cues, category-role matrix,
capacity policy, Project schema, Orca command semantics, or webhook adoption
changes.

## Non-Authority Boundary

This page does not assign a person, create an Issue, start a worker, select a
Git base, approve review, integrate code, schedule provider automation, or
authorize an effect.

## Change History

- 2026-08-14: Established explicit-command admission, requester-owned fallback,
  local gap drafts, and manual local execution before webhook adoption.
