# Obsidian Canonical Create-If-Absent Model Change Proposal

## Decision

Phase 3 may safely reconcile canonical files that already exist and expose a
document-map revision. It must stop without mutation when a canonical path
returns physical `404`.

The current model cannot yet claim first-time Obsidian provisioning.

## Failed Assumption

The plan assumed that Obsidian Local REST API write, revision, and delete
capabilities were sufficient for both:

- first-time creation of the seven canonical Team files; and
- later conditional reconciliation of those files.

Officially characterized plugin version `5.0.2` proves conditional PATCH for an
existing document through the document-map version and `If-Match`. It does not
prove atomic create-if-absent for a missing file. Whole-file PUT can create a
file, but it is unconditional.

## Evidence

1. The accepted transport obtains a revision only from an existing file's
   document map.
2. PATCH of a missing file returns not-found; `createTargetIfMissing` creates a
   target inside an existing document, not the document itself.
3. PUT has no proven expected-revision or create-only precondition.
4. `GET 404 -> PUT` is a time-of-check/time-of-use race. A concurrent actor may
   create or modify the path between those calls and be overwritten.
5. DELETE is also unconditional and was therefore accepted only for a uniquely
   generated sentinel path.

## Affected Owner And Consumers

- Team collaboration owns canonical Team schema and reconciliation policy.
- Admin bootstrap owns cross-runtime durable coordination but cannot manufacture
  provider-side atomicity.
- Board/Workspace must not present the current storage test as proof that Team
  canonical provisioning is ready.
- Web onboarding must present a stopped, actionable Obsidian setup state rather
  than claim success.
- Invitation redemption and authenticated project loading must remain disabled
  until the canonical Team directory exists.

## Compatibility Impact

- Existing Vaults with all seven compatible files can be validated and
  conditionally reconciled.
- New or partially initialized Vaults stop on the first missing canonical path.
- Existing legacy unconditional initialization remains available only as
  compatibility behavior outside the new bootstrap capability; it must not be
  composed into the secure flow.
- No existing read path or public package export changes in the containment
  state.

## Candidate Revisions

### Option A: Provider capability

Require or add a Local REST API operation with atomic create-if-absent semantics
such as `If-None-Match: *`, an exclusive-create endpoint, or a documented
equivalent. Characterize the exact plugin version and response contract before
using it.

This is the preferred model because it preserves retry and concurrency safety
without relying on operator behavior.

### Option B: Explicit exclusive namespace lease

Define a provider-visible lease/claim primitive that is itself atomic and
guards creation of the entire `collab/settings/` namespace. A local Admin
operation journal alone is insufficient because it cannot exclude manual or
external Vault writers.

Do not accept a best-effort lock file created through unconditional PUT as that
primitive.

### Option C: Operator-prepared canonical scaffold

Provide a separately reviewed scaffold/install operation outside the secure
bootstrap transaction. The operator creates all seven empty versioned
envelopes, then the application validates them and begins conditional
reconciliation.

This is a containment-compatible fallback, but adds installation friction and
must never be silently assumed by the UI.

## Smallest Revised First Slice

1. Keep the current transport and Team reconciliation limited to existing
   versioned files.
2. Return a bounded result containing path, `not_found`, no mutation, and
   `reconciliationRequired: true`.
3. Add tests proving physical `404` causes neither PUT nor PATCH.
4. Select one candidate revision above in a separate decision gate.
5. If Option A is selected, implement a transport-only create characterization
   with fake tests and an explicit disposable-plugin verification protocol.
6. Only after that gate passes, add idempotent canonical creation and rerun
   empty/partial/retry Vault scenarios.

## Rollback And Containment

- Preserve the existing read path.
- Keep the new reconciliation capability internal and uncomposed.
- Do not call legacy `initializeVaultSettings` from bootstrap.
- Do not mark storage configuration active or bootstrap ready on missing files.
- Keep the durable Admin operation in failed/retryable or
  reconciliation-required state with only safe path/status receipts.
- UI copy must explain that the Vault is reachable but not safely initialized;
  it must not ask users to retry indefinitely without a changed precondition.

## Gate

Full Phase 3 Obsidian provisioning and the Obsidian branch of Phase 4 remain
stopped until one candidate revision is explicitly selected, implemented, and
verified. Existing-file reconciliation work may proceed because it preserves
the stop without unsafe mutation.
