# Phase 5 — Independent Safety And Architecture Review

Document role: `phase_execution_contract`.

Durable state: `pending-predecessor-acceptance`.

## Entry Gate

- Phase 4 has a committed candidate and exact tree digest.
- Independent validation accepted Phase 4 completion for that exact candidate.
- The Phase 4 packet contains an accepted or accepted-with-limitations
  independent knowledge-verification receipt for the exact knowledge,
  source-set, verification-policy and candidate digests.
- Snapshot, shadow, recovery and focused/repository evidence is reproducible.
- A distinct eligibility issuer has evaluated safety and architecture reviewer
  authorship, mutation, organization, authority, conflict, incentive,
  competence and material model/prompt/source/harness/data correlations.
- Safety and architecture reviewers are eligible, distinct from the
  implementation owner and from each other.

## Owned Scope

- safety review: authority, privacy, fail-closed behavior, false negatives,
  false completion, recovery, retry and operator misuse;
- architecture review: responsibility allocation, DDD/adapter boundary,
  compatibility, completeness semantics, overflow, maintainability and
  observability;
- record findings and `accepted`, `accepted_with_limitations`, `revise` or
  `rejected` for the exact commit/tree, policy and evidence-bundle digests;
- record reviewer eligibility separately from review conclusions and retain
  disclosed correlations as limitations.
- retain every knowledge-verification limitation in both review packets and
  in the successor governance request.

## Completion Contract

- both required review lenses have eligible reviewer records and are
  exact-candidate/policy/evidence bound;
- the assurance/control-transition v2 packet reports accepted independent
  knowledge verification before evaluating reviewer eligibility;
- neither review is pending, revise or rejected;
- limitations have owners, wake conditions and governance-visible evidence;
- the legacy promotion-readiness checker reports no safety false negative and
  requires the corrected assurance transition;
- the assurance/control-transition checker returns
  `ready_for_governance_acceptance`;
- worker, reviewer and worktree resources settle.

## Validation

```sh
python3 artifacts/loop-architecture/package/assurance-control-transition-contract/scripts/check_assurance_control_transition.py \
  --input <assurance-control-transition-packet.json>
```

## Retry, External Blocker And Replan

One correction candidate may follow a changed review fingerprint. A repeated
unchanged rejection or reviewer unavailability routes to replan/HITL. Reviewer
independence or eligibility cannot be waived or issued by the implementation
owner.

## Successor And Rollback

An accepted Phase 5 transition selects Phase 6. Revision returns to Phase 4 with
the original candidate preserved. Rejection retains report-only operation and
closes automatic promotion.
