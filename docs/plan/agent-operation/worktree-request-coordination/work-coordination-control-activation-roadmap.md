# Work Coordination Control Activation Roadmap

Status: `draft-blocked-by-governance-acceptance`.

Selected phase contract: `none`.

This is a separately selectable successor to the completed promotion-readiness
roadmap. It must not become active until Phase 6 governance acceptance binds a
current authority source and a permitted envelope to the exact candidate,
policy and evidence bundle.

## Outcome

Reconcile one authorized work-coordination control profile across desired,
adapter-reported installed and independently observed state without treating a
plan, governance decision, command success or file presence as operational
convergence.

## Scope

- provider-neutral activation request and observer receipts;
- exact candidate, policy, evidence, governance-decision and adapter-revision
  binding;
- capability preflight, installation status, observed-state freshness,
  convergence, containment and rollback evidence;
- report-only work-coordination scope.

Deployment, release rollout, canary traffic, product runtime implementation,
automatic authority creation, push and pull-request delivery are excluded.

## Phase Contract

1. [Phase 7 — Control Activation And Observed-State Verification](./phases/phase-7-control-activation-and-observed-state-verification.md)
   may be selected only after governance acceptance and performs the single
   desired/installed/observed reconciliation slice.

## Selection Gate

- the promotion-readiness roadmap is completed with no selected phase;
- the governance decision is current and contains the requested profile;
- an activation owner, adapter capability source and independent observer are
  named;
- installation and observation surfaces can emit sanitized immutable receipts;
- a rollback plan and expiry/review triggers are selected;
- worktree settlement and shared-worktree preflight permit one writer.

## Completion

The roadmap completes only when the exact desired profile is installed and a
fresh observer reports the same effective profile, the checker returns
`control_profile_observed`, rollback remains available, all resources settle
and no phase remains selected. Divergence selects containment or reconciliation,
never a stronger retry.
