# Team Work Admission Contract

This package turns one work request and the source-managed team registry into a
deterministic, reviewable admission decision. It does not create GitHub Issues,
listen for webhooks, start Orca workers, assign provider roles, or update a
GitHub Project.

## Decisions

| Decision           | Meaning                                                                 |
| ------------------ | ----------------------------------------------------------------------- |
| `requester_owned`  | No explicit command was used; the requester keeps compatible work.      |
| `execute_now`      | Explicit command, unambiguous team, required roles, and capacity exist. |
| `create_gap_issue` | A required role or bounded capacity is unavailable.                     |
| `ask_human`        | Routing or required input is ambiguous and must not be inferred.        |

An exact explicit `/task-assignment` or `$task-assignment` invocation is the
only automatic-routing admission. Any other command string, prose request, or
implicit skill match takes the `requester_owned` path.

`execute_now` means that a human may start the local orchestration procedure.
It is not evidence of a Run, Task, Dispatch, worker, branch, commit, review,
integration, or external effect.

## Role And Capacity Rules

The planner derives required roles from the category matrix in
`docs/architecture/domain-team-operating-model.md`. Conditional Integration,
Product Decision, and Effect Owner requirements are activated by explicit work
flags. The team registry supplies bootstrap candidates; runtime input may add
or override candidates but cannot make an author an independent Review Partner.

Capacity is checked on separate worker, review, and integration axes. An
iteration estimate is compared with remaining iteration capacity. Missing role
or capacity creates a local staffing-gap draft; it never creates the provider
Issue automatically.

## Local Operation

```bash
python3 artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/scripts/team_work_admission.py \
  --input artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/examples/explicit-ready.example.json \
  --registry config/github/team-responsibility-registry.json \
  --output-dir .collab/memory/task-assignment-local-operation/pilot
```

Review `decision.json`. If the decision is `create_gap_issue`, review
`staffing-gap-issue.md` locally and create a GitHub Issue only after a human
confirms its contents. If the decision is `execute_now`, review
`execution-handoff.json`, then create the Orca Run/Tasks manually using the
repository orchestration procedure.

## Contract Surface

- `schemas/team-work-admission-input.schema.json`: portable request input.
- `schemas/team-work-admission-decision.schema.json`: portable decision output.
- `scripts/team_work_admission.py`: deterministic local planner and renderer.
- `examples/`: non-effectful request examples.
- `tests/test_team_work_admission.py`: decision and safety regression tests.

Runtime output belongs under `.collab/memory/**`. Tracked examples are sanitized
and must not contain credentials, terminal IDs, local absolute paths, or live
provider authority.
