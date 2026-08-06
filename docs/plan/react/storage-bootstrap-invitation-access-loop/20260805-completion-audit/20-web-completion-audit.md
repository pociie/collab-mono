# Web Completion Audit

Date: 2026-08-05

Decision: **REJECT**

The current dirty worktree proves criteria 1, 5, 8, 13, and 18. It does not
prove the loop complete. Criterion 17 is contradicted by the returning
project-context UI in `App.tsx`, which is part of the accepted onboarding
contract but still uses a feature-local literal card/control foundation.
Criterion 19 is insufficient because the only current browser report is a
prior lead, explicitly covers a representative subset rather than the
accepted state matrix, and has no independently reproducible browser or
capture artifact in this audit.

This is a completion-audit rejection, not a claim that the principal startup,
invitation, session, or capability source paths are broken. No live provider,
external service, browser server, or mutation fixture was used.

## Provenance

```text
execution_mode: orca_orchestration
executor: Web completion auditor
task_or_agent_ref: task_4776271340aa / ctx_8d8505d7c2cc
started_at: 2026-08-05T20:15:02+09:00
completed_at: 2026-08-05T20:28:00+09:00
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/20-web-completion-audit.md
provenance_check: dispatch-show matched the task, dispatch, assignee terminal, and active dispatched state before review
```

The active plan, the completion-audit shared packet, current source and tests,
the accepted Phase 5 design contract, and prior Phase 9 Web/browser reports
were inspected. Earlier reports were treated as leads and were not accepted as
standalone proof.

## Criterion Decisions

| #   | Classification   | Current authoritative basis                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **PROVEN**       | `StartupGate` reads coarse bootstrap status first, reads the session only after status resolves, renders the stable Welcome action, and branches `uninitialized` to protected setup only after `시작하기` (`apps/web/react/src/features/onboarding/StartupGate.tsx:28-48`, `:58-93`, `:112-151`, `:153-170`). Workspace loading remains below authenticated personal-context resolution in `App.tsx:360-394`. Bootstrap controller/source tests passed in this audit.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 5   | **PROVEN**       | The owner UI preregisters prospective identity and role, issues, lists, rotates, revokes, and recovers invitations (`InvitationIssueForm.tsx:45-96`; `InvitationAdministration.tsx:121-217`, `:249-397`). Only issue/rotation returns `OneTimeInvitationCodeDto`; the later administration item has no plaintext field (`security-http.contracts.ts:173-197`, `:226-232`). The one-time dialog clears its code before closing/unmounting (`OneTimeInvitationCodeDisplay.tsx:25-67`, `:83-141`). Focused Admin invitation tests passed.                                                                                                                                                                                                                                                                                                                                                                    |
| 8   | **PROVEN**       | Every opaque-session read reprojects the principal from the current Team directory; a missing principal revokes the session (`admin-security-application.service.ts:112-125`, `:414-478`). The browser session projection carries current memberships, allowed project IDs, and capability axes. Before changed authority is published, Web cancels and removes every protected principal-context query (`use-session-query.ts:15-68`, `:90-113`). The focused allowed-to-denied publication test and non-live authorization matrix passed.                                                                                                                                                                                                                                                                                                                                                               |
| 13  | **PROVEN**       | Web renders the picker only when the safe ready status projects `accessMode === 'dev-picker'` (`StartupGate.tsx:153-172`). Admin returns non-enumerating `404` from `/auth/users` and `/auth/login` outside that mode (`auth.controller.ts:34-69`, `:97-103`), and runtime configuration rejects production dev-picker plus development mode without the explicit enable flag (`security-control.composition.test.ts:112-136`). These tests passed in this audit.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 17  | **CONTRADICTED** | The new Welcome/setup/invitation/team-admin/storage surfaces use semantic Display System tokens, responsive rules, stable selectors, focus handling, and reduced-motion overrides. However, the accepted onboarding route matrix includes `project-context`, and the current returning/invited-user project selection still renders through `ProjectSetupScreen` and `GateMessage` (`App.tsx:160-303`, `:360-379`). Their shared local foundation hardcodes spacing, a `14px` radius, `38px` controls, literal font sizes/weights, and `#fff` foreground (`App.tsx:29-61`, `:224-299`). It also has no `data-component="project-context"` selector. That is the feature-local duplicate design grammar criterion 17 forbids, and it directly conflicts with the accepted Phase 5 project-context component/token/selector contract.                                                                       |
| 18  | **PROVEN**       | `30-phase5-design-readiness.md` materializes the audience/primary-action design brief, authority and route matrices, component contracts, token-use map, async/error matrix, responsive rules, stable selector map, and visual review matrix (`:73-748`). The corresponding fan-in explicitly accepts those artifacts as the UI implementation contract (`20260727-phase3-reconciliation-phase4a/80-fan-in-report.md:66-77`) before the later React implementation report and browser review.                                                                                                                                                                                                                                                                                                                                                                                                             |
| 19  | **INSUFFICIENT** | The accepted design contract requires the `VP-01` through `VP-18` state matrix plus a legal mode/theme × font × scale sweep (`30-phase5-design-readiness.md:535-606`). The prior browser report is a useful lead and records selected Welcome, invitation, recovery, member, storage, theme/font/scale, focus, motion, and overflow observations. It also explicitly says it is not pixel parity and that browser-native 200% zoom and the complete theme/font/density/breakpoint/state product remain unavailable (`70-browser-e2e-evidence.md:5-16`, `:92-113`, `:175-184`). This audit was restricted to non-live checks and found no component/browser test harness or capture artifacts that independently prove the accepted matrix. Missing runtime proof is not successful completion. The project-context source contradiction under criterion 17 also prevents visual completion of that state. |

