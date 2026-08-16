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
- Each reviewer has a current, exact-subject
  `reviewer-competence-assessment/v1` packet whose activated lens goals,
  methods, depth, coverage, runtime provenance and invalidation bindings pass
  the reviewer-competence evaluator; the issuer has separately accepted that
  packet under its current external authority policy.
- Safety and architecture reviewers are eligible, distinct from the
  implementation owner and from each other.
- Each reviewer has a current baseline-competence result and an actual
  `reviewer-assignment-observation/v1` receipt binding runtime identity, Task,
  Dispatch, instruction acknowledgement, methods/scenarios, candidate
  relationship, output and settlement.
- One `reviewer-pair-admission/v1` result binds both observations, compares
  model/prompt/source/harness/dataset inputs, and reports
  `ready_for_eligibility_issuance` before the external issuer acts.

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
- select SAFE/ARCH goals from actual candidate impact signals; retain scenario,
  evidence and tradeoff summaries while keeping prompt bodies, transcripts and
  private reasoning outside settled artifacts.

## Completion Contract

- both required review lenses have eligible reviewer records and are
  exact-candidate/policy/evidence bound;
- competence evidence remains current for the exact catalog, Knowledge
  Projection, source set, runtime identity, assignment and disclosed
  model/prompt/source/harness/dataset correlations;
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
python3 artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts/check_reviewer_competence.py \
  --input <reviewer-competence-assessment.json>
python3 artifacts/loop-architecture/package/reviewer-competence-evaluation-contract/scripts/check_reviewer_qualification.py \
  --input <baseline-assignment-or-pair-packet.json>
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
