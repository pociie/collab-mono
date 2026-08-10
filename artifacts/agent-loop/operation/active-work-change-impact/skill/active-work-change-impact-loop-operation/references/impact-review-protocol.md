# Impact Review Protocol

## Discovery

Use Orca as the source of truth for managed worktrees and agent lifecycle:

```sh
orca worktree ps --json
orca orchestration task-list --run <run-id> --brief --json
orca orchestration dispatch-show --task <task-id> --json
orca orchestration worker-show --dispatch <dispatch-id> --json
```

Pair this with one Git HEAD and porcelain snapshot. Do not infer a writer from
terminal count alone. Canonicalize active assignments by id and sort each
assignment's paths and conflict domains before deriving the assignment-set
digest; reject a baseline that does not match that current digest.

## Consultation

For a supervised worker, address its stable Dispatch rather than sending raw
terminal input. Ask only for its own path, semantic-domain, dependency,
contract, validation and safe-checkpoint impact.

An untracked active agent remains unresolved until a human or current owner
publishes its intended access and write scope. Do not fabricate Task or Dispatch
provenance for work that did not use Orca orchestration.

## HITL Packet

Show the human:

- before/after scope and owner matrix;
- affected assignments and contributions;
- invalidated validation/readiness evidence;
- dependency and successor changes;
- options and consequences;
- exact post-approval effects;
- packet freshness and expiry conditions.

Use an Orca Task decision gate for supervised DAG approval. Worker `ask/reply`
is for blocking worker questions and does not replace the replan gate.
`approve_as_successor` is limited to a non-material independent successor; a
material active-slice delta needs a scope-appropriate replan decision.

## Settlement

After approval, the coordinator separately applies existing session,
ownership, plan-readiness and shared-worktree protocols. The report-only
checker performs none of those effects.
