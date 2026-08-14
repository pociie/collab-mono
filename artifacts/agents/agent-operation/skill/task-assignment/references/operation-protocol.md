# Task Assignment Operation Protocol

## Local input

Record the exact invocation, requester and requester team, objective, one work
category, optional requested team, role availability, worker/review/integration
capacity, and schedule forecast. Use a requested team when the user has already
made that choice; otherwise let routing cues produce one candidate or
`ask_human`.

## Staffing-gap path

1. Inspect `decision.json` and `staffing-gap-issue.md`.
2. Confirm the missing requirement is still current.
3. Search for an existing Issue with the same team, role/capacity, work item,
   and schedule window.
4. Show the proposed title/body and request confirmation before provider
   creation or update.
5. If confirmed, create the Issue through the repository's GitHub workflow and
   add it to the Project manually. Record `Assignment Mode`, `Admission
Decision`, `Capacity State`, `Schedule Health`, and the blocked work ref.
6. Do not dispatch the blocked work. Re-run admission after the gap changes.

## Execute-now path

1. Refresh exact Git base and worktree settlement; reject Orca lineage as a Git
   base inference.
2. Inspect the current Run. Create one with
   `orca orchestration run-create --objective <text> --json` only when none is
   selected for the accepted objective.
3. Decompose bounded components, run the repository lane planner when more
   than one Task is proposed, and create Tasks with explicit dependencies via
   `orca orchestration task-create`.
4. Start each worker with `orca orchestration worker-start` using the exact
   accepted worktree selector and current Run. Verify the returned worktree ID
   and HEAD.
5. Supervise through orchestration deliveries. Worker completion does not
   approve review, integration, GitHub mutation, or effects.
6. Reconcile the local decision, Run/Task/Dispatch refs, Git contribution, and
   GitHub Project item as separate evidence axes.

## Manual pilot loop

For the initial adoption period, operate created Issues manually from local
sessions. After each pilot, record false routing, missing vocabulary, capacity
misclassification, schedule drift, duplicate Issue drafts, and operator effort.
Change the registry, team knowledge, planner, or UI contract only from reviewed
evidence. Webhook automation requires a separate plan and effect decision.
