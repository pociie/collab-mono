---
name: shared-worktree-coordination-loop-operation
description: Use when deciding whether repository work may continue in the current worktree, must move to an isolated child, or needs interruption, integration, or retirement settlement.
---

# Shared Worktree Coordination Loop Operation

Run a bounded baseline, route, isolate, validate, integrate, and settle loop.

## Required Inputs

- repository, parent worktree, branch, HEAD, porcelain status, integration
  target, and observed target HEAD;
- active run consumer, tasks, dispatches, terminals, and lifecycle messages;
- exact proposed read and write paths, semantic conflict domains, governing
  contract digests, and integration predecessors;
- integration owner, independent reviewer, validation, commit policy, and retry
  budget.
- worktree checkpoint, dirty ownership, contribution reachability, external
  effects, task-owned resources, and observed workspace-manager state.

Stop when ownership, baseline identity, coordinator consumer, or integration
authority cannot be resolved.

## Workflow

1. Freeze new shared-worktree writers and capture one immutable baseline.
2. Map existing dirty paths and workspace-wide path and semantic-domain claims
   to owners across worktrees that share the integration target.
3. Run Worktree Settlement to choose current writer, read-only inspection,
   isolated child, ownership resolution, recovery, or retirement disposition.
4. Run the shared-worktree preflight and select one collaboration mode across
   every worktree with the same repository and integration target.
5. Persist preflight/settlement input under an assignment-and-HEAD-specific
   immutable filename, then atomically acquire the writer claim through the
   repository-shared Git claim registry. A report-only allow without a
   successful claim receipt does not activate a writer.
6. Route source writers affected by an isolation trigger to new child
   worktrees. Verify the child's actual Git HEAD because worktree lineage alone
   does not select its Git base. Keep reviewers read-only.
7. Dispatch one bounded assignment with exact paths and a structured handoff.
   Workers exclude fan-in-only catalogs and indexes from their write claims and
   report the desired index entry as integration intent.
8. Independently validate the child commit against every declared contract
   rejection reason and the recorded governing-contract digests.
9. Settle and release the reviewed worker claim, then acquire a separate
   integration-owner claim in the target worktree. Integrate only the accepted
   commit with explicit paths and widened validation. Never use `cp` or another
   mutable-tree copy as source handoff.
10. Settle terminal events, release the integration claim with the owner token
    plus settlement digest, checkpoint progress, and unblock the
    next phase only from accepted revalidation plus scoped integration.
11. Retire only after clean Git state, reachable contribution evidence,
    lifecycle settlement, and zero task-owned resources or retained terminals.

## Fail Closed

- Do not add a source writer to an unrelated dirty checkout.
- Do not add a second chat-session writer to the same checkout; route a known
  disjoint writer to a child and stop for unresolved ownership.
- Do not allow overlapping or unresolved write claims.
- Do not treat a report-only preflight result as writer admission without an
  atomic claim receipt.
- Do not reuse generic runtime filenames such as `preflight-input.json` across
  assignments or chats; bind filenames to assignment plus baseline HEAD or
  digest.
- Do not let a child worker edit a fan-in-only catalog or index.
- Do not copy a dirty source tree between worktrees; use an immutable commit,
  independent review, and three-way integration.
- Do not infer non-conflict from different worktree ids when repository,
  integration target, paths, or semantic domains intersect.
- Do not review or integrate a contribution after governing-contract drift;
  preserve and fence it without consuming its correction retry budget.
- Do not let workers bind or acknowledge the coordinator run.
- Do not use ad hoc terminal input as the supervised dispatch channel.
- Do not let worker completion bypass independent validation.
- Do not retry the same failure fingerprint more than twice.
- Do not stage, revert, or reformat unrelated user changes.
- Do not remove a worktree to implement rollback or discard interruption
  evidence.

## Output

Return the baseline digest, collaboration-mode decision, claims, child
worktree and commit refs, validation decision, failure fingerprint and retry
state, governing-contract and contribution-fence state, integration evidence,
lifecycle settlement, interruption/retirement disposition, improvement
fingerprints, and residual risk.

## Reference

Read [Coordination Protocol](references/coordination-protocol.md) for the phase
gates, handoff fields, and recovery decisions.
Read [Worktree Lifecycle And Settlement Protocol](references/worktree-lifecycle-and-settlement.md)
for current-versus-child selection, interruption recovery, and retirement.
