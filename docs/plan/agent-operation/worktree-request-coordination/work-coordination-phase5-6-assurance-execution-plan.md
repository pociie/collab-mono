# Work Coordination Phase 5/6 Assurance Execution Plan

Document role: `selected_assurance_execution_plan`.

Status: `selected-awaiting-candidate-freeze`.

Selected phase contracts:

- [Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md)
- [Phase 5 — Independent Safety And Architecture Review](./phases/phase-5-independent-safety-architecture-review.md)
- [Phase 6 — Governance Acceptance](./phases/phase-6-governance-acceptance.md)

Mutable Task, Dispatch, reviewer, decision-gate and receipt state belongs in
Orca and `.collab/**`, not in this plan. Phase state changes only through a
digest-bound transition record after workers and worktrees settle.

## Outcome

Independently validate the corrected Phase 4 candidate, issue reviewer
eligibility under an explicit authority policy, complete distinct safety and
architecture reviews, reconcile Phase 5, and prepare the exact Phase 6 risk
decision. Phase 6 completes only if a current governance owner explicitly
accepts or rejects the exact reviewed bundle; orchestration completion cannot
stand in for that decision.

Six-mode transition, canary/release deployment, runtime activation,
installation, observed-state convergence, provider mutation,
`apps/components/core-domain/agent-runtime`, push and pull-request delivery are
excluded.

## Frozen Starting Point And Isolation

- Phase 4 implementation candidate commit:
  `4b5d15cfbd29ce38bc1b340db2e977c289691710`;
- candidate tree: `588395abaa7e709685dbe551a52131830e04ce14`;
- preserved implementation worktree:
  `work-coordination-agent-authority` in read-only settlement state;
- selected successor worktree:
  `work-coordination-phase5-6-evidence`, created as an isolated child at the
  exact candidate commit;
- planning preflight: clean checkout, `allow_single_writer`;
- integration target: the selected successor branch only; external delivery is
  not selected.

The source-backed knowledge refinement and this plan form one bounded
pre-assessment correction. After they are committed, that successor commit and
tree become the exact candidate for all verification and reviews. Any later
tracked change invalidates those receipts and returns execution to candidate
freeze.

## Authority And Independence Assumptions

- agent profiles are responsibility definitions, not authority roots;
- Orca is the lifecycle coordinator and evidence router only;
- `worker_done`, terminal separation and agent labels have no assurance effect;
- the knowledge verifier differs from the implementation owner and knowledge
  author, has read-only candidate access and discloses material correlations;
- the eligibility issuer differs from both reviewers and applies a separately
  identified, current policy;
- safety and architecture reviewers differ from one another and from the
  implementation owner;
- a governance delegate may decide only under a current external delegation;
  otherwise it prepares the packet and the external governance owner resolves
  a decision gate.

The 2026-08-16 requester directive selects this assessment workflow and permits
bounded agent coordination. It does not pre-accept residual risk for a future
exact evidence bundle and therefore cannot be used as the Phase 6 decision.

## Evidence Bundle Layout

The settled runtime bundle uses:

```text
.collab/artifacts/work-coordination-phase5-6-evidence/<run-id>/
  candidate/subject.json
  knowledge/verification-receipt.json
  phase4/independent-acceptance.json
  eligibility/safety-eligibility.json
  eligibility/architecture-eligibility.json
  reviews/safety-review.json
  reviews/architecture-review.json
  phase5/transition-record.json
  governance/decision-request.json
  governance/decision-receipt.json
  phase6/transition-record.json
  settlement/resource-settlement.json
```

Receipts are sanitized and immutable after settlement. Provider handles, raw
prompts, transcripts, private reasoning and credentials remain outside them.

## Execution DAG

### Gate A — Candidate Freeze

1. Run focused assurance, promotion, snapshot, shadow and recovery tests.
2. Run strict loop, knowledge, composition and repository fitness checks.
3. Commit the source-backed knowledge refinement and this plan.
4. Record exact commit/tree plus policy, governing-contract and evidence-bundle
   digests. No reviewer begins before this checkpoint.

