# Phase 9 Lane C Cache-Transition Final Revalidation

Date: 2026-08-05

Decision: **ACCEPT_WITH_RESIDUAL**

Task: `task_25759eb68709`  
Dispatch: `ctx_2f2ca15a4be9`

R-01 is closed in current source and focused query-level evidence. An ordinary
successful `useSessionQuery` refresh now cancels and removes protected
principal-context queries before React Query can publish a server session whose
authority differs from the currently published session. The focused test proves
that ordering for both protected Team member-administration entries and retains
an unrelated public cache entry.

The remaining residual is evidence-only: the current browser report does not
exercise the exact routed allowed-to-denied session refresh while observing
cache cancellation and consumer unmount. No current source defect was found.
No live provider or external service was called.

This was a read-only revalidation of the dirty worktree. No source, test,
configuration, active plan, existing report, or browser artifact was edited;
this report is the only file written by this dispatch.

## Required evidence reviewed

- `76-web-delivery-final-revalidation.md` identified the former ordering gap:
  ordinary session refetches returned the denied session without applying the
  principal-context transition before the conditional Team route could unmount
  its protected consumers (`:15-21`, `:73-100`).
- `77-web-cache-transition-correction.md` claims the session query now owns that
  ordering boundary and records focused proof over the real session-query
  options and HTTP path (`:10-17`, `:19-43`).
- `70-browser-e2e-evidence.md` provides current local browser coverage for the
  owner member-administration surface and post-correction UI regression, but it
  does not exercise an allowed-to-denied session refresh (`:71-90`, `:150-173`).
- The actual current implementation and focused test were inspected directly;
  the correction report was not accepted on assertion alone.

## R-01 decision

### Cleanup precedes denied-session publication

`PRINCIPAL_CONTEXT_QUERY_ROOTS` includes
`team-members-administration` (`use-session-query.ts:17-34`).
`clearPrincipalContextQueries` first awaits `cancelQueries`, then removes the
same allowlisted queries and resets the principal-scoped workspace store
(`use-session-query.ts:49-55`). Unrelated query roots are outside the predicate.

`clearStalePrincipalContextBeforeSessionPublication` reads the currently
published `auth-session`, compares its user, memberships, and capabilities with
the fetched session, and awaits the protected cleanup whenever authority
changes or the next session is anonymous (`use-session-query.ts:40-68`).

Most importantly, `sessionQueryOptions(queryClient)` performs that awaited
cleanup inside the real session query function after `/auth/session` succeeds
but before returning the next session to React Query
(`use-session-query.ts:90-108`). `useSessionQuery` consumes those exact options
(`use-session-query.ts:110-113`). React Query therefore cannot make the denied
session observable to the capability projection, or trigger the resulting
protected-consumer unmount, until the cleanup promise has completed.

The explicit transition path has the same order:
`applyAuthSessionTransition` awaits cleanup before calling `setQueryData`
(`use-session-query.ts:70-77`). This is consistent with the ordinary query path
rather than a separate weaker behavior.

### Focused proof covers cancellation, removal, ordering, and retention

The focused test begins with an allowed session for `team-1` and `team-2`, seeds
both `team-members-administration` caches plus unrelated public state, and
starts abort-aware protected reads (`use-session-query.test.ts:58-90`). It
subscribes to auth-session cache updates and records protected cache state at
every observable denied-session publication (`:92-104`).

The refresh uses `sessionQueryOptions(queryClient)` and the real
`fetchAuthSession` path (`use-session-query.test.ts:105-119`). Its assertions
prove both in-flight Team reads were cancelled, both protected Team entries
were absent, unrelated public state remained unchanged, and every observed
denied-session publication saw both protected entries already absent
(`:122-133`). This directly covers the previously missing ordinary-refresh
ordering invariant.

## Residual

The browser evidence predates this exact cache-transition correction and does
not observe the routed allowed-to-denied refresh, cancellation, cache state, and
consumer unmount together. That missing browser/runtime observation prevents an
unqualified full-lane evidence claim, but it does not reopen R-01 as a known
source defect because the current query owner and focused observable-publication
test establish the required ordering.

## Validation

| Exact command                                                                                                              | Result                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx vitest run --config apps/web/react/vite.config.ts apps/web/react/src/application/queries/use-session-query.test.ts`   | **Passed**: Vitest 4.1.8, 1 file, 2 tests.                                                                                                                                                                                              |
| `npx tsc -p apps/web/react/tsconfig.app.json --noEmit`                                                                     | **Passed** with no output.                                                                                                                                                                                                              |
| `npm --prefix apps/web/react run build`                                                                                    | **Passed** for TypeScript, RSC, client, and SSR; retained the existing 606.61 kB main-client chunk advisory.                                                                                                                            |
| `npm --prefix apps/web/react run typecheck`                                                                                | **Passed** after the build refreshed referenced-project build state. An earlier concurrent pre-build invocation returned TS6310 for referenced projects marked no-emit; the final sequential requested gate passed with no diagnostics. |
| `npm --prefix apps/web/react run lint`                                                                                     | **Passed** with 0 errors and 4 existing warnings in `App.tsx`, `ToolsPanel.tsx` (two), and `PresetToolRuntimeProvider.tsx`.                                                                                                             |
| Targeted `npx prettier --check` over `use-session-query.ts`, its focused test, correction report 77, and this final report | **Passed**.                                                                                                                                                                                                                             |
| Targeted `git diff --check --` over `use-session-query.ts`, its focused test, correction report 77, and this final report  | **Passed**.                                                                                                                                                                                                                             |

## Final disposition

**ACCEPT_WITH_RESIDUAL.** R-01 is accepted. Ordinary successful session-query
refreshes now cancel and clear protected Team member caches before lost
authority becomes observable, while preserving unrelated cache. Retain only the
explicit current-browser evidence residual; no further source correction is
required for this criterion.
