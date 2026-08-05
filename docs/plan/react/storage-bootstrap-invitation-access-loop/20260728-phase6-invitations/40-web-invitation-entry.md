# Phase 6B Web Invitation Entry And Coordinator Fan-In

## Outcome

The ready-installation public entry now follows the server-selected access
mode: `invitation` renders the invitation-code flow after **시작하기**, while
the explicit local `dev-picker` mode retains the previous development user
picker. A successful redemption refetches the opaque server session directly,
removes prior principal-scoped React Query data, resets normalized workspace
state, and only then permits the authenticated shell to mount.

## Provenance

The invitation entry attempt was dispatched through Orca as
`task_22d16f389132` / `ctx_480cf4fa8042` with an exclusive onboarding scope.
Its source files remained in the shared worktree, but the Orca runtime migrated
before the worker emitted a final completion receipt; the later runtime made
the old coordinator binding read-only. This document therefore distinguishes
the preserved writer source from coordinator work:

- Writer-scope source retained and reviewed: `InvitationCodeEntry`, its scoped
  CSS, `redeem-invitation`, and bootstrap query support.
- Coordinator-owned fan-in: `StartupGate`, direct fresh-session read, React
  Query eviction, and normalized workspace reset.
- This is not claimed as a complete worker attestation. The compile, lint, and
  build evidence below is coordinator-owned source validation.

## Public Flow And Sensitive-State Boundary

```text
Welcome → 시작하기 → ready/invitation → invitation code
  → POST /auth/invitations/redeem (one uncached request)
  → GET /auth/session (direct, no-store)
  → discard prior identity caches and workspace state
  → authenticated workspace gate
```

- The entry trims only surrounding whitespace on submission and keeps the
  plaintext in the mounted input/ref until its one request completes.
- It clears the value immediately after submission and on unmount; it never
  puts the code in a query key, mutation cache, URL, persistent browser
  storage, error message, or status text.
- Invalid and transport-ambiguous outcomes keep the public generic messaging.
  An ambiguous result retries only `GET /auth/session`; it never resends the
  code automatically.
- `StartupGate` relies on the server's `BootstrapStatusDto.accessMode`, rather
  than a client feature flag, to decide whether the dev picker is reachable.
- The session fan-in only commits when a direct, fresh read reports
  `authenticated: true`; it cancels/removes non-session queries and resets the
  normalized workspace before storing that verified session.

## Accessibility And Display-System Contract

- The form has labelled input/help/error relationships, invalid state,
  pending state, and focused error/success feedback.
- The component exposes stable `data-component`, `data-slot`, and
  `data-state` hooks without placing plaintext or server identifiers in those
  attributes; the field is marked visual-sensitive for capture tooling.
- Its scoped CSS uses semantic Display System variables, responsive card and
  form sizing, native controls, and reduced-motion handling. It does not edit
  shared tokens or global styles.

## Files

- `apps/web/react/src/features/onboarding/InvitationCodeEntry.tsx`
- `apps/web/react/src/features/onboarding/invitation-code-entry.module.css`
- `apps/web/react/src/application/workflows/redeem-invitation.ts`
- `apps/web/react/src/features/onboarding/StartupGate.tsx` (coordinator fan-in)
- `apps/web/react/src/application/queries/use-session-query.ts` (coordinator
  fan-in)
- `apps/web/react/src/stores/useProjectWorkspaceStore.ts` (coordinator fan-in)

## Validation

```text
npm --prefix apps/web/react run typecheck
  passed

npm --prefix apps/web/react run lint
  passed with 4 existing warnings outside this fan-in:
  App.tsx (1), ToolsPanel.tsx (2), PresetToolRuntimeProvider.tsx (1)

npm --prefix apps/web/react run build
  passed; retained the existing >500 kB client-chunk advisory

git diff --check -- <fan-in source files>
  passed
```

The package has no test script or configured component-test harness. Browser
and end-to-end validation remain a coordinator-owned Phase 6 completion gate.
