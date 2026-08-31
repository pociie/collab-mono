# Work Execution Binding Contract

## Purpose

`work-execution-binding/v1` is the immutable handoff between a short-lived
intake Orchestrator and the agent that owns one worktree-local loop. It traces a
sanitized user instruction to the selected loop and agent, the exact execution
surface, the delivery owner, and the callback policy without storing the prompt
or granting runtime authority.

The Orchestrator is finished when a valid binding and dispatch receipt exist.
It does not edit source, validate the worker's own output, integrate commits,
push a branch, create or update a pull request, poll terminals, or close the
work session. Those responsibilities belong to the worktree-local loop owner,
independent validator, delivery owner, and deterministic event router.

## Trace Chain

```text
origin chat/session/turn
  -> sanitized instruction ref and digest
  -> work and binding revision
  -> reusable or dynamic loop/agent selection
  -> assignment and worktree/branch/base
  -> optional provider Run/Task/Dispatch evidence
  -> delivery owner and pull-request target
  -> HITL/review/completion/stop callback route
```

Provider conversation, Orca, terminal, and pull-request identifiers are
evidence references. They are never canonical session identity or authority.

## Responsibility Boundary

| Owner                | Owns                                                                                              | Does not own                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| intake Orchestrator  | normalize intent, resolve reusable coverage, compose a bounded binding, dispatch or hand off once | source writes, commits, PR delivery, continuous supervision  |
| worktree loop owner  | execute the selected loop in the bound worktree and produce reviewable output                     | human approval, unrelated worktrees, merge authority         |
| delivery owner       | validate accepted commits, push the task-root branch, create or update one PR                     | delegated-child PRs, self-approval, PR merge                 |
| event router         | consume canonical events, deduplicate, project state, apply notification policy                   | semantic decisions, worker control, Git or provider mutation |
| human decision owner | resolve fresh digest-bound HITL packets                                                           | implicit authority through chat text alone                   |

The event router is a deterministic application service, not a long-running AI
Orchestrator. AI interpretation may be invoked again only for a material replan
or HITL packet selected by the governing loop.

## Worktree And Pull Request Rule

- `top_level_task_root` owns one bounded branch and may create or update one PR.
- `delegated_child` produces a contribution for its direct parent and must set
  `externalDelivery: false` and `pullRequestRef: null`.
- Ordinary work targets `integration`; only explicit promotion or hotfix work
  may target `main`.
- PR creation is `review_ready`, not `completed`. Completion still needs its
  governing merge, target-verification, settlement, and close receipts.

## Notification Rule

The default policy delivers only:

- `hitl_required` for a material decision;
- `review_ready` when a reviewable PR exists;
- `completed` when the selected completion contract converges;
- `stopped` with a reason and resume condition.

Progress, heartbeat, retry-within-budget, validation-running, and CI-pending
events are retained as runtime state but suppressed from the originating chat.
Notification delivery is evidence only. A human reply becomes authority only
after the owning gate records a fresh decision packet bound to the reviewed
digests.

## Storage And Privacy

- Reusable contracts and profiles live under `artifacts/**`.
- Mutable callback mappings, live claims, provider locators, and retry state
  live under private-by-default `.collab/memory/**` and never enter the tracked
  `shared/**` projection.
- Sanitized immutable receipts and execution artifacts live under tracked
  `.collab/artifacts/<work>/<run>/**`.
- Public PR text may carry opaque `instructionRef`, `workRef`, and `bindingId`,
  but never a provider session id, raw prompt, transcript, terminal handle,
  credential, private reasoning, or replayable approval.

## Validation

```sh
node artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/scripts/check_work_execution_binding.cjs \
  artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/examples/work-execution-binding.example.json
node --test \
  artifacts/agent-loop/work/issue-worktree-orchestration/work-execution-binding/scripts/test_check_work_execution_binding.cjs
```

The checker is report-only. Acceptance does not dispatch a worker, send a
notification, approve a decision, push a branch, create a PR, or close work.
