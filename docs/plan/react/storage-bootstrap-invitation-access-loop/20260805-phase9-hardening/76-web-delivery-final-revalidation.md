# Phase 9 Lane C Web Delivery Final Revalidation

Date: 2026-08-05

Decision: **REJECT**

The second correction closes the source defects in R-04 through R-08: the
member editor has deterministic entry and return-focus owners and a complete
selector subtree, storage motion is static when reduced motion is requested,
the API-key reveal target is 44 by 44 CSS pixels, lifecycle states are
canonical, and the migrated storage components use scoped semantic tokens
without direct `stm-*`, `cs-spinner`, or `--fs-*` dependencies. The retained
bounded-error and sensitive-boundary criteria also remain source-accepted.

R-01 is not closed. The added helpers correctly cancel and remove the exact
protected query, but the capability-loss integration still permits the preset
router to unmount `TeamAdministrationPanel` before its cleanup effect can run,
and an ordinary `useSessionQuery` refetch replaces the session query directly
without invoking `applyAuthSessionTransition`. The focused tests exercise the
cleanup helpers in isolation and therefore do not prove the failing routed
transition.

This was a fresh read-only revalidation of the dirty worktree. No source, test,
configuration, manifest, active plan, existing report, or browser artifact was
edited; this report is the only file written. No external provider or service
was called.

## Scope

Read in full:

- immutable audit `30-web-delivery.md`;
- first correction `60-web-delivery-correction.md`;
- independent rejection `73-web-delivery-revalidation.md`;
- second correction `74-web-delivery-recorrection.md`; and
- coordinator browser/E2E evidence `70-browser-e2e-evidence.md`.

Reinspected the actual React query/session boundaries, preset capability
routing, member read/mutation workflows and tests, member administration and
confirmation components, bootstrap selector states, storage components and
scoped CSS, bounded HTTP behavior, and sensitive-selector inventory.

## Criterion Decisions

| Criterion                                    | Decision                 | Final revalidation                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R-01 protected member cache cleanup          | **REJECT**               | The exact query root and cancel-before-remove helpers are correct, but capability loss through an ordinary session-query refresh can unmount the team subtree before its effect runs and does not call the session-transition cleanup.                                                                             |
| Retained bounded recovery UI/errors (R-02)   | **ACCEPT_WITH_RESIDUAL** | Audited HTTP callers supply bounded copy and `httpJson` does not read an upstream body when that copy exists. Focused tests and selected browser states pass; the complete runtime failure matrix remains unobserved.                                                                                              |
| Retained sensitive capture boundaries (R-03) | **ACCEPT_WITH_RESIDUAL** | Static coverage includes setup/storage credentials and identifiers, recovery values, invitation values/identities, member identity, and configured URL. Selected browser canary checks pass, but no complete capture manifest/preflight covers every accepted state.                                               |
| R-04 editor focus and selector ownership     | **ACCEPT_WITH_RESIDUAL** | Source now focuses the role select, restores to the edit trigger or focusable row, focuses editor errors, and keeps role/title/cancel/save/error/status slots inside `member-role-editor`. The coordinator evidence enters the editor but does not record `activeElement` after entry, cancel, or successful save. |
| R-05 reduced motion                          | **ACCEPT_WITH_RESIDUAL** | Storage uses a scoped spinner, and both spinner and form animations are disabled by the reduced-motion query; relevant transitions and chevron transform are also removed. Browser evidence proves a static invitation pending state, not the storage loading/form states.                                         |
| R-06 44-by-44 reveal target                  | **ACCEPT_WITH_RESIDUAL** | The reveal control receives 44 px minimum height, 44 px minimum/declared width, and a 44 px flex basis. No recorded browser measurement targets that storage reveal control.                                                                                                                                       |
| R-07 canonical lifecycle states/selectors    | **ACCEPT_WITH_RESIDUAL** | Confirmation is `idle`/`pending`; failed setup distinguishes `pending`, `retryable-error`, and `terminal-error`; adapter domain status uses `data-connection-state`; and the editor subtree is complete. The browser report does not inventory every corrected slot/state combination.                             |
| R-08 semantic storage presentation           | **ACCEPT_WITH_RESIDUAL** | Migrated storage TSX/CSS has no direct `stm-*`, `cs-spinner`, or `--fs-*` reference and uses the loaded semantic color, type, spacing, radius, focus, and motion tokens. The coordinator theme/font/scale sweep covers the welcome surface rather than storage forms.                                              |

