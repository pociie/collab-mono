# Phase 5 — Independent Safety And Architecture Review

Document role: `phase_execution_contract`.

Durable state: `pending-predecessor-acceptance`.

## Entry Gate

- Phase 4 has a committed candidate and exact tree digest.
- Independent validation accepted Phase 4 completion for that exact candidate.
- Snapshot, shadow, recovery and focused/repository evidence is reproducible.
- Safety and architecture reviewers are distinct from the implementation owner
  and from each other.

## Owned Scope

- safety review: authority, privacy, fail-closed behavior, false negatives,
  false completion, recovery, retry and operator misuse;
- architecture review: responsibility allocation, DDD/adapter boundary,
  compatibility, completeness semantics, overflow, maintainability and
  observability;
- record findings and `accepted`, `accepted_with_limitations`, `revise` or
  `rejected` for the exact commit/tree.

## Completion Contract

- both required review lenses are present, independent and exact-candidate bound;
- neither review is pending, revise or rejected;
- limitations have owners, wake conditions and governance-visible evidence;
- the promotion-readiness checker returns
  `ready_for_governance_acceptance` with no safety false negative;
- worker, reviewer and worktree resources settle.

## Validation

```sh
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/work_coordination_promotion_review_cli.py \
  --input <promotion-review-packet.json>
```

## Retry, External Blocker And Replan

One correction candidate may follow a changed review fingerprint. A repeated
unchanged rejection or reviewer unavailability routes to replan/HITL. Reviewer
independence cannot be waived by the implementation owner.

## Successor And Rollback

An accepted Phase 5 transition selects Phase 6. Revision returns to Phase 4 with
the original candidate preserved. Rejection retains report-only operation and
closes automatic promotion.
