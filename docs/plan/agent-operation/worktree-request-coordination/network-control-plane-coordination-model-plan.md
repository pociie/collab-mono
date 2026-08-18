# Network Control-Plane Coordination Model Plan

Status: `completed-predecessor` for
[Graph Coordination Operating Model Plan](graph-coordination-operating-model-plan.md).

## Purpose And Correction

This one-phase plan corrects the selected analogy for same-worktree parallel
work. The previous slice emphasized commercial coding-agent isolation and
distributed locks. Those remain useful constraints, but they do not adequately
model intent propagation, read/write conflict detection, replacement,
withdrawal, convergence or reconciliation.

The selected model is now a network-inspired `intent control plane +
transactional worktree data plane`. Multiple sessions may prepare private
candidate deltas for one logical worktree. One coordinator selects and composes
current intent, and one integration owner atomically promotes validated deltas
to the physical running checkout.

Document role: `execution_plan`.

## Inputs

- OSPF reliable flooding, freshness and database convergence;
- BGP inbound/selected/outbound RIB separation, policy selection, replacement,
  withdrawal and propagation-loop prevention;
- NETCONF candidate, validate, lock and confirmed-commit behavior;
- NMDA candidate/running/intended/operational and origin separation;
- OpenConfig gNMI transaction and atomic notification semantics;
- Cisco NSO read/write conflict detection, automatic rebase limits, static
  conflict declarations, commit queue and service reconciliation;
- Junos private candidate, conflict rejection, update, commit check, confirmed
  commit and rollback behavior;
- current repository request-coordination, shared-worktree, objective-change,
  plan-readiness and lifecycle contracts.

Provider and protocol sources are analogies and evidence. Current repository
contracts and explicit human decisions remain authority.

## Selected Architecture

1. Treat a user request as a versioned intent advertisement with originator,
   monotonic sequence, objective/plan binding, baseline and propagation path.
2. Store received advertisements separately from selected intent and outbound
   lane assignments; never treat the latest chat as the selected objective.
3. Give each writer a private candidate delta or an enforced write-broker view.
   Direct unmediated writes from multiple sessions to the physical checkout are
   not an admissible parallel mode.
4. Detect write/write, read/write, semantic-domain, mutable-resource, generated
   output, objective and integration-capacity conflicts.
5. Allow automatic rebase only when the selected intended result and acceptance
   evidence remain identical. Otherwise freeze, withdraw the stale assignment,
   revise the plan and redistribute.
6. Propagate replacements and withdrawals with origin, sequence, epoch and
   visited coordinator path. Reject stale revisions and propagation loops.
7. Compose prepared candidates, validate them as one transaction, promote them
   through one integration owner, then compare intended and operational state
   until convergence.
8. Keep acknowledgement, candidate preparation, selection, application and
   convergence as separate receipts.

## Owned Slice

- network-control-plane source analysis and knowledge index;
- worktree multi-session operational knowledge;
- request-coordination and shared-worktree contracts;
- request-coordination report-only packet, schema, checker and tests;
- bounded problem/solution report and active-work operation metadata;
- no `apps/components/core-domain/agent-runtime` source implementation.

The current dirty files are the preceding request-coordination task chain.
Stop if another writer claims an owned path or unrelated dirty mutation appears.

## Acceptance Criteria

- external network claims are traceable to primary RFC/vendor documentation;
- the prior agent-product comparison is explicitly scoped as isolation/UI
  evidence, not the primary propagation model;
- incoming and active assignments declare read as well as write dependencies;
- stale intent sequence and propagation loops fail closed;
- same-logical-worktree parallel writers require private candidates or an
  enforced broker, never raw shared-checkout writes;
- conflicting candidates trigger withdrawal/replan/redistribution;
- selected, intended and operational states remain distinct;
- all application remains single-owner and transactional;
- tests cover read/write conflict, stale sequence, propagation loop and valid
  private-candidate admission;
- package, links, knowledge, schema, tests and repository fitness pass.

## Promotion Boundary

This slice remains report-only. Runtime activation requires private overlay or
write-broker capability, change-set capture, read-set instrumentation, atomic
promotion, event replay/acknowledgement and reconciliation receipts. Without
those capabilities, additional sessions may prepare plans or patches but must
not directly mutate the physical running checkout.
