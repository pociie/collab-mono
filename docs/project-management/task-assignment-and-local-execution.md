# Task Assignment And Local Execution

## Outcome

`/task-assignment` is the project-facing name for an explicit team-assignment
operation. Codex invokes the same repository skill as `$task-assignment`.
Either exact alias enables deterministic team routing; nothing else does.

## Decision Flow

```text
request
  -> exact explicit /task-assignment or $task-assignment?
       no  -> requester_owned
              -> requester team + requester for compatible roles
              -> no automatic Orca Task/worker
       yes -> select requested team or one unique routing-cue candidate
              -> ambiguous? ask_human
              -> bind category roles and capacity
                 -> missing? create_gap_issue (local draft only)
                 -> ready? execute_now (manual local start only)
```

The planner lives in the
[Team Work Admission Contract](../../artifacts/agent-loop/work/issue-worktree-orchestration/team-work-admission/contract.md).
The canonical agent procedure is
[`task-assignment`](../../artifacts/agents/agent-operation/skill/task-assignment/SKILL.md).
Project instruction routing resolves the exact explicit alias to that source;
there is no tracked `.agents/**` discovery copy.

## Input Contract

Capture these current facts immediately before planning:

- exact invocation and whether the user made it explicitly;
- work ID, title, objective, requester, requester team, category, and optional
  requested team;
- smallest current team knowledge context and routing evidence;
- source-delivery, material-tradeoff, and effect conditions;
- unavailable people/roles and eligible alternate candidates;
- worker, independent-review, and integration capacity;
- iteration, target date, estimate, iteration capacity, and committed estimate;
- exact Git base and Orca worktree/Run observations in separate runtime evidence.

Do not commit the current input or result. Store it under
`.collab/memory/task-assignment/<work-id>/`.

## Decision Semantics

| Decision           | Required operator action                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------- |
| `requester_owned`  | requester proceeds inside requester team; do not generate team Tasks automatically       |
| `ask_human`        | resolve the selected team, requester team, category, or schedule estimate                |
| `create_gap_issue` | review local draft; search duplicates; request confirmation before GitHub Issue creation |
| `execute_now`      | review handoff; refresh Git/Orca; manually create Run, Tasks, and workers                |

The Issue draft is an executable staffing handoff only after a person approves
its provider creation and confirms the missing role or capacity. The
`execute_now` record is admission evidence only. Actual Run, Task, Dispatch,
worktree, contribution, review, integration, and effect receipts remain
separate.

## Manual Staffing-Gap Operation

1. Review `decision.json` and `staffing-gap-issue.md` locally.
2. Confirm the team, missing role/capacity, blocked work, and schedule window.
3. Search GitHub for an open equivalent gap Issue.
4. Ask the Product Decision Owner or Domain Steward to approve create/update.
5. Manually create/update the Issue and Project fields. Do not dispatch the
   blocked work.
6. When staffing or capacity changes, rerun admission and link the new decision
   digest. Close the gap Issue only after the original work is re-admitted or
   deliberately replanned.

## Manual Execute-Now Operation

1. Refresh the exact Git base, worktree settlement, current Run, and available
   execution, review, and integration slots.
2. Create or bind one Orca Run for the objective. A Run is only a namespace.
3. If the objective has several bounded components, run the lane planner and
   create dependency-aware Tasks. If it has one component, create one Task.
4. Start workers only in exact accepted worktrees and verify returned worktree
   identity and HEAD.
5. Supervise deliveries; keep worker completion distinct from validation,
   contribution, integration, and provider/effect decisions.
6. Reconcile the GitHub Project item with actual evidence, not with intended
   admission alone.

## Progressive Adoption

Webhook ingestion and automatic execution of newly created Issues are deferred.
Operate pilots from local sessions and measure:

- ambiguous or incorrect team routing;
- missing or incorrect category-role requirements;
- unavailable-role and capacity-gap accuracy;
- schedule forecast drift and rollover reasons;
- duplicate or unnecessary gap drafts;
- operator time from Issue review to local start;
- divergence among Project, Orca, Git, review, and effect states.

Change automation only from reviewed pilot evidence. A future webhook design
requires a separate threat model, idempotency contract, provider authentication
boundary, replay protection, admission policy, stop/rollback plan, and explicit
effect approval.
