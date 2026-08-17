# Phase 10: Scope Replan And Runtime Fence

- Phase ID: `phase-10-scope-replan-and-runtime-fence`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `six-mode-contract-and-agent-review-owners`
- Predecessor phase: `none`
- Successor phase: `phase-20-offline-routing-corpus-and-evaluation`
- Canonical state ref: `.collab/memory/six-mode-non-runtime-readiness-and-review-hardening/phase-10/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Select a supplemental non-runtime plan, freeze the accepted inputs, establish a
machine-checkable runtime fence, and prepare the reusable offline evaluation
contract without changing or completing the held predecessor roadmaps.

## Entry Gate

- the accepted input commit/tree and both predecessor acceptance receipts are
  resolvable;
- the worktree settlement decision permits exactly one writer;
- Git status is clean at the recorded checkpoint;
- the current routing decision selects bounded `loop` operation with
  `authorityEffect: none`;
- product runtime and external effects remain prohibited.

## Inputs And Evidence

- accepted six-mode and agent-review Phase 10 artifacts and local transitions;
- AI execution routing policy and six-mode project reference;
- workflow/loop/agent responsibility and pre-route governance;
- prompt-design quality knowledge and prompt-engineering contract;
- engineering operating model, worktree settlement, phase, privacy, and
  observability contracts;
- current repository, worktree, HEAD/tree, target, terminal, and comment state.

## Owned Scope

- create this roadmap and all exact successor phase contracts;
- create the report-only offline evaluation package structure;
- include one representative structural example that validates the package
  shape without becoming accepted Phase 20 corpus evidence;
- define an allow/deny path policy and deterministic candidate diff checker;
- bind accepted input and governing contract digests;
- record current routing, settlement, validation, retry, rollback, and handoff
  boundaries;
- correct stale local Orca status projection without changing Git authority.

## Non-Scope

- product source, runtime integration, live prompt evaluation, adapters,
  composition, persistence, telemetry, provider/model routing, dispatch,
  admission, enforcement, control promotion, hold release, external delivery,
  or predecessor Phase transition;
- modifying prompt bodies or storing private execution material;
- accepting corpus labels or coverage as Phase 20 evidence, implementing Phase
  30 positive review cases, Phase 40 observation evidence, or the Phase 50
  acceptance decision before selection.

## Allowed Task Kinds

- one `contract_writer` in the current settled dedicated worktree;
- read-only `source_evidence_review` and `scope_review` after a candidate exists;
- one bounded correction for each changed plan, path-policy, schema, or checker
  fingerprint;
- one `transition_only` task after exact-candidate validation and settlement.

## Execution Contract

Use a serialized pipeline: accepted-input inventory -> roadmap and phase
contracts -> path policy/schema/checker -> focused tests -> immutable candidate
-> independent validation -> transition. The checker is report-only evidence;
it does not install a runtime hook or grant mutation authority.

## Observation

Record input identity, policy and document digests, changed/allowed/denied paths,
finding codes, checker coverage, validation outcome, candidate identity, review
disposition, transition eligibility, and per-resource settlement. Keep runtime
handles and absolute local paths in private state only.

## Completion Contract

- all five phase documents pass the phase-plan checker;
- accepted predecessor candidates remain unchanged and held;
- the package entry document, path policy, schema, checker, tests, and initial
  example skeleton are structurally valid;
- the diff checker accepts only the declared Phase 10 paths and rejects a
  representative runtime path;
- no `apps/**`, runtime, root manifest, CI, deployment, or environment path is
  changed;
- exact-candidate validation and independent review are accepted;
- all phase-owned resources settle before successor readiness.

## Stop Conditions

Stop on accepted-input drift, denied-path change, plan/successor ambiguity,
authority widening, runtime effect language, schema/checker mismatch, unknown
worktree ownership, stale lifecycle evidence, or exhausted retry limits.

## HITL Conditions

Require HITL for any request to alter predecessor transitions, release a runtime
hold, waive a denied path, change authority or public compatibility, accept
residual privacy risk, or proceed without an independent validator.

## Worker Settlement

Do not transition while a Phase 10 task, terminal, review, correction,
contribution, validation, or lifecycle projection is pending or unknown. The
existing user shell and other-phase resources must be classified separately from
phase-owned resources.

## Validation

```sh
node artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/test_check_six_mode_offline_evaluation.cjs
node artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/check_six_mode_offline_evaluation.cjs --policy-only --pretty
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening --strict
git diff --check
npm run fitness
```

Run the path fence against the accepted input commit after the Phase 10
candidate is materialized.

## Retry And Replan

Permit one correction for each changed plan, path policy, schema, checker, link,
or fitness fingerprint. Two identical rejections close that route. Three Phase
10 rejections require a revised phase and HITL.

## Blocked External Policy

Record an unavailable owner, validator, contract, or worktree capability with
its source, digest, limitation, and wake condition. An unchanged blocker creates
no equivalent task; a changed digest permits one reassessment only.

## Transition And Successor

Complete Phase 10 and make the exact Phase 20 revision ready only from a
digest-bound transition that names the immutable candidate, independent
validation, unchanged predecessor holds, and complete settlement. It must not
activate either predecessor runtime Phase 20.

## Rollback

Revert only the new supplemental roadmap/package candidate to the accepted input
checkpoint. Preserve the predecessor acceptance evidence and runtime holds; do
not remove the worktree or rewrite unrelated history.

## Evidence

Evidence includes accepted input refs/digests, routing and settlement decisions,
roadmap/phase digests, path-policy and schema digests, checker/test receipts,
candidate commit/tree, independent review, and transition/settlement receipts.

## Outputs

- selected supplemental non-runtime roadmap and five phase contracts;
- runtime-path allow/deny policy and report-only checker;
- initial offline evaluation package structure;
- Phase 10 immutable candidate and transition or typed blocker/replan record.
