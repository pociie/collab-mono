# Phase 6 — Governance Acceptance

Document role: `phase_execution_contract`.

Durable state: `pending-predecessor-acceptance`.

## Entry Gate

- Phase 5 independently accepted the exact candidate through both required
  lenses.
- The accepted knowledge-verification receipt and all of its limitations remain
  bound to the same candidate and evidence package.
- Recovery and shadow evidence remains fresh and has zero hard false negatives.
- The requested enforcement, exposure, failure behavior and scope, prohibited
  effects, rollback trigger and expiry/review conditions are explicit.
- The named governance owner has a current authority source for the requested
  control profile.

## Owned Scope

Bind one explicit decision to the candidate commit/tree, policy/evidence bundle,
contract/schema/algorithm/adapter revisions, reviewer eligibility and independent
knowledge/review evidence, residual risk, permitted control envelope, limitations,
rollback triggers and expiry conditions.

The envelope bounds enforcement (`report_only`, `warning`,
`strict_local_gate`, `hard_workflow_gate`) and exposure (`synthetic`,
`historical_replay`, `shadow`, `canary`, `full`) independently and allowlists
failure behavior (`fail_open`, `defer_to_human`, `fail_closed`). Acceptance does
not itself install or activate a runtime adapter.

For this work-coordination roadmap, `canary` and release rollout are not
selectable requested exposure. The initial request remains bounded to
`report_only` + `shadow` + `fail_open`; if fresh shadow observation cannot be
proved, governance must lower the requested evidence mode or reject/defer the
request, which invalidates stale downstream bindings.

## Completion Contract

- the governance decision is explicit, current-authority and exact-candidate,
  policy and evidence-bundle bound;
- the permitted envelope contains the requested profile without treating one
  failure mode as universally stronger than another;
- every limitation and expiry trigger is retained;
- any runtime activation has a separate selected implementation plan and owner;
- the decision names prohibited effects and does not convert acceptance into an
  installation or observation receipt;
- final validation and worktree/resource settlement pass;
- the roadmap becomes completed and leaves no phase selected.

## Validation

```sh
python3 artifacts/loop-architecture/package/assurance-control-transition-contract/scripts/check_assurance_control_transition.py \
  --input <accepted-assurance-control-transition-packet.json>
```

## Retry, External Blocker And Replan

Pending or insufficient-envelope acceptance leaves the requested promotion inactive.
Rejected or expired decisions retain report-only behavior. Authority ambiguity,
candidate drift or stale review evidence returns to Phase 5 or Phase 4.

## Successor And Rollback

There is no automatic runtime successor. Runtime adoption requires a separately
selected plan. Governance rollback lowers the accepted strength, fences new
effects and invokes the recovery runbook; it does not erase historical evidence.
Any later activation plan must reconcile desired, installed and observed state
for the same candidate/profile and retain a rollback receipt.
