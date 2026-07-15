# React Session Onboarding Bootstrap Removal Plan

## Goal

`apps/web/react` should no longer depend on `/team-admin/bootstrap` or
environment-driven active user/team defaults for normal application startup.
The app must start from a real user session, guide first-time users through
team/project selection, and then load workspace data from personal settings and
workspace snapshots.

## Problem

The previous startup path coupled UI initialization to a development bootstrap
route and environment variables:

- `/team-admin/bootstrap` decided the active user/team/project before a user
  logged in.
- `ACTIVE_USER_ID`, `ACTIVE_TEAM_ID`, and workload capacity env values leaked
  into frontend and RSC/runtime composition.
- The React login screen was a local boolean gate, so it did not exercise the
  backend session, user identity, or first project setup path.
- Removing mock/demo bootstrap requires preserving the existing admin, board,
  workspace, and preset flows against real backend state.

## Loop Architecture Alignment

This work follows the repository loop architecture by separating discovery,
execution, validation, and PR handoff:

1. **Discovery agent**: locate every bootstrap/env dependency across React,
   admin, board, config, and CI.
2. **Session implementation agent**: add backend auth/session endpoints and
   frontend session queries.
3. **Onboarding implementation agent**: add first project setup that writes
   `personal-settings` instead of deriving defaults from bootstrap.
4. **Integration cleanup agent**: update preset/storage/workload consumers to
   read current context from the workspace store.
5. **Validation agent**: run static searches and typechecks before PR creation.

Parallel work is safe where files are isolated:

- Backend auth endpoint and frontend session query can be developed together.
- Preset panel migrations can be handled independently by panel group.
- Config/env cleanup can run after discovery while UI work continues.

## Implementation Scope

### Backend

- Add `GET /auth/session`, `GET /auth/users`, `POST /auth/login`, and
  `POST /auth/logout` to the admin service.
- Use a same-origin HttpOnly `collab_user_id` cookie for local session state.
- Remove the old `ReadTeamBootstrap` use case, query, provider token, and
  storage bootstrap helper.

### Frontend

- Replace the local `authed` boolean screen with session-backed gates.
- Add a user picker backed by `/auth/users`.
- Add a first project setup screen when `personal-settings` is missing.
- Save selected `teamId` and `projectId` through the existing
  `useUpdatePersonalSettings` mutation.
- Run `useWorkspaceLoader(userId)` only after authenticated settings exist.
- Remove `useBootstrapQuery` and all frontend references to
  `/team-admin/bootstrap`.

### Runtime and Config

- Remove `ACTIVE_TEAM_ID` and `ACTIVE_USER_ID` startup dependencies.
- Keep storage adapter configuration separate from active user/team selection.
- Keep workload projection deterministic with a local default capacity until a
  modeled team/user capacity feature is added.

## Validation Gates

- `rg` must find no references to:
  - `useBootstrapQuery`
  - `/team-admin/bootstrap`
  - `ReadTeamBootstrap`
  - `DevBootstrap`
  - `ACTIVE_USER_ID`
  - `ACTIVE_TEAM_ID`
- React typecheck should pass.
- Admin component typecheck should pass.
- The PR summary should explain how session, onboarding, and bootstrap removal
  interact.

## Follow-up Work

- Add user creation/invite UI when the backing team storage has no users.
- Add explicit team/user capacity settings if workload capacity needs to be
  user-configurable.
- Add browser smoke coverage for first login, first project setup, logout, and
  returning session startup.
