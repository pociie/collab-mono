---
name: shared-worktree-coordination-loop-operation
description: Use when multiple agents may inspect or change one repository and source-writing workers must be routed to isolated child worktrees with bounded validation and integration.
---

# Shared Worktree Coordination Loop Operation

Run a bounded baseline, route, isolate, validate, integrate, and settle loop.

## Required Inputs

- repository, parent worktree, branch, HEAD, and porcelain status;
- active run consumer, tasks, dispatches, terminals, and lifecycle messages;
- exact proposed read and write paths;
- integration owner, independent reviewer, validation, commit policy, and retry
  budget.

Stop when ownership, baseline identity, coordinator consumer, or integration
authority cannot be resolved.

## Workflow

1. Freeze new shared-worktree writers and capture one immutable baseline.
2. Map existing dirty paths and active write claims to owners.
3. Run the shared-worktree preflight and select one collaboration mode.
4. Route source writers affected by an isolation trigger to new child
   worktrees. Keep reviewers read-only.
5. Dispatch one bounded assignment with exact paths and a structured handoff.
6. Independently validate the child commit against every declared contract
   rejection reason.
7. Integrate only an accepted commit with explicit paths and widened
   validation.
8. Settle terminal events, release claims, checkpoint progress, and unblock the
   next phase only from accepted revalidation plus scoped integration.

## Fail Closed

- Do not add a source writer to an unrelated dirty checkout.
- Do not allow overlapping or unresolved write claims.
- Do not let workers bind or acknowledge the coordinator run.
- Do not use ad hoc terminal input as the supervised dispatch channel.
- Do not let worker completion bypass independent validation.
- Do not retry the same failure fingerprint more than twice.
- Do not stage, revert, or reformat unrelated user changes.

## Output

Return the baseline digest, collaboration-mode decision, claims, child
worktree and commit refs, validation decision, failure fingerprint and retry
state, integration evidence, lifecycle settlement, and residual risk.

## Reference

Read [Coordination Protocol](references/coordination-protocol.md) for the phase
gates, handoff fields, and recovery decisions.