### Gate B — Independent Phase 4 Acceptance

1. Dispatch the independent knowledge verifier read-only against the exact
   checkpoint.
2. Require claim/source coverage, qualification, relationship and correlation
   evidence; `revise` or `quarantine` returns to Gate A.
3. Dispatch a distinct Phase 4 independent validator after accepted or
   accepted-with-limitations knowledge verification.
4. Retain every limitation and advance only from an exact-subject transition
   record after both workers settle.

### Gate C — Eligibility Issuance

1. Bind the issuer to the reviewer-eligibility authority policy and exact
   candidate.
2. Evaluate competence, authorship, candidate mutation, organization,
   authority, conflicts, incentives and model/prompt/source/harness/data
   correlations separately for each lens.
3. Issue two distinct, expiring eligibility receipts. Missing or stale external
   authority keeps Phase 5 blocked and does not consume a review retry.

### Gate D — Parallel Independent Reviews

After Gate C, run safety and architecture review in separate child worktrees.
Both are read-only for tracked candidate paths and own disjoint runtime receipt
paths.

- Safety evaluates authority escalation, privacy, fail-open boundaries, known
  false negatives, false completion, recovery, retries and operator misuse.
- Architecture evaluates responsibility allocation, domain/application/
  adapter/composition boundaries, deterministic completeness and unknown
  semantics, overflow, maintainability and observability.

Each review returns `accepted`, `accepted_with_limitations`, `revise` or
`rejected`, exact bindings, findings, limitations and invalidation triggers.

### Gate E — Phase 5 Reconciliation

The integration owner verifies both eligibility and review receipts, reruns the
assurance-control-transition checker and records one Phase 5 transition. A
missing lens, candidate drift, reviewer reuse, hard false negative,
`revise`/`rejected` result or unsettled resource prevents fan-in. Success is
`ready_for_governance_acceptance`, not risk acceptance.

### Gate F — Phase 6 Governance Decision

Prepare one exact decision request containing the candidate/policy/evidence
digests, accepted knowledge/reviews, residual risks, retained limitations,
requested `report_only + shadow + fail_open` profile, prohibited effects,
rollback triggers, review triggers and expiry.

The governance owner or a delegate with current external authority must
explicitly select `accepted`, `rejected` or `deferred/pending`. The coordinator
must not resolve this gate by inference. Acceptance is permission evidence only;
activation remains `not_selected` and no deployment or six-mode successor is
created.

## Validation Contract

```sh
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-agent-authority-contract/scripts \
  -p 'test_*.py'
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-control-transition-contract/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/loop-architecture/package/assurance-agent-authority-contract --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
node governance/documentation/artifact-knowledge-fitness.mjs
node artifacts/loop-architecture/scripts/check_agent_composition.cjs
npm run fitness
git diff --check
```

Review workers additionally reproduce the Phase 4 checks selected by their
lens. A checker result validates packet structure only and never proves the
truth of external identity, competence, relationship or authority evidence.

## Stop, Retry And Replan

Stop on candidate or policy drift, an overlapping writer, self-verification,
self-issuance, reviewer reuse, unknown material correlation, missing competence,
stale authority, a known hard false negative, lost limitation, or an attempted
activation/external effect. Preserve the last exact candidate and receipts.

One correction is allowed for a changed finding fingerprint. An unchanged
rejection or external-authority blocker follows the phase replan policy instead
of creating equivalent Tasks. Governance unavailability leaves the exact Phase
6 request pending; it does not turn an assessment recommendation into approval.

## Completion And Settlement

Phase 5 completes only with two eligible, independently accepted exact-subject
reviews and a settled transition record. Phase 6 completes only with an
explicit current-authority decision bound to that same bundle plus final
worktree/resource settlement. If the decision is pending, the honest terminal
state is `ready_for_governance_decision`, with no phase-completion claim.
