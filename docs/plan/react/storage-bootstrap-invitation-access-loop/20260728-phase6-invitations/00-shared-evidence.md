# Phase 6 Invitation Wave Shared Evidence

## Selected Slice

Implement Phase 6 invitation security, redemption, and owner administration
after the accepted Phase 4C provider/session contract and bounded Phase 5
startup UI.

## Locked Responsibilities

- Team owns invitation lifecycle language, claim/redeem reconciliation, and
  provider-neutral inbound/outbound contracts.
- Admin owns browser HTTP policy, exact Origin checks, opaque normal sessions,
  capability enforcement, rate limiting, protected audit, and the concrete
  persistence/security composition.
- Web owns invitation entry and owner management presentation only after the
  Admin API/read-model contract is accepted.
- External team membership persistence must complete before an invitation is
  marked redeemed. A partial write must remain visible as `redeeming` and be
  reconciled; it must never be represented as success.

## Security Invariants

- Codes have at least 256 bits of server-generated entropy.
- Persistent state contains only a one-way code verifier/hash.
- Code verification is timing-resistant and public failures are
  non-enumerating.
- Issue and rotation return plaintext once with no-store semantics.
- Plaintext never enters URLs, logs, React Query, Zustand, local/session
  storage, audit details, receipts, or snapshots.
- Exactly one concurrent claimant can win.
- Only an authenticated team owner with
  `team:invitations:manage`/`team:members:manage` may issue, rotate, revoke, or
  inspect protected invitation state.
- Public redemption creates a normal session only after membership is
  idempotently present and the invitation transition is durably accepted.

## Parallel Execution

| Lane                        | Mode                                         | Task / dispatch                                                                                   | Exclusive scope                                                        |
| --------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 6A Team invitation security | Orca writer                                  | `task_01a1f7bae177` / `ctx_c2dd988adaf5`                                                          | `apps/components/core-domain/team-collaboration/**`, report `10-*`     |
| Phase 6 Web contract        | Orca read-only reviewer                      | `task_f1b8a754a2ed` / `ctx_6a8af5892dbf`                                                          | report `20-*` only                                                     |
| Admin API/session fan-in    | root coordinator, serial after Team contract | not dispatched                                                                                    | Admin-only files and integration reports                               |
| 6B invitation entry         | Orca writer, coordinator fan-in              | `task_22d16f389132` / `ctx_480cf4fa8042`; final worker receipt lost during Orca runtime migration | onboarding entry, redeem request, local sensitive state, report `40-*` |
| 6C owner administration     | Orca writer                                  | `task_d6c44bb4df3a` / `ctx_90d7c473b233`                                                          | invitation administration and team settings scopes, report `45-*`      |

The 6B source changes survived the runtime migration in the shared worktree.
The root coordinator inspected and integrated them after the migration; it does
not represent the missing final `worker_done` receipt as an independent
completed execution. See `40-web-invitation-entry.md` for the precise
provenance and validation boundary.

## Stop Conditions

- Team requires an unplanned concrete infrastructure dependency.
- A writer needs Admin, Web, root configuration, lockfile, or active-plan
  ownership.
- Concurrent redemption can issue two sessions or memberships.
- Public errors distinguish missing, expired, revoked, used, or malformed
  codes.
- A persistence choice would introduce a second bootstrap journal.
- Web work would need to invent an API response or authorization decision.
