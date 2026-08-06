# Phase 9 Lane C Web delivery correction

Date: 2026-08-05

Decision: **ACCEPT_WITH_RESIDUAL**

Lane C's blocking React source defects C-01 through C-07 are corrected in the
Web-owned surface. This decision does not claim current browser parity or live
provider evidence: the coordinator owns the Phase 9 browser matrix, and the
companion Admin lane still owns the server implementation behind the member
administration facade.

## Contract and scope

This correction used the shared Phase 9 evidence, the rejected Lane C audit,
and the accepted Phase 4C/6/7 UI contracts. It changed only
`apps/web/react/**` and this report; Admin, Board, Chat, E2E, global Display
System tokens, root manifests, and the active plan were not edited.

The coordinator froze the cross-lane member facade while this correction was in
progress:

- `GET /admin/teams/:teamId/members` returns a bounded
  `{ members: [{ userId, displayName?, title?, role,
allowedRoleTransitions, canRemove }] }` projection;
- `PATCH /admin/teams/:teamId/members/:userId` accepts `{ role }`; and
- `DELETE /admin/teams/:teamId/members/:userId` has no request body.

Web parses the read as `unknown` at its resource boundary and rejects malformed
roles, transitions, action flags, or display fields with bounded copy. Owner
authority, last-owner protection, cross-team non-enumeration, idempotent removal,
and post-mutation capability re-evaluation remain server responsibilities in
the concurrent Admin correction lane.

## Correction evidence

### C-01 — server-capability-gated member administration

- Team settings navigation now appears when either `team:members:manage` or
  `team:invitations:manage` is projected by the current session. A direct or
  stale protected category after capability loss renders a focused forbidden
  state and return action instead of silently substituting General.
- The member query is disabled until both team scope and `canManageMembers` are
  present. Team changes and capability loss cancel and remove the old protected
  query.
- The new member surface covers loading, retryable error, empty, populated,
  role editing, pending, conflict, removal confirmation, policy-blocked, and
  success states. Role options and removal visibility come only from
  `allowedRoleTransitions` and `canRemove`; the browser does not derive owner
  policy by counting rows.
- PATCH sends only the selected projected role. DELETE sends no body. Successful
  changes refresh the authenticated session before invalidating member,
  navigation, dashboard, workspace, catalog, revision, and RSC projections.
  HTTP 409 discards the row draft and refetches; 401 refreshes session state;
  403/404 clears protected member cache and moves to a non-enumerating forbidden
  presentation.

### C-02 — sensitive capture boundaries

`data-visual-sensitive="true"` now marks every value identified in C-02:
bootstrap token; Notion parent ID; Obsidian endpoint and vault ID; bootstrap
credential; one-time recovery code; recovery correlation/operation reference;
preset Notion token; preset Obsidian URL/key; and the configured storage URL.
Invitation/member identity input and display wrappers are also marked. No
sensitive value is placed in a component, state, or slot selector.

### C-03 — bounded Web error copy

When a caller supplies `errorMessage`, `httpJson` no longer reads or prefers an
arbitrary upstream response body. Startup/session status, storage status,
provider test failures, and provider diagnostics now render bounded generic
copy. Focused tests verify that a response containing a credential-like string
cannot become the displayed `AppError.message`; no secret fixture is printed.

### C-04 — labels, focus, live regions, return actions, and targets

- Every startup step focuses its programmatic heading after transition. Setup
  error summaries are focusable alerts and related fields reference their
  persistent error IDs.
- Startup, credential-test, save, recovery, invitation, and member pending
  states have polite non-secret live regions. Initial protected-list failures
  and provider failures receive focus.
- Preset storage visual labels are real `label`/`htmlFor` associations. The API
  key reveal control has an explicit accessible name.
- Forbidden team, invitation, member, storage, and stale preset states expose a
  focused heading plus `data-slot="return-action"`.
- Startup, team-administration, and storage-form interactive targets are at
  least 44 px. Native buttons, inputs, selects, and dialogs remain the primary
  interaction primitives; destructive removal retains confirmation and focus
  restoration.

### C-05 — reduced motion

The startup reduced-motion rule now sets the spinner to `animation: none`; it
no longer substitutes a slower infinite rotation. Existing onboarding and team
motion reductions remain intact.

### C-06 — stable selector grammar

Startup choice, credentials, team/project form, review, recovery, completion,
terminal storage error, storage panel, member administration, member role
editor, and stale forbidden states now expose stable `data-component`, closed
`data-state`, and `data-slot` identities. Invitation recovery now contains the
required recover, refresh, correlation-reference, and status slots. Selectors
remain independent of user/team/invitation IDs, names, timestamps, errors, and
secret values.

### C-07 — Display System semantics

Storage status no longer uses inline pixel/type styles. Its local module uses
the already loaded semantic spacing, typography, foreground, border, radius,
and background tokens; no global Display System token was added or changed.
The startup and team surfaces continue using existing semantic token families,
native controls, responsive stacking, theme-compatible foreground/background
pairs, and inherited application fonts/type scales.

## Validation

Passed:

- `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`
- `npm --prefix apps/web/react run lint` — zero errors
- `npm --prefix apps/web/react run build`
- `npx vitest run --config apps/web/react/vite.config.ts` against the three
  focused files — 3 files, 5 tests passed
- targeted `npx prettier --check` over every touched Web file
- `git diff --check -- apps/web/react`
- safe static scans found no remaining inline `style` in the storage panel/forms,
  no `fetchError.message` or provider diagnostic rendering in the corrected
  paths, no 40/42 px target in the corrected startup/team/storage CSS, and no
  reduced-motion 1.2 s spinner rule

Known baseline-only output:

- `npm --prefix apps/web/react run typecheck` remains blocked by the repository's
  existing `TS6310` project-reference/`--noEmit` configuration across shared,
  Workspace, Agent Runtime, Team Collaboration, Admin, Board, Plugin Catalog,
  Tool Runtime, Display System, and Design Preview. The direct Web application
  compiler command above passes.
- Lint retains four pre-existing warnings in `App.tsx`, `ToolsPanel.tsx` (two),
  and `PresetToolRuntimeProvider.tsx`; none is in a corrected file.
- The successful production build retains the existing advisory that the main
  client chunk is larger than 500 kB.

## Residual evidence not claimed

No browser, screenshot, accessibility-tree, theme, font, viewport,
reduced-motion runtime, or capture-preflight evidence was produced in this
lane. The coordinator must run the current Phase 9 matrix after the companion
Admin member facade is available, including light/dark themes, Korean/English
font and type-scale checks, wide/narrow viewports, keyboard-only focus paths,
live-region observation, reduced motion, capability loss, conflict/policy
states, and proof that every sensitive boundary is empty or excluded before
capture. Live provider parity and real credential/recovery values remain out of
scope and must not be used as visual evidence.