No assigned criterion is `NOT_APPLICABLE`.

## Blocking Findings

### W-01 — Project context retains a duplicate onboarding foundation

The accepted design contract names project context as an onboarding route and
requires `project-context` selectors, semantic Display System tokens, a 44px
target, and reviewed loading/empty/selection states. Current source instead
reuses the old `gateShell`, `gateCard`, and `gateButton` literal style objects.
This is not merely missing browser proof: it is a current source contradiction
to criterion 17.

Smallest correction scope:

- migrate `ProjectSetupScreen` and its loading/error states to the semantic
  onboarding component/CSS grammar;
- add the accepted `project-context` component and slot/state selectors;
- preserve the existing server-authorized navigation/dashboard reads and
  avoid widening this into an `AppFrame` redesign;
- re-run the scoped Web checks and review the project-context states before
  claiming criterion 17.

### W-02 — Accepted visual matrix is not materialized as current proof

The prior semantic browser review is representative evidence, not the accepted
matrix. This audit could not independently reproduce keyboard, focus,
reduced-motion, viewport, theme, font, type-scale, and dynamic-difference
coverage for every accepted state. This is classified `INSUFFICIENT`, not a
source failure for the already reviewed Welcome, invitation, team-admin, and
storage surfaces.

Smallest evidence closure:

- select a non-live local browser/component harness owned by one serial lane;
- exercise the accepted sentinel rows, including project context and the
  required keyboard/focus/reduced-motion states;
- materialize a capture/measurement manifest with sensitive regions excluded
  and dynamic values declared separately from design drift;
- record browser-native zoom as unclaimed if it remains unavailable rather
  than treating CSS `zoom` as equivalent.

## Accepted Current Source Evidence

- Startup is status-first and keeps workspace queries below authenticated
  context.
- Invitation plaintext is one-time, uncached, absent from later read models,
  and cleared at the dialog boundary.
- Session refresh reprojects current memberships/capabilities and clears
  protected caches before publishing lost authority.
- Dev-picker rendering and server endpoints are both explicit-mode-only.
- Scoped onboarding, invitation, team administration, forbidden, recovery,
  and storage CSS uses semantic tokens. The literal/legacy scan found no
  feature-local hex/RGB palette, numeric font/radius/shadow scale, `stm-*`,
  `cs-spinner`, or `--fs-*` dependency in those scoped modules.
- Stable selectors, sensitive-region markers, focused error summaries,
  polite status regions, 44px controls, responsive rules, and reduced-motion
  overrides exist across the reviewed scoped modules.

