# Phase 6C Web Owner Invitation Administration

## Outcome

The invitation-only Phase 6C Web lane is implemented in its assigned files.
The settings surface now exposes **팀 관리** only when the authenticated
session projects `team:invitations:manage` for the active team, and the
protected invitation read is disabled until both team scope and capability are
resolved. Member role and removal controls were not added; the UI states that
they remain behind the Phase 7 authorization contract.

No shared session hook, query client, onboarding/startup routing, storage UI,
global style, Display System source, generated design bundle, configuration,
manifest, lockfile, active plan, or other evidence report was edited.

## Implemented Contract

### Browser-safe read

- Added `teamInvitationsAdministrationResource` with the frozen
  `['team-invitations', teamId]` query key and
  `GET /admin/teams/:teamId/invitations`.
- Imported the read DTO from `@collab/app-admin/inbound`; no local invitation
  DTO was redeclared.
- Capability loss and active-team changes cancel and remove the affected
  protected query. No invitation request is enabled for a missing team or a
  session without the route-team capability.
- The list preserves server order and renders server-projected status,
  `allowedActions`, and reconciliation state without deriving expiry or action
  authority locally.

### Direct invitation commands

- Added direct workflow fetches for issue, rotate, revoke, and recover using
  the frozen Admin routes and body `expectedRevision` guard.
- Issue and rotate do not use `useMutation`, React Query mutation state, a
  resource snapshot, Zustand, a URL, selector value, fixture, or persistence.
- Their one-time plaintext moves directly from the resolved command promise to
  an imperative `OneTimeInvitationCodeDisplay` handle. Only that mounted
  component holds the code in React state.
- The display supports explicit copy, non-secret polite feedback, explicit
  **보관했습니다** acknowledgement, and a permanent-loss warning for Escape.
  Clearing overwrites the code before closing, and team/capability/session
  transitions clear or unmount the sensitive state.
- The sensitive dialog is marked `data-visual-sensitive="true"`; no code is
  placed in `data-component`, `data-slot`, status announcements, error text, or
  reports.

### Lifecycle and invalidation

- Rotate, revoke, and recover require accessible confirmations and send the
  row's server revision.
- Successful issue, rotate, revoke, and recovery without membership change
  invalidate only the route team's invitation prefix.
- Recovery with `membershipChanged: true` also invalidates the frozen
  membership/context prefixes: session, personal settings, team navigation,
  dashboard summary, work-area catalog, team members, project workspace,
  workspace revision, and RSC slots.
- `409` discards local action state and refetches the invitation list. `401`
  clears sensitive state and revalidates the session. `403` clears protected
  invitation cache data and renders the bounded forbidden state.
- Displayed failures are bounded Korean messages and never render a raw server
  body or provider detail.

### Presentation and accessibility

- Added loading, retryable error, forbidden, empty, populated, issuing,
  rotating, revoking, recovering, reconciliation, manual-review, conflict, and
  success presentations.
- Added persistent labels, described fields, invalid-state semantics, focused
  error summaries, polite non-secret status regions, native dialogs, initial
  non-destructive focus for destructive confirmation, Escape handling, and
  focus restoration.
- Added stable Phase 6 `data-component`, `data-slot`, `data-state`, and
  sensitive-capture identities without embedding IDs, names, timestamps,
  correlation values, or plaintext codes in selector attributes.
- The scoped CSS uses existing semantic Display System variables, switches
  invitation rows to labelled stacked records at constrained widths, preserves
  44 px narrow-screen action targets, wraps long dynamic values, and provides a
  reduced-motion override.

## Files

- `apps/web/react/src/application/resources/team-invitations-administration-resource.ts`
- `apps/web/react/src/application/queries/use-team-administration-query.ts`
- `apps/web/react/src/application/workflows/manage-team-invitations.ts`
- `apps/web/react/src/features/team-administration/**`
- `apps/web/react/src/pages/preset/panels/team/**`
- `apps/web/react/src/pages/preset/preset-view-model.ts`
- `apps/web/react/src/pages/preset/preset-slot-content.tsx`
- this report

## Validation

### Passed

```text
npx tsc -p apps/web/react/tsconfig.app.json --noEmit
  passed

npm --prefix apps/web/react run lint
  passed with 4 pre-existing warnings:
  - App.tsx: 1 react-hooks/exhaustive-deps warning
  - ToolsPanel.tsx: 2 react-hooks/exhaustive-deps warnings
  - PresetToolRuntimeProvider.tsx: 1 react-refresh/only-export-components warning

npm --prefix apps/web/react run build
  passed
  - TypeScript build passed
  - Vite production build passed
  - retained the pre-existing >500 kB chunk warning

npx prettier --check <all Phase 6C touched Web files>
  passed

git diff --check -- <tracked Phase 6C Web files>
  passed
```

### Baseline failures outside this lane

```text
npm --prefix apps/web/react run typecheck
  failed before Web source checking with TS6310 across existing composite
  project references whose referenced projects disable emit

npm --prefix apps/web/react run format:check
  failed on the existing repository-wide Web formatting baseline
  (182 files reported); every Phase 6C touched Web file passes targeted
  Prettier checking
```

The Web package defines no `test` script and contains no existing Web unit-test
harness, so no narrowly focused automated component test could be added or run
without an out-of-scope manifest, dependency, or test-configuration change.
The successful standalone Web app TypeScript check and production build cover
the newly added source at compile time.

## Remaining Integration And Review

- The Root coordinator still owns browser/e2e authorization, cache-redaction,
  screenshot preflight, keyboard/focus, theme/font/type-scale, responsive, and
  visual-parity evidence.
- The Root coordinator still owns any shared cache/session helper fan-in and
  the Phase 7 member mutation contract.
- No cross-scope source change is required for this invitation-only
  implementation.
