# Phase 6 Fan-In Report

## Accepted Scope

Phase 6 is fanned in across the following ownership boundaries:

| Area   | Accepted result                                                                                                                              | Evidence                                                             |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Team   | 256-bit/HMAC code lifecycle, one-winner CAS, protected audit, and provider-neutral redemption membership                                     | `10-team-invitation-security.md`, `25-team-redemption-membership.md` |
| Admin  | durable v7 control-store state, exact-origin public/owner routes, non-enumerating failures, rate limit, normal-session issue, owner recovery | `30-api-contract-fan-in.md`, `35-admin-invitation-fan-in.md`         |
| Web 6B | server-selected invitation/dev-picker start branch, local-only code handling, direct fresh session read, principal cache/workspace reset     | `40-web-invitation-entry.md`                                         |
| Web 6C | capability-gated invitation list, issue/rotate one-time reveal, revoke/recover actions, route-scoped cache updates                           | `45-web-owner-invitations.md`                                        |

## Coordinator Integration Decision

`StartupGate` is the only top-level decision point for a ready installation:

- `accessMode: 'invitation'` enters `InvitationCodeEntry` after Welcome;
- `accessMode: 'dev-picker'` retains the local development picker;
- a normal authenticated session mounts the existing workspace path before
  either public mode can render.

After an accepted invitation response, the browser reads `/auth/session` with
`no-store` outside the query freshness window. Only a newly authenticated
response causes cancellation/removal of non-session queries and reset of the
normalized workspace/UI selection state. The verified session is then written
as the sole current session, so no previous member's context can mount while
the new member's settings and workspace load.

## Parallel Execution Matrix

| Lane                       | Execution evidence                                                                                          | Fan-in result                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Team invitation security   | Orca `task_01a1f7bae177` / `ctx_c2dd988adaf5`, completed receipt                                            | accepted                                                                         |
| Team redemption membership | Orca `task_e7d63de05c49` / `ctx_5a05039f68e7`, completed receipt                                            | accepted                                                                         |
| Web API reviewer           | Orca `task_f1b8a754a2ed` / `ctx_6a8af5892dbf`, completed receipt                                            | accepted                                                                         |
| Web owner UI (6C)          | Orca `task_d6c44bb4df3a` / `ctx_90d7c473b233`, completed receipt                                            | accepted                                                                         |
| Web invitation entry (6B)  | Orca `task_22d16f389132` / `ctx_480cf4fa8042`; source preserved but final receipt lost at runtime migration | coordinator source fan-in and validation accepted; provenance exception retained |

No 6B source is presented as an independently completed worker result after
the migration. The coordinator-owned integration is explicitly separated in
`40-web-invitation-entry.md`.

## Residuals

- The fixed-window redemption limiter is process-local; a distributed limiter
  is required before horizontally scaled public redemption.
- Live Notion mutation proof requires a disposable, explicitly confirmed
  parent; mocked/contract tests do not claim that external proof.
- User role and removal mutations remain a Phase 7 scope and are not
  represented by the invitation UI.
