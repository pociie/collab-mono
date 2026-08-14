# Routing Decision Intelligence Expansion

- Plan status: `selected`
- Plan generation: `1`
- Owner: `six-mode-routing-contract-owner`
- Parent delivery: `Draft PR #91`
- Governing objective revision: `user-request-2026-08-14-routing-expansion`
- Change-impact decision: `approve_pause_and_replan`
- Impact packet digest: `ab1956e9c5b59bceef1d2b65bbfd988755ad591ebd379003c55af2fe6837962a`

## Purpose

Extend the accepted six-mode operation work with broad-work routing facts,
mode-before-architecture decision criteria, non-authoritative indicators, and
machine-checked consistency. This is one bounded corrective successor to the
stacked PR; it does not reopen or relabel the blocked Phase 3 runtime smoke.

## Owned Scope

- a report-only routing-policy catalog for twelve work purposes, six modes, and
  six registered agent architectures;
- common mode-operation and pre-route governance plus the pre-route hook;
- reusable routing decision knowledge and the Collab project composition;
- catalog registration, consistency checker, and negative tests;
- this plan document.

Source runtime implementation, effect-authority enforcement, provider behavior,
accepted metric thresholds, mutable phase state, and retry of the unchanged
Orca completion blocker are outside scope.

## Operation Contract

Use the isolated child worktree `six-mode-routing-expansion` with one writer and
integrate vertically into its direct parent branch. Work purpose never selects
a mode. Preserve required structural/readiness dimensions and
non-compensatory blockers, select the smallest complete structural mode, then
select the simplest compatible architecture with minimum activation evidence.

Indicators preserve component observations and remain `report_only` with
`authorityEffect: none`. They cannot authorize effects, override blockers,
prove pattern activation, advance a phase, or accept an outcome.

## Completion Contract

- all twelve purposes have routing concerns and eligible modes;
- all six modes have predicates, disqualifiers, and valid transition targets;
- all six patterns have compatible modes, signals, activation evidence, and
  disqualifiers;
- routing policy prevents purpose-only, score-over-blocker, and
  architecture-before-mode selection;
- knowledge and project reference pages make the criteria, derived views,
  optimization, limitations, and refresh triggers discoverable;
- focused negative tests, knowledge/reference fitness, loop checks, diff checks,
  and repository fitness pass on the exact candidate.

## Validation

```sh
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs --json
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py --strict
git diff --check
npm run fitness
```

## Stop, Recovery, And Delivery

Stop on authority widening, runtime implementation coupling, unowned overlap,
an unresolved catalog mismatch, or failed exact validation. Preserve the parent
commit as the recovery anchor, restore only owned paths if necessary, and rerun
only invalidated focused checks before the full ladder.

After validation, commit the child contribution, run settlement and integration
preflight, integrate into the direct parent PR branch, push that branch, and
update Draft PR #91. Do not open an external PR from the child branch.