## Blocking Finding

### R-01 — cleanup is implemented below the route that removes it

Positive source evidence:

- `PRINCIPAL_CONTEXT_QUERY_ROOTS` now includes the exact
  `team-members-administration` root, and `clearPrincipalContextQueries`
  cancels matching work before removal
  (`use-session-query.ts:17-54`).
- `clearForbiddenTeamMembers` awaits cancellation and removes only the selected
  Team's protected query (`manage-team-members.ts:48-51`).
- `TeamAdministrationPanel` observes `canManageMembers` and invokes that helper
  while it remains mounted (`TeamAdministrationPanel.tsx:47-56`).
- The two focused cleanup tests pass and prove helper-level session-wide and
  Team-scoped removal while retaining unrelated cache entries.

The integration gap remains:

1. `PresetCategoryWorkspace` computes Team availability from the same authority
   projection and renders `TeamPanel` only while `allowed` is true
   (`preset-slot-content.tsx:52-76`).
2. When the refreshed server session removes the last Team-management
   capability, that router renders `PresetForbiddenState` and unmounts
   `TeamPanel`/`TeamAdministrationPanel`. The effect at
   `TeamAdministrationPanel.tsx:53-56` cannot observe the false capability in
   that routed transition.
3. `useSessionQuery` uses `fetchAuthSession` directly as its query function
   (`use-session-query.ts:83-96`). React Query refetches therefore replace the
   `auth-session` data without passing through `applyAuthSessionTransition`;
   explicit login, unauthorized recovery, and post-mutation refresh paths do
   use the helper, but ordinary refetch/focus/invalidation is not covered.
4. `use-session-query.test.ts` calls `clearPrincipalContextQueries` directly,
   and `manage-team-members.test.ts` calls `clearForbiddenTeamMembers`
   directly. Neither test performs a session capability transition through
   the mounted preset router/query integration.

The exact residual is to place an unconditional capability-transition cleanup
owner above the conditional Team route, or ensure every successful session
refresh applies the transition cleanup before the authority projection can
unmount protected consumers. A focused integration test must seed
`['team-members-administration', teamId]`, change the server session from member
management allowed to denied through the real session-query path, and prove the
protected entry is cancelled/removed while unrelated/public and other-Team
entries remain intact.

## Accepted Source Corrections

### R-04 — editor entry/return focus and selector subtree

`MemberAdministration` focuses `roleFieldRef` whenever an editor opens, focuses
generic editor failures, and records both the edit trigger and focusable row as
ordered return targets (`MemberAdministration.tsx:49-60`, `:81-87`,
`:117-160`). Cancel and successful save close through `closeEditor`; conflict
also restores after refetch. The `member-role-editor` node owns
`role-field`, `title-field`, `cancel-action`, `save-action`, conditional
`error-summary`, and an always-present polite `status` region
(`MemberAdministration.tsx:321-405`). Its states are `success`, `pending`, and
`retryable-error`.

### R-05 and R-06 — storage motion and target size

`StoragePanel` renders `styles.spinner`, not the global `cs-spinner`
(`StoragePanel.tsx:289-300`). The scoped reduced-motion query disables the form
and spinner animations, removes transitions from storage controls, and removes
the chevron transform (`storage-panel.module.css:542-561`). The reveal control
uses `button iconButton`, while `.button` supplies a 44 px minimum height and
`.iconButton` supplies 44 px minimum width, width, and flex basis
(`ObsidianSetupForm.tsx:196-204`, `storage-panel.module.css:321-372`).

### R-07 — lifecycle grammar

The confirmation dialog now emits only `idle` or `pending`
(`InvitationActionConfirmation.tsx:46-60`). Failed setup recovery now emits
`pending`, `retryable-error`, or `terminal-error` from the projected retryable
flag (`StartupGate.tsx:658-705`). Storage credential forms use
`idle`/`pending`/`success`/`retryable-error`, and adapter connection status is
kept separate in `data-connection-state`.

### R-08 — semantic storage styling

