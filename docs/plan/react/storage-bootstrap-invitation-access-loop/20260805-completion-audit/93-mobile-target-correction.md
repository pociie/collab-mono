# Mobile Target-Size Correction

Date: 2026-08-06

Decision: **CORRECTED LOCALLY — COMPLETE MATRIX REVALIDATION PENDING**

## Execution Provenance

```text
execution_mode: coordinator_serial_correction
executor: root coordinator
run_ref: run_f01776ca46f6
task_or_agent_ref: coordinator follow-up after task_511d391e247f
source_finding: 92-browser-matrix-acceptance.md / VP-14
browser_page_id: 28d27e71-83ce-43fc-a0ce-b5fdd34e7be5
fixture_exec_session: 91586
vite_exec_session: 64807
```

`92-browser-matrix-acceptance.md` remains the immutable independent result of
the preceding run: 17 rows passed and VP-14 failed. This correction does not
rewrite that result or convert the targeted smoke below into complete matrix
acceptance.

## Accepted Finding

At the required `390x844` ready frame, the mobile menu control measured
`32x32px`. Seven other visible buttons in the first shell frame also had a
dimension below the accepted 44px narrow-control minimum. The failure was in
the real AppFrame and dashboard surface, not in fixture timing or selector
translation.

## Bounded Correction

- `apps/web/shared/styles/kit.css` now gives the shared mobile menu toggle a
  `44x44px` box, centers it in the existing 56px top bar, and reserves the
  matching leading space.
- `apps/web/react/src/features/layout/frame/app-frame.module.css` applies the
  44px minimum inline and block target to interactive AppFrame controls only at
  the existing `<768px` narrow breakpoint.
- No color, typography, spacing scale, radius, elevation, global token, route,
  data contract, fixture payload, or authorization behavior changed.

This keeps the correction in the established AppFrame/Display System grammar
instead of adding feature-local button exceptions.

## Targeted Isolated Runtime Evidence

The coordinator preflighted Web `5174` and fixture ports `3399` through `3406`
as free, then started only the bounded fixture and current-worktree Vite
process. Vite used the documented Team, Workspace, Chat, Report, and RSC
origin overrides. PID `2956` on CI Web `5173` and PID `3053` on CI Admin `3002`
were neither requested nor signalled.

The VP-14 profile was established before navigation: `390x844`, dark/Aurora,
SUIT/default, reduced motion, and the literal HttpOnly `vp-14` fixture cookie.
After the pending-to-ready transition, an exact-viewport reapplication and DOM
measurement returned:

```json
{
  "viewport": [390, 844],
  "menu": [44, 44],
  "small": [],
  "overflow": 0,
  "reduced": 0
}
```

The task-created page storage and cookies were cleared, only that page was
closed, and only sessions 91586 and 64807 were stopped. Ports `5174` and
`3399` through `3406` were free afterward; CI PIDs `2956` and `3053` remained
unchanged.

## Validation

| Check                                                                  | Result                                                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm --prefix apps/web/react run typecheck`                            | **PASS**                                                                                         |
| `npm --prefix apps/web/react run lint`                                 | **PASS** — 0 errors, 3 unrelated warnings                                                        |
| `npm --prefix apps/web/react run build`                                | **PASS** — existing chunk-size advisory only                                                     |
| `npm run typecheck`                                                    | **PASS**                                                                                         |
| `PYTHONPYCACHEPREFIX=/tmp/collab-port-profile-pycache npm run fitness` | **PASS**                                                                                         |
| Targeted Prettier for the changed CSS module and report 92             | **PASS**                                                                                         |
| Scoped `git diff --check`                                              | **PASS**                                                                                         |
| Exact VP-14 target/overflow/reduced-motion smoke on isolated ports     | **PASS**                                                                                         |
| `npm --prefix apps/web/react run format:check`                         | **FAIL** — 172 pre-existing package-wide files require formatting; no bulk rewrite was performed |

The legacy shared `kit.css` file does not currently satisfy standalone
Prettier. Its surrounding compact style was preserved to avoid an unrelated
whole-file rewrite.

## Residual Risk And Next Gate

The source contradiction found by report 92 is corrected and the exact failing
frame now passes targeted measurement. Criterion 19 still requires a fresh,
independent execution of the complete VP-01 through VP-18 matrix after this
change. Criterion 14 also retains the exact package-wide format gate failure.
The plan therefore remains `operating`.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: coordinator_serial_correction
executor: root coordinator
task_or_agent_ref: coordinator follow-up after task_511d391e247f / report 92
started_at: 2026-08-06 (date-level precision retained by this coordinator report)
completed_at: 2026-08-06 (date-level precision retained by this coordinator report)
files_written: apps/web/shared/styles/kit.css; apps/web/react/src/features/layout/frame/app-frame.module.css; this report
provenance_check: coordinator inspected report 92, applied the two scoped style corrections, ran exact isolated VP-14 smoke, and retained report 92 unchanged
evidence_inspected: report 92, shared mobile menu CSS, AppFrame narrow CSS, manifest and fixture contract, live isolated target measurements
accepted_findings: menu and all visible narrow AppFrame controls measured at least 44x44 with zero overflow and zero reduced-motion animation
rejected_or_non_applicable_findings: targeted smoke was not accepted as complete-matrix evidence
unresolved_or_stop_findings: fresh independent VP-01 through VP-18 matrix remained required
validation_refs: Web typecheck, lint, build, focused tests, targeted Prettier, exact VP-14 browser smoke, port cleanup
residual_risk: criterion 19 stayed open until independent complete-matrix acceptance
```
