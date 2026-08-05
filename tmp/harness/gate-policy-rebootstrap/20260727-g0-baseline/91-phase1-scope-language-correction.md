# Phase 1 Scope-Language Correction

## execution_provenance

- Orca task: `task_e730d34cb69f`.
- Orca dispatch: `ctx_146a96a8fb9a`.
- Worker terminal:
  `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9`.
- Coordinator terminal:
  `term_7c8b78a0-1940-48fe-a408-474f0e092dc0`.
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`.
- Base commit: `6e86d98054b9519833d67aa66eeb4f639274bfb1`.
- Completed at: `2026-07-27T03:31:50Z`.
- Toolchain: Python `3.9.6`, Node `v22.23.1`, npm `10.9.8`.

## evidence_reviewed

- Active plan, `Execution Scope Lock`:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`.
- Phase 0 fan-in:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/80-fan-in-report.md`.
- Independent Phase 1 validation:
  `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/90-phase1-validation-report.md`.

The scope lock keeps Track B P1-P4 features `not_selected`: an open support
lane alone cannot select product work, authorize a product edit, or justify
dispatch. The fan-in likewise rejects selecting or implementing a P1-P4
feature merely because its support gate is effective.

## exact_diff_intent

Only the explicit mode-aware branch of
`NextActionReport.repeat_stop_recommendation(...)` changes:

| Field | Before | After |
| --- | --- | --- |
| `recommendedResult` | `opened_module_feature_slice` | `support_lane_effectively_open_feature_not_selected` |
| `reason` | Said the effective support evaluation made a module feature lane available and directed continuation with packet constraints | States that candidate-static support lanes are available, product work is not selected, and explicit campaign capability or named feature selection remains required before dispatch |

The implementation selects the new label only when `mode_aware=True`. The
non-mode branch still returns `opened_module_feature_slice` when a legacy
priority gate allows product code.

The focused mode-aware JSON and Markdown assertions now require:

- `support_lane_effectively_open_feature_not_selected`;
- the unambiguous phrase `product work is not selected`;
- the dispatch boundary `required before dispatch`.

A focused regression assertion directly verifies that the non-mode
`repeat_stop_recommendation(...)` path continues to return
`opened_module_feature_slice`.

## unchanged_contracts

- `decisionGateSummary.productCodeAllowed` is unchanged.
- Evaluated and effective promotion decisions are unchanged.
- `wouldBlock` and `wouldBlockCandidates` mechanics are unchanged.
- Candidate-static P1-P4 lane definitions are unchanged.
- Default/no-argument report construction is unchanged.
- Runtime status remains `runtime_not_evaluated`.
- No campaign capability, named feature, product work, or runtime authority is
  selected by this wording correction.

## files_changed

1. `artifacts/loop-architecture/package/harness-engineering/scripts/harness_next_action_report.py`
2. `artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py`
3. `tmp/harness/gate-policy-rebootstrap/20260727-g0-baseline/91-phase1-scope-language-correction.md`

No runtime/product source, other Harness source/test, plan, prior report, root
configuration, or P1-P4 file was edited.

## validation_results

### Focused tests

| Command | Result |
| --- | --- |
| `PYTHONDONTWRITEBYTECODE=1 python3 artifacts/loop-architecture/package/harness-engineering/scripts/test_harness_next_action_report.py` | PASS, exit `0`, 10 tests |
| Full Phase 1 priority-policy focused suite | PASS, exit `0`, 5 tests |
| Full Phase 1 next-action focused suite | PASS, exit `0`, 10 tests |
| Full Phase 1 promotion-intake focused suite | PASS, exit `0`, 98 tests |

### Fitness and behavior

| Check | Result |
| --- | --- |
| `node governance/harness/harness-engineering-fitness.mjs` under Node 22 | PASS, `[harness fitness] ok` |
| Explicit development-open JSON | `recommendedResult=support_lane_effectively_open_feature_not_selected`; reason says product work is not selected and selection is required before dispatch; `productCodeAllowed=true` remains |
| Explicit development-open Markdown | New result label and scope sentence both present |
| `git diff --check` | PASS |

### Legacy byte compatibility

The current default outputs were streamed into SHA-256 and compared with the
corresponding `git show HEAD:<script>` implementation:

| Surface | Current | `HEAD` | Result |
| --- | --- | --- | --- |
| True no-argument Markdown | `342181449acea7f7c57cc0d38e2feabc173570114737076b4d35fab5e5ef299d`, exit `0` | same hash, exit `0` | byte-identical |
| Legacy JSON with no mode flags | `fcebccd5acaef58ce29a8d7aaec7b20e6cb89a3fe5b421b2e1ad77e94fe0e617`, exit `0` | same hash, exit `0` | byte-identical |

## result

The coordinator-required G1 scope-language correction is complete. An
effective development-open support lane is now reported as available but
unselected, and the output explicitly requires campaign capability or named
feature selection before dispatch. The correction does not change G1 policy
mechanics or authorize Track B, product, or runtime work.