`StoragePanel`, `AdapterCard`, `NotionSetupForm`, `ObsidianSetupForm`,
`MaskedTokenField`, and `storage-panel.module.css` contain no direct `stm-*`,
`cs-spinner`, or `--fs-*` dependency. The scoped module owns the adapter,
credential, result, status, spinner, focus, target, and responsive presentation
using existing Display System semantic variables. Its only numeric zero
padding declarations reset icon/screen-reader layout; the static scan found no
feature-local color, numeric font-size, numeric radius, or numeric shadow scale.

## Retained Boundary Criteria

### Bounded errors

`httpJson` skips `readErrorBody` whenever a caller supplies `errorMessage`
(`http-client.ts:35-61`), and the focused canary test passes. Reviewed setup,
storage status/test/save, and member read/change/remove requests supply bounded
copy. Visible setup `cause.message` sites therefore receive bounded `AppError`
messages for those audited calls, while storage/member components render
closed generic status text rather than provider diagnostics, result errors, or
fetch-body messages.

### Sensitive capture boundaries

Static inventory confirms `data-visual-sensitive="true"` on bootstrap token,
Notion resource/credential values, Obsidian endpoint/resource/credential
values, recovery code and correlation/operation reference, invitation entry,
one-time invitation code, invitation issue/list/reconciliation identities,
member identity, preset credentials, and configured Obsidian URL. No reviewed
secret or dynamic identity appears in `data-component`, `data-state`, or
`data-slot` values. The coordinator browser evidence additionally proves the
submitted invitation canary is cleared and absent from released body text and
that selected sensitive states were inspected without persisted screenshots.

## Validation

| Exact command                                                                                                                                                                                                                                                                                                                               | Result                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config apps/web/react/vite.config.ts apps/web/react/src/application/queries/use-session-query.test.ts apps/web/react/src/application/http/http-client.test.ts apps/web/react/src/application/resources/team-members-administration-resource.test.ts apps/web/react/src/application/workflows/manage-team-members.test.ts` | **Passed**: Vitest 4.1.8, 4 files, 7 tests. The cache tests are helper-level and do not exercise the routed capability-loss transition described above.                                             |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                                                                                                                                                                                                                                      | **Passed** with no output.                                                                                                                                                                          |
| `npm --prefix apps/web/react run typecheck`                                                                                                                                                                                                                                                                                                 | **Passed**.                                                                                                                                                                                         |
| `npm --prefix apps/web/react run lint`                                                                                                                                                                                                                                                                                                      | **Passed** with 0 errors and 4 existing warnings in `App.tsx`, `ToolsPanel.tsx` (two), and `PresetToolRuntimeProvider.tsx`.                                                                         |
| `npm --prefix apps/web/react run build`                                                                                                                                                                                                                                                                                                     | **Passed** for RSC, client, and SSR; retained the existing 606.61 kB main-client chunk advisory.                                                                                                    |
| targeted `npx prettier --check` over the 20 revalidated query, boundary, onboarding, team, preset-router, and storage files                                                                                                                                                                                                                 | **Passed**.                                                                                                                                                                                         |
| `git diff --check -- apps/web/react docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/74-web-delivery-recorrection.md`                                                                                                                                                                                     | **Passed** before this report was written.                                                                                                                                                          |
| storage legacy/literal scan                                                                                                                                                                                                                                                                                                                 | No direct `stm-*`, `cs-spinner`, or `--fs-*` reference; no feature-local color, numeric font-size/radius/shadow scale. Only intentional zero padding resets matched the broad numeric spacing scan. |
| sensitive and bounded-error scans                                                                                                                                                                                                                                                                                                           | Expected sensitive wrappers present; no secret/dynamic selector values or provider diagnostic/result/fetch-message rendering matched.                                                               |

## Browser Evidence Residuals

The coordinator report is **ACCEPT_WITH_RESIDUAL** and supplies current local
browser evidence for welcome, unlock, invitation rejection, terminal storage
recovery, owner member administration, representative themes/fonts/scales,
breakpoint boundaries, CSS 200% scaling, and one storage-outage E2E. It does not
prove target/current pixel parity, browser-native 200% zoom, a complete
Cartesian matrix, live provider behavior, full sensitive capture preflight, or
the corrected editor entry/return focus, storage reduced-motion loading state,
and storage reveal target at runtime. These remain evidence residuals rather
than additional source rejection reasons.
