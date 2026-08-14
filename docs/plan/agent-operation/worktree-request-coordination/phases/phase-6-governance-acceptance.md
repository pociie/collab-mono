# Phase 6 — Governance Acceptance

Document role: `phase_execution_contract`.

Durable state: `pending-predecessor-acceptance`.

## Entry Gate

- Phase 5 independently accepted the exact candidate through both required
  lenses.
- Recovery and shadow evidence remains fresh and has zero hard false negatives.
- The requested control strength, prohibited effects, rollback trigger and
  expiry/review conditions are explicit.
- The named governance owner has authority for the requested strength.

## Owned Scope

Bind one explicit decision to the candidate commit/tree, contract/schema/
algorithm/adapter revisions, independent review evidence, requested and accepted
control strength, limitations, rollback triggers and expiry conditions.

The phase may accept only `report_only`, `shadow_observation`,
`operator_advisory`, `cooperative_gate` or `hard_gate`. Acceptance does not itself
install or activate a runtime adapter.

## Completion Contract

- the governance decision is explicit, exact-candidate bound and no weaker than
  the requested strength;
- every limitation and expiry trigger is retained;
- any runtime activation has a separate selected implementation plan and owner;
- final validation and worktree/resource settlement pass;
- the roadmap becomes completed and leaves no phase selected.

## Validation

```sh
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/work_coordination_promotion_review_cli.py \
  --input <accepted-promotion-review-packet.json>
```

## Retry, External Blocker And Replan

Pending or lower-strength acceptance leaves the requested promotion inactive.
Rejected or expired decisions retain report-only behavior. Authority ambiguity,
candidate drift or stale review evidence returns to Phase 5 or Phase 4.

## Successor And Rollback

There is no automatic runtime successor. Runtime adoption requires a separately
selected plan. Governance rollback lowers the accepted strength, fences new
effects and invokes the recovery runbook; it does not erase historical evidence.
