# Admin Provider Orchestration Implementation

## Scope

This coordinator-owned serial lane implemented the Admin control-plane boundary
that joins storage credentials, provider operations, the durable bootstrap
journal, and final session issuance.

## Result

- `BootstrapProviderOperations` is a server-side port with bounded test and
  three-step execution results.
- `BootstrapProviderOrchestrationService` validates live setup authority,
  prepares one idempotent journal operation, executes `team-storage`,
  `workspace-storage`, and `first-directory` serially, and records each safe
  receipt before continuing.
- Replays reuse the persisted operation and do not repeat successful provider
  steps.
- Failed retryable operations can resume from their first failed step only
  when the setup session, operation ID, and configuration revision all match.
- Provider exceptions become bounded `internal` failures and never cross the
  application boundary.
- Bootstrap operations now persist provider and work-area intent in schema v4,
  so restart/replay fingerprints do not depend on unjournaled request fields.
- Storage credentials are tested through the server provider port and stored in
  the encrypted secret store. The browser receives only redacted configuration
  metadata; subsequent provider calls receive an opaque credential handle.
- `POST /bootstrap/storage/test`, `POST /bootstrap/team`, and
  `POST /bootstrap/complete` all require exact trusted Origin and the
  path-scoped setup session.
- Completion remains one local SQLite transaction for journal commit,
  bootstrap state, `storage:manage`, setup-session revocation, normal-session
  insertion, one-time recovery credential hash insertion, and audits.
- Legacy `/admin/storage/**` routes now require an opaque authenticated session,
  `storage:manage`, and exact Origin for mutations.
- Admin CORS now uses the configured exact trusted-origin set with credentials;
  the former wildcard was removed.

The composition default for provider operations fails closed as unavailable
when its secret or internal-service prerequisites are absent. It is not a fake
success path. The concrete Team and Board adapters are recorded separately in
the fan-in report.

## Security Evidence

- The raw setup token and idempotency key are never passed to provider ports.
- The raw storage credential is cleared by the React caller after the test
  request and is never included in a response, journal record, receipt, or
  provider execution call.
- A failed storage configuration CAS removes the newly stored secret.
- The storage secret resolver is internal to the encrypted control-plane
  composition.
- Operation progress excludes request fingerprints, setup-session IDs,
  credential handles, and provider bodies.

## Validation

```text
npx vitest run apps/components/generic-sub-domain/admin
# 20 files passed; 116 tests passed

npm --prefix apps/components/generic-sub-domain/admin run typecheck
# passed

npm --prefix apps/components/generic-sub-domain/admin run lint
# passed
```

Focused controller coverage proves credential test/store, three serial provider
steps, opaque-handle use, non-disclosure, and the existing atomic completion
flow.

## Residuals

- Recovery issuance is implemented, but recovery redemption/reissue remains a
  later security-control slice.
- Invitation redemption remains Phase 6.
- Broad legacy Team read/write routes still require a separate actor-scope
  migration; this lane protects storage administration specifically.