These accepted findings do not override W-01 or supply the missing runtime
matrix in W-02.

## Validation

| Command                                                                                                                               | Result                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config apps/web/react/vite.config.ts` over Web HTTP, session-transition, member-resource, and member-workflow tests | **Passed:** 4 files, 8 tests.                                                                                                                                           |
| `npx vitest run` over Admin auth controller, invitation administration controller, and security-control composition tests             | **Passed:** 3 files, 17 tests.                                                                                                                                          |
| `npx vitest run` over Admin bootstrap controller, invitation administration service, and security HTTP contract tests                 | **Passed:** 3 files, 12 tests.                                                                                                                                          |
| Non-live E2E Vitest over `authorization-matrix.test.ts` and `storage-outage-recovery.test.ts`, with all live flags unset              | **Passed:** 2 files, 7 tests.                                                                                                                                           |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                                | **Passed.**                                                                                                                                                             |
| `npm --prefix e2e run typecheck`                                                                                                      | **Passed.**                                                                                                                                                             |
| `npm --prefix apps/web/react run lint`                                                                                                | **Passed with 0 errors and 4 warnings**, including one existing `App.tsx` hook-dependency warning.                                                                      |
| `npm --prefix apps/web/react run format:check`                                                                                        | **Failed:** 176 existing source files are not Prettier-clean. This broad dirty-worktree result is not attributed solely to this Web completion lane.                    |
| Targeted Prettier check over the assigned Web source areas                                                                            | **Failed:** `redeem-invitation.ts`, `storage/adapter-meta.ts`, and `storage/types.ts` are not Prettier-clean. No file was reformatted because the audit is report-only. |
| Static semantic/literal/selector scan over onboarding, team administration, and storage                                               | **Passed for the scoped new surfaces;** separately identified W-01 in `App.tsx`.                                                                                        |

Build was not rerun because it writes generated outputs and this dispatch may
write only its report. The no-emit typecheck and focused tests provide the
non-mutating source gates for this lane.

## Residual Risk And Final Disposition

The focused tests are strong source evidence but are not a DOM accessibility
or visual matrix. Prior browser observations cannot independently repair that
gap, and the current project-context literal foundation is an actual source
defect rather than an evidence-only residual.

**REJECT.** Criteria 1, 5, 8, 13, and 18 are proven. Criterion 17 is
contradicted and criterion 19 is insufficient. The loop's Web/UI completion
claim should not be accepted until W-01 is corrected and W-02 is materialized
or the accepted visual contract is explicitly revised by the owning
coordinator.

## Coordinator Lifecycle Amendment

This appendix normalizes the plan-required packet fields without changing the
worker's `REJECT` decision or relabeling its Task. The worker materialized this
report, but `task_4776271340aa` is authoritatively `failed` because its final
lifecycle capability was rejected.

```text
execution_mode: orca_orchestration
executor: Web completion auditor
task_or_agent_ref: task_4776271340aa / ctx_8d8505d7c2cc
started_at: 2026-08-05T20:15:02+09:00
completed_at: 2026-08-05T20:28:00+09:00 (report); task failed at 2026-08-05T11:33:01.230Z
files_written: 20-web-completion-audit.md
provenance_check: dispatch provenance is verified; worker_done was rejected with dispatch_capability_invalid and is not represented as completion
evidence_inspected: active plan, shared packet, current onboarding/project/invitation/administration/storage source and tests, Display System contracts, accepted design readiness, and prior browser evidence named above
accepted_findings: criteria 1, 5, 8, 13, and 18 in Accepted Current Source Evidence and Criterion Decisions
rejected_or_non_applicable_findings: criterion 17 source contradiction; no assigned criterion was non-applicable
unresolved_or_stop_findings: W-01 project-context correction and W-02 exact visual matrix in Blocking Findings
validation_refs: focused Web/Admin/E2E checks, typecheck, lint, formatting, and static scans in Validation
residual_risk: missing exact DOM/browser matrix and pre-existing full-package formatting drift in Residual Risk And Final Disposition
```
