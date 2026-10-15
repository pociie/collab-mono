---
name: shared-worktree-coordination-loop-operation
description: Use when deciding whether repository work may share the current worktree through disjoint scoped claims, must serialize a shared effect, must move to an isolated child, or needs interruption, integration, or retirement settlement.
---

# Shared Worktree Coordination Loop Operation

Run a bounded baseline, route, isolate, validate, integrate, and settle loop.

## Required Inputs

- repository, parent worktree, branch, HEAD, porcelain status, integration
  target, and observed target HEAD;
- active run consumer, tasks, dispatches, terminals, and lifecycle messages;
- exact proposed read and write paths, semantic conflict domains, mutable
  resources, generated-output groups, Tool effect class, governing contract
  digests, and integration predecessors;
- integration owner, independent reviewer, validation, commit policy, and retry
  budget.
- worktree checkpoint, dirty ownership, contribution reachability, external
  effects, task-owned resources, and observed workspace-manager state.

Stop when ownership, baseline identity, coordinator consumer, or integration
authority cannot be resolved.

## Workflow

1. Freeze new Git-ref, Git-index, workspace-global, and other shared-resource
   mutations while capturing one immutable baseline. Existing disjoint scoped
   writers may keep their claims until the classification settles.
2. Map dirty paths and repository-wide read/write paths, semantic domains,
   mutable resources, generated-output groups, and effect classes to owners
   across worktrees that share the integration target.
3. Run Worktree Settlement to choose scoped current-worktree writing,
   read-only inspection, shared-resource serialization, isolated child,
   ownership resolution, recovery, or retirement disposition.
4. Run the shared-worktree preflight and select the collaboration mode for the
   proposed claim. Do not turn one worktree into a single global lock.
5. Persist preflight/settlement input under an assignment-and-HEAD-specific
   immutable filename, then atomically acquire the writer claim through the
   repository-shared Git claim registry. A report-only allow without a
   successful scoped-claim receipt does not activate a writer.
6. Keep conflict-free path-scoped or generated-scoped writers in the verified
   current worktree when capacity permits. Serialize Git index/ref,
   workspace-global, integration, and explicitly shared-resource effects.
   Route a writer to a child only for an actual collision, a different base,
   broad/destructive tooling, recovery, or availability isolation. Verify a
   child's actual Git HEAD because worktree lineage alone does not select its
   Git base. Keep reviewers read-only for the subject scope.
7. Dispatch one bounded assignment with exact paths and a structured handoff.
   Workers exclude fan-in-only catalogs and indexes from their write claims and
   report the desired index entry as integration intent.
8. Independently validate the contribution against every declared contract
   rejection reason and the recorded governing-contract digests.
9. Settle and release the reviewed scope claim, then acquire a separate
   integration-owner claim in the target worktree. Integrate only the accepted
   commit with explicit paths and widened validation. Never use `cp` or another
   mutable-tree copy as source handoff.
10. Settle terminal events, release the integration claim with the owner token
    plus settlement digest, checkpoint progress, and unblock the
    next phase only from accepted revalidation plus scoped integration.
11. Retire only after clean Git state, reachable contribution evidence,
    lifecycle settlement, and zero task-owned resources or retained terminals.

## Fail Closed

- Do not add a writer when dirty ownership is unknown or the dirty paths
  intersect its read/write scope.
- Do not infer conflict from chat count or physical worktree identity. Admit a
  second session only with an atomically acquired, conflict-free scoped claim.
- Do not allow unresolved write/write, read/write, semantic-domain,
  mutable-resource, or generated-output-group overlap.
- Do not run Git index/ref, integration, workspace-global, or another declared
  shared-resource mutation concurrently.
- Do not treat a report-only preflight result as writer admission without an
  atomic claim receipt.
- Do not reuse generic runtime filenames such as `preflight-input.json` across
  assignments or chats; bind filenames to assignment plus baseline HEAD or
  digest.
- Do not let a non-integration writer edit a fan-in-only catalog or index.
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
