# Phase 7 Reporting Authorization Fan-In

## Decision

The Reporting authorization slice is accepted. The writer implemented the
frozen HTTP, RSC, gRPC, actor, ownership, Origin, service-identity, OBO, and
safe-error contracts; the independent auditor issued `ACCEPT`; and the Root
Coordinator integrated the React caller and architecture correction.

Uncredentialed Provenance/Dapr reads remain denied. This is an explicit
unavailable caller, not an authorization bypass or a parity claim.

## Execution Matrix

| Role             | Artifact                             | Task / dispatch                          | Scope                                | Status               |
| ---------------- | ------------------------------------ | ---------------------------------------- | ------------------------------------ | -------------------- |
| Reporting writer | `20-implementation.md`               | `task_67ef8c60c9b4` / `ctx_5a93be19aef9` | Reporting source, tests, README      | completed            |
| Security auditor | `30-security-audit.md`               | `task_4627fff62b45` / `ctx_d9d6697699e5` | read-only audit; report only         | completed / `ACCEPT` |
| Root Coordinator | this report, React/E2E/config fan-in | coordinator terminal                     | shared callers, E2E, root validation | completed            |

Both workers sent one valid `worker_done` message under Orca run
`run_e6a795c1c990`. No worker crossed its assigned write scope.

## Accepted Findings

- Report `teamId` is persisted in the initialization event and restored by
  replay; authorization does not depend on a process-local ownership map.
- Owners and members may read/write, observers may read only, and cross-team
  and missing resources converge on the same safe not-found result.
- Browser HTTP accepts only `collab_session`, resolves current Admin authority,
  derives actors from the verified principal, and requires exact Origin for
  mutation.
- All twelve gRPC methods require exact configured Reporting identity,
  capability, audience, and request-local OBO session metadata.
- RSC uses a configured read identity and the incoming request's cookie-bound
  OBO session. Query team/report values remain selectors only.
- Wildcard Origins and safe-looking malicious exception bodies are rejected;
  unknown failures are regenerated as the exact safe DTO.
- The React deployment workflow now sends `teamId` and no actor-like `userId`.

## Coordinator Correction

The writer initially placed the pure authorization policy in
`application/security`, which violated the repository's allowed application
shape. The coordinator moved it to `domain/report/report-authorization.ts`,
updated imports and E2E evidence, and reran package and root validation. This
was a mechanical ownership-boundary correction; authorization behavior did
not change.

## Residuals

- Deployment operators must install matching server/RSC Reporting identities;
  `.env.example` now documents the required fail-closed variables.
- Provenance/Dapr remains unavailable until it has an exact Reporting identity
  and a current request-local OBO contract.
- A future durable store containing pre-contract initialization events needs an
  explicit ownership migration. The current repository is in-memory.
