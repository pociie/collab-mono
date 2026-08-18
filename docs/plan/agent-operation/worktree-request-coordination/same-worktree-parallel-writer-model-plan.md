# Same-Worktree Parallel Writer Operating Model Plan

Status: `completed-and-superseded-for-control-plane-model` by
[Network Control-Plane Coordination Model Plan](network-control-plane-coordination-model-plan.md).

## Purpose And Selected Slice

This one-phase plan evolves the report-only worktree request coordinator from a
strict single-writer recommendation into a bounded same-worktree writer cohort
model. It adds external source analysis, project operating rules, deterministic
admission evidence and tests. It does not implement runtime mutation controls,
product UI, or `apps/components/core-domain/agent-runtime` behavior.

Document role: `execution_plan`.

## Inputs And Authority

- current `AGENTS.md` routing and safety protocol;
- engineering operating model and agent workflow;
- runtime-session, shared-worktree, request-coordination, prompt-engineering,
  objective-change and worktree-lifecycle contracts;
- official OpenAI Codex, Anthropic Claude Code, Cursor, GitHub Copilot and VS
  Code agent documentation;
- official Kubernetes concurrency/Lease and Terraform state-locking
  documentation;
- the existing uncommitted request-coordination candidate and its report.

External product documentation supplies comparative evidence, not repository
authority. This selected plan is the execution contract for the current
documentation and report-only checker slice.

## Baseline And Ownership

- Repository: `collab-mono`, branch `main`.
- Current worktree contains the preceding request-coordination candidate; those
  changes belong to the same task chain and are preserved.
- Active execution mode for this plan: one current repository writer. The new
  cohort mode is being specified and simulated, not used to write this plan.
- Owned paths are the request-coordination contract, active-work operation
  package, shared-worktree contract sections selected here, related knowledge,
  this plan and the bounded problem/solution report.
- Stop if an external writer claims an owned path, target HEAD changes during a
  write-sensitive check, or unrelated dirty mutations appear.

## Selected Operating Model

1. Keep isolated child worktrees as the default for independent contributions,
   long tasks and separate commits.
2. Admit at most two same-worktree writers only as one coordinator-owned
   `shared_claimed_writers` cohort with a clean creation baseline.
3. Require non-overlapping path ancestry, semantic conflict domains and mutable
   resources, plus attributable current dirty paths.
4. Require digest-bound claim leases/reservations and verified mutation-
   enforcement evidence. Report-only or cooperative evidence cannot authorize
   parallel mutation.
5. Serialize Git index/ref operations, dependency graph mutation, code
   generation, migrations and root formatting under one integration owner.
6. Treat worker completion as a checkpoint. Freeze, attribute the combined
   diff, validate, integrate as one cohort contribution, release claims and
   settle lifecycle state before completion.
7. Freeze and replan on overlap, unowned mutation, stale lease, target drift,
   material objective change or saturated review/integration capacity.

## Execution Steps

1. Publish a source-analysis page that distinguishes commercial isolation/UI
   patterns from guarantees applicable to one shared checkout.
2. Revise operational knowledge with the selected cohort state machine, UI,
   prompt ingress, failure recovery and tradeoffs.
3. Revise loop contracts so “one writer” becomes “one writer per exclusive
   resource, one integration owner per worktree cohort.”
4. Extend the closed packet, schema and deterministic checker with cohort,
   enforcement, lease, dirty-attribution and serialized-command evidence.
5. Add adversarial fixtures for overlap, missing enforcement, stale claims,
   unattributed mutation, capacity and successful two-writer admission.
6. Update package metadata, operator guidance and the diagnostic ledger.
7. Run focused unit/schema checks, loop package/link checks, knowledge fitness,
   formatting and repository fitness in proportion to the documentation-only
   and Python report-only blast radius.

## Acceptance Criteria

- commercial sources and their limits are traceable and refreshable;
- the same-worktree mode cannot be selected from chat or terminal count;
- no positive parallel-write decision exists without enforced claims, current
  leases, complete dirty attribution, a clean cohort origin and one integration
  owner;
- overlapping path/domain/resource claims still require replan;
- a third writer is rejected by backpressure;
- Git/index/ref and other repository-global commands remain serialized;
- material dedicated-loop goal changes still require a fresh human decision;
- report-only output performs no claim, prompt, Git, plan, Task or runtime
  mutation;
- no file under `apps/components/core-domain/agent-runtime` is changed.

## Promotion And Rollback

The checker remains `report_only`. Runtime promotion requires a separately
approved capability that can atomically acquire claims, enforce mutation
boundaries, attribute filesystem changes and issue immutable receipts. Shadow
and cooperative modes may measure false positives but must return a required
action rather than write authority. Rollback is limited to this additive
knowledge/contract/checker candidate; no runtime migration is present.
