# Task Assignment Local Operation Roadmap

- Plan ID: `task-assignment-local-operation`
- Plan status: `active`
- Selected phase: `phase-0-command-boundary-and-baseline`
- Selected by: `user request on 2026-08-13`
- Predecessor checkpoint: `PR #89 candidate 6162daa8f9c0c1110c18536f51ae03af5d017a5a`
- Owner: `domain-team-collaboration-steward`
- Canonical mutable state: `.collab/memory/task-assignment-local-operation/`

## Objective

Make automatic team routing an explicit opt-in behavior of
`/task-assignment` and `$task-assignment`. Keep every other request owned by
its requester inside the requester's team, generate a local staffing-gap Issue
draft when a required role or capacity is unavailable, and admit ready work to
manual local Orca execution without a webhook listener.

## Phase Sequence

| Order | Phase                                                         | Contract                                                                                      | Contract status |
| ----- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------- |
| 0     | command boundary, local admission, projection, and validation | [phase-0-command-boundary-and-baseline.md](./phases/phase-0-command-boundary-and-baseline.md) | selected        |

## Invariants

- Only an exact explicit `/task-assignment` or `$task-assignment` invocation
  enables automatic team routing.
- A normal request stays with the requester and requester's team. It does not
  silently fan out work or create Orca Tasks.
- A person may hold multiple compatible bootstrap roles, but an author never
  satisfies an independent Review Partner obligation.
- Missing required staffing or bounded capacity produces a reviewable local
  Issue draft. Provider creation remains a later human-confirmed action.
- `execute_now` is an admission decision, not proof that an Orca Run, Task,
  worker, Git branch, or provider effect exists.
- GitHub webhook intake and automatic Issue execution are out of scope.
- Project scheduling is a forecast constrained by staffing, review,
  integration, and iteration capacity; it is not an individual productivity
  measure.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Exact parent candidate: `6162daa8f9c0c1110c18536f51ae03af5d017a5a`
- Parent branch: `judangs/domain-work-category-role-operations`
- Isolated child branch: `judangs/task-assignment-workflow`
- Integration direction: vertical child-to-parent only after settlement and
  exact-candidate validation
- Existing PR: `pociie/collab-mono#89`, target `integration`
- External provider effects from this child: prohibited

## Completion Contract

- A deterministic admission planner proves the explicit-command and
  requester-owned branches with tests.
- The source-managed skill is discoverable through the repository skill path
  and prohibits implicit invocation.
- Staffing gaps yield local Issue drafts; ready explicit commands yield a local
  execution handoff without starting webhook automation.
- Project fields and views expose assignment mode, admission decision,
  staffing/capacity state, schedule health, and local execution reference.
- Operating documents, AGENTS routing, GitHub UI mapping, and focused fitness
  agree on the same semantics.
- The candidate passes focused validation and is handed to the parent branch
  without bypassing independent-review or integration requirements.

## Stop And Rollback

Stop on ambiguous requester identity, unknown requester team, tied domain
routing evidence, missing exact base, unsafe provider effect, hidden webhook
activation, author-as-reviewer substitution, or conflicting writer ownership.
Roll back tracked source by reviewed revert and discard only reproducible local
planner output under `.collab/memory/**`.
