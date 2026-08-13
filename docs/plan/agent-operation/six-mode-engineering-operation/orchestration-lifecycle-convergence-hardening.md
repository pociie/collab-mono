# Orchestration Lifecycle Convergence Hardening

- Plan status: `selected`
- Plan generation: `2`
- Owner: `orchestration-lifecycle-contract-owner`
- Predecessor evidence: `phase-3/lifecycle-review-block.json`
- Prior candidate: `4993dfb69589cbe012bafb058d580053ea97513a`
- User replan decision: `approve_pause_and_replan`, received `2026-08-14`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/lifecycle-hardening/`

## Purpose

Turn the repeated Orca completion-smoke fingerprint into the smallest reusable
provider-neutral controls that prevent transport acceptance, worker completion,
Dispatch closure, terminal disposition, and resource release from being
collapsed into one success state. Publish the report-only hardening as a stacked
Draft PR without claiming runtime enforcement or resolving the provider defect.

## Change Impact And Preserved Evidence

The new requirement changes the prior Phase 3 scope, governing contracts,
acceptance criteria, and validation ladder. The blocked Phase 3 evidence and
candidate commit remain immutable predecessors. This plan is a new generation;
it does not rewrite the accepted phase documents or relabel the failed smoke as
successful.

The repeated fingerprint is
`placement_and_input_acceptance_without_worker_done_or_releasable_terminal_resource`.
Equivalent Orca worker retries remain closed. The current checkout is clean,
contains the preserved candidate, and has one serialized writer.

## Owned Scope

- runtime execution provenance and convergence governance, checker, tests, and
  sanitized fixtures;
- phase-bound worker observation/projection schema, checker, tests, and
  sanitized fixtures;
- instruction execution admission schema/checker/test composition;
- six-mode orchestration activation language;
- pre-route, execution-supervision, worktree-settlement, and phase-gate hooks;
- tool-adapter capability vocabulary and Orca report-only example;
- loop-architecture registration and focused operating documentation;
- this plan document.

Shared source modules, product/runtime implementation, provider state, mutable
Run/Task/Dispatch records, knowledge/reference indexes, runtime enforcement,
merge, deployment, and destructive cleanup are outside scope.

## Execution Contract

Use one serialized local writer. Preserve v1 inputs as compatibility evidence
and add v2 semantics only where the new facts are required. Add failing
synthetic fixtures before strengthening each checker. Keep all checkers
report-only with `authorityEffect: none`; no checker may stop or release a
worker, advance a phase, or mutate a provider.

The normalized lifecycle is:

```text
placement -> transport accepted -> Task acknowledged -> executing
  -> output delivered -> worker_done accepted -> Dispatch terminal
  -> terminal disposition -> resource disposition
```

Every edge is independent. `worker-stop` is containment, not completion or
release. A release rejection after Dispatch stop is lifecycle divergence until
an owner-bound reconciliation explicitly classifies the remaining metadata.

## Completion Contract

- Runtime convergence v2 distinguishes Task acknowledgement, completion,
  Dispatch, terminal, release attempt, release result, and final disposition.
- Phase runtime projection distinguishes release rejection from successful
  release and from reconciled stale metadata.
- Admission v2 requires worker-side Task acknowledgement and composes a fresh
  capability probe plus runtime convergence evidence for orchestration.
- Pattern activation remains denied when the exact completion probe fails;
  coordinator-only fallback is valid only before activation.
- Hooks define capture, stop, reconciliation, and no-equivalent-retry timing.
- Synthetic positive and incident fixtures cover the repeated fingerprint.
- Focused tests, loop-architecture validation, diff checks, and repository
  fitness pass on the exact candidate tree.

## Validation

```sh
python3 artifacts/loop-architecture/scripts/test_check_runtime_operation_convergence.py
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_runtime_projection.py
node artifacts/loop-architecture/package/instruction-execution-admission-contract/scripts/test_check_instruction_execution_admission.cjs
node artifacts/loop-architecture/scripts/test_check_ai_execution_contract.cjs
node artifacts/loop-architecture/scripts/check_ai_execution_contract.cjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
git diff --check
npm run fitness
```

## Stop, Retry, And Rollback

Stop on provider-specific locators in portable fixtures, v1 compatibility
regression, checker authority expansion, inconsistent lifecycle vocabularies,
unowned overlap, or a changed external target. Do not create another Orca
worker for the closed fingerprint. Preserve the prior commit, checkpoint before
correction, restore only owned paths, and rerun the invalidated focused checks
plus the final ladder.

## Delivery

Commit one bounded candidate on the current branch, push it to `origin`, and
open a Draft PR targeting `agent/ai-execution-mode-operation` as required by the
accepted stacked-predecessor decision. The PR must describe the runtime defect,
report-only boundary, compatibility behavior, validation, and remaining Orca
product limitation. PR creation is delivery evidence, not merge or acceptance.
