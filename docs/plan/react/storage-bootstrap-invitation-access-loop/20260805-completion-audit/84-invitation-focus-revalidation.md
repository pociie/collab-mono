# Invitation Entry Focus Revalidation

Date: 2026-08-05

Decision: **ACCEPT**

The invitation-entry correction closes the criterion-17 defect selected by
report 82. The corrected stylesheet no longer uses `--focus-ring` or
`--tracking-wide`; it uses the existing `--primary` and `--tracking-label`
roles without changing Display System or shared Web token sources. The
focusable heading, error, and success targets retain a valid semantic outline
with offset, and the target-size, error-linkage, responsive, reduced-motion,
and sensitive-value contracts remain intact.

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: invitation focus revalidator
task_ref: task_d2840ac0e66c
dispatch_ref: ctx_26421bc2471b
run_ref: run_f01776ca46f6
files_written:
  - docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/84-invitation-focus-revalidation.md
```

Current source, loaded token definitions, and fresh commands determined this
decision. The later successful `worker_done` signal is the authoritative
dispatch settlement.

## Evidence And Findings

- Active-plan criterion 17 requires onboarding and administration UI to use
  Display System semantic tokens and established interaction grammar without a
  feature-local design foundation. Report 82 rejected the invitation surface
  because its focus declaration referenced undefined `--focus-ring` and its
  eyebrow referenced undefined `--tracking-wide`.
- `invitation-code-entry.module.css:50-55` now gives the programmatically
  focusable heading, error, and success nodes
  `outline: 2px solid var(--primary)` with `outline-offset: 2px`. This matches
  the accepted neighboring setup focus grammar and remains valid after the
  local native-outline reset.
- `InvitationCodeEntry.tsx:44-53` still focuses the heading on mount and the
  result target when an error or completion appears. The heading, alert, and
  completed status retain `tabIndex={-1}` and their focus refs.
- The eyebrow now uses defined `--tracking-label`. The canonical Display
  System defines that role, `--primary`, and the other consumed semantic roles.
  Canonical and shared Design System CSS mirrors compare equal, and the token
  sources have no diff; no global token was added.
- The complete relevant-surface scan enumerated every `var(--*)` reference in
  project context, setup, invitation entry, team administration, and storage
  CSS. Against the nine Display System/shared CSS files Web actually loads,
  plus local surface definitions, it found **64 used custom properties and 0
  unresolved**.
- A broad authored-CSS query found one pre-existing, unrelated
  `--focus-ring` reference in legacy `.stm-plugin-*` rules in
  `apps/web/shared/styles/settings-modal.css:897-902`. It is outside the
  invitation correction and report 82's five-surface inventory, does not match
  the invitation DOM, and was not introduced or changed here. This decision is
  intentionally limited to the selected invitation-entry correction.

## Retained Contracts

- The input retains a `46px` minimum height; primary and secondary buttons
  retain `44px` minimum heights. Pending/completed submission remains disabled,
  and retry remains a separate non-submit action.
- The input remains labelled and links help plus conditional error text through
  `aria-describedby`; it exposes `aria-invalid`. The error remains a focusable
  alert, and completion remains a focusable polite atomic status.
- The narrow layout still makes both actions full width. Reduced-motion still
  removes the primary transition and pending animation.
- Plaintext remains confined to the mounted input/local state and sensitive
  ref, is marked `data-visual-sensitive="true"`, and is cleared after the
  single redemption request and on unmount. It is absent from selectors,
  storage, URLs, logs, query keys, and feedback copy. Transport ambiguity still
  retries session confirmation rather than resending the code.

## Validation

| Command or check                                                                                                         | Result                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `npm --prefix apps/web/react run typecheck`                                                                              | **PASS** — both Web TypeScript configurations completed with `--noEmit`.                                      |
| `npm --prefix apps/web/react run lint`                                                                                   | **PASS** — 0 errors and 3 unrelated retained warnings.                                                        |
| `npm --prefix apps/web/react run build`                                                                                  | **PASS** — all five Vite stages completed; the informational 627.36 kB client-chunk advisory remains.         |
| `npx vitest run --config apps/web/react/vite.config.ts apps/web/react/src/application/queries/use-session-query.test.ts` | **PASS** — 1 file, 2 tests. No invitation component/redemption test exists in the current Web test inventory. |
| Targeted Prettier over report 84                                                                                         | **PASS**.                                                                                                     |
| Loaded-CSS used-vs-defined scan over five relevant surfaces                                                              | **PASS** — 64 used, 0 unresolved.                                                                             |
| Bounded static focus/accessibility/sensitive-value assertions                                                            | **PASS** — 9 checks.                                                                                          |
| Canonical/shared token-source diff and mirror equality                                                                   | **PASS** — no token-source diff; mirrors equal.                                                               |

Lint retained the two existing `ToolsPanel.tsx` hook warnings and the existing
`PresetToolRuntimeProvider.tsx` Fast Refresh warning. The nine static assertions
covered rejected-token removal; the shared heading/error/success focus rule and
offset; programmatic focus refs and `tabIndex`; input target and linked
help/error semantics; button targets and disabled behavior; narrow and
reduced-motion behavior; sensitive-value/selector hygiene; and the single
uncached same-origin redemption boundary.

## Disposition

**ACCEPT.** The invitation-entry semantic-token and visible-focus defect from
report 82 is closed without a global token addition, and the requested adjacent
contracts remain intact. This report does not broaden its decision to criterion
20 lifecycle closure, browser visual-matrix completion, or unrelated legacy
settings-modal styling.

## Coordinator Provenance Amendment — 2026-08-06

```text
execution_mode: orca_orchestration
executor: Codex invitation focus revalidation worker
task_or_agent_ref: task_d2840ac0e66c / ctx_26421bc2471b
started_at: 2026-08-05T12:24:48Z
completed_at: 2026-08-05T12:33:27.741Z
files_written: this report
provenance_check: valid successful worker report msg_d2b01211f74d matches the task, dispatch, terminal, and report
evidence_inspected: report 82 finding, invitation entry CSS surfaces, Display System token definitions, focus behavior, and bounded scans
accepted_findings: five relevant surfaces use resolvable semantic tokens and preserve a visible focus outline and adjacent contracts
rejected_or_non_applicable_findings: criterion-20 closure, browser matrix completion, and unrelated settings-modal styling were not included
unresolved_or_stop_findings: none within the invitation-focus correction scope
validation_refs: Web package gates and 64-used/zero-unresolved token scan recorded above
residual_risk: unrelated legacy settings-modal token usage remains outside this report
```
