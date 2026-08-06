# Phase 9 Lane C Cache-Transition Correction

Date: 2026-08-05

Decision: **ACCEPT_WITH_RESIDUAL**

Task: `task_cfbce54242ce`  
Dispatch: `ctx_6c913bbb46ab`

R-01 is closed in source and focused query-level evidence. Ordinary successful
`useSessionQuery` fetches now compare the fetched session with the currently
published session, cancel and remove principal-context queries when authority
changes, and only then return the fetched session to React Query for
publication. Capability loss can therefore no longer unmount a protected
consumer before the session-query owner has cleared its protected caches.

No live provider or external service was called. The only remaining residual
is current browser/runtime observation of this exact routed capability-loss
transition; it is an evidence residual rather than a known source defect.

## Bounded correction

- Added `clearStalePrincipalContextBeforeSessionPublication` as the shared
  ordering boundary for session changes.
- Changed `applyAuthSessionTransition` to clear stale principal context before
  publishing the next session rather than publishing first and cleaning up
  afterward.
- Added `sessionQueryOptions(queryClient)` and made `useSessionQuery` use those
  options. Its real query function fetches `/auth/session`, completes required
  authority-transition cleanup, and then returns the session to React Query.
- Preserved exact cleanup scope through the existing principal-context query
  root allowlist. Unrelated/public query data is not removed.

## Focused transition proof

The integration-level query test starts with an authenticated owner session
that can manage members in `team-1` and `team-2`. It seeds both protected
member-administration caches, starts an abort-aware in-flight read for each
Team, and seeds unrelated public data. The test then uses the exact query
options consumed by `useSessionQuery` and the real `fetchAuthSession` HTTP path
to refresh to a session with both Team-management capabilities removed.

The query-cache subscription proves every observable publication of the
denied session occurs after both protected entries are absent. Both in-flight
reads receive cancellation, both protected entries remain removed, and the
unrelated public entry remains unchanged.

## Files changed

- `apps/web/react/src/application/queries/use-session-query.ts`
- `apps/web/react/src/application/queries/use-session-query.test.ts`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/77-web-cache-transition-correction.md`

No other file was edited by this dispatch.

## Validation

| Exact command                                                                                                                                                                                                                                                               | Result                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `npx vitest run --config apps/web/react/vite.config.ts apps/web/react/src/application/queries/use-session-query.test.ts`                                                                                                                                                    | **Passed**: Vitest 4.1.8, 1 file, 2 tests. |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                                                                                                                                                                      | **Passed** with no output.                 |
| `npm --prefix apps/web/react run typecheck`                                                                                                                                                                                                                                 | **Passed** (`tsc -b --noEmit`).            |
| `npx prettier --check apps/web/react/src/application/queries/use-session-query.ts apps/web/react/src/application/queries/use-session-query.test.ts`                                                                                                                         | **Passed**.                                |
| `git diff --check -- apps/web/react/src/application/queries/use-session-query.ts apps/web/react/src/application/queries/use-session-query.test.ts docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase9-hardening/77-web-cache-transition-correction.md` | **Passed**.                                |

## Residuals

- Current browser evidence does not yet exercise a routed allowed-to-denied
  authority refresh while inspecting cancellation and cache visibility.
- Full Web lint/build were not required for this three-file correction; the
  direct and package TypeScript gates plus the focused runtime test cover the
  changed query contract.
