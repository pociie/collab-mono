# Phase 4B Workspace And Board Implementation

## Execution Provenance

| Field            | Value                                                               |
| ---------------- | ------------------------------------------------------------------- |
| `execution_mode` | `orca_orchestration_source_implementation`                          |
| Executor         | dispatched Codex worker `term_8d69229e-e79d-4e25-9871-1a94def02dfd` |
| Coordinator      | `term_df31f0ae-b52d-49ce-b3a1-7b98f4b810f9`                         |
| Task             | `task_f72472054324`                                                 |
| Dispatch         | `ctx_2dc60f41a089`                                                  |
| Ended            | `2026-07-27T22:51:04+09:00`                                         |

The worktree already contained unrelated Team, Admin, Web, and plan changes.
This lane preserved them and wrote only its authorized Workspace core, Board
application/CQRS/composition, focused tests, and this report.

## Implemented Contract

- Added the closed Workspace input with operation/configuration identity,
  provider, stable team/project/work-area identities, optional expected
  resource revision, and request-scoped `credentialHandleId`.
- Added closed phases, failure codes, diagnostics, dispositions, success
  evidence, receipt, and success/failure results without arbitrary maps or raw
  provider fields.
- Added a provider-neutral outbound provisioning port and digest collaboration.
  The application validates provider vocabulary, positive safe configuration
  revision, bounded identifier/revision tokens, work-area count and uniqueness,
  provider/result agreement, closed failure envelopes, and complete
  provider/schema/projection evidence.
- Added deterministic `workspace-receipt-v1-<digest>` construction over only
  version, operation ID, configuration revision, provider/resource kind,
  resource fingerprint, schema revision, projection revision, and disposition.
  Node crypto remains outside Workspace application code.
- Added safe normalization of thrown and malformed provider outcomes. Raw
  exception/provider text cannot enter the result.
- Added Workspace composition wiring and provider-neutral role exports. Board
  supplies the digest adapter and an explicit no-mutation stopped provisioner
  that returns bounded `unavailable` until a later provider slice is selected.
- Added a Board application port/use case, CQRS command/handler, and
  composition token/provider. Mapping copies every bounded request/result
  field, returns no credential handle, and introduces no journal.

Provider adapters, Board HTTP/AppModule, package manifests, Admin, Team, Web,
root configuration, and other reports were not edited.

## Files Written

1. `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts`
2. `apps/components/core-domain/workspace/application/ports/outbound/workspace-storage-provisioning.ts`
3. `apps/components/core-domain/workspace/application/use-cases/provision-workspace-storage-use-case.ts`
4. `apps/components/core-domain/workspace/composition/workspace/workspace-storage-composition.ts`
5. `apps/components/core-domain/workspace/test/workspace-storage-provisioning.test.ts`
6. `apps/components/generic-sub-domain/board/application/ports/inbound/provision-workspace-storage.ts`
7. `apps/components/generic-sub-domain/board/application/ports/outbound/workspace-storage-operations.ts`
8. `apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.ts`
9. `apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.test.ts`
10. `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-storage/commands.ts`
11. `apps/components/generic-sub-domain/board/adapters/inbound/cqrs/workspace-storage/command-handlers.ts`
12. `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.tokens.ts`
13. `apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.providers.ts`
14. `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase4b-contract-readiness/50-workspace-board-implementation.md`

## Behavioral Proofs

Workspace tests cover:

- `matched`, `created`, and `reconciled` success;
- deterministic replay and receipt changes for operation, configuration,
  resource fingerprint, schema revision, projection revision, or disposition;
- provider mismatch, incomplete evidence, malformed provider failure, invalid
  identifiers/revisions/provider, invalid area count, and duplicate work areas;
- conflict, read-only, invalid-schema, cleanup-required, unavailable, and safe
  thrown-exception mapping;
- physically absent Obsidian state returning
  `obsidian-create-if-absent-unproven` with zero fake mutations;
- digest/result serialization absence for credential handles, credentials,
  secret references, provider bodies, request IDs, URLs, exception text, and
  mutable labels.

Board tests cover exact success mapping through CQRS, bounded failure mapping,
retry/replay preservation, credential-handle absence, and proof that no legacy
configure/status/reload/switch/test operation is called.

## Validation

| Command                                                                                                                                                                                                                          | Result                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npx vitest run apps/components/core-domain/workspace/test/workspace-storage-provisioning.test.ts apps/components/generic-sub-domain/board/application/use-cases/workspace-storage/provision-workspace-storage.use-case.test.ts` | Passed: 2 files, 16 tests.                                                           |
| `npm --prefix apps/components/core-domain/workspace run test`                                                                                                                                                                    | Passed: 5 files, 23 tests.                                                           |
| `npx vitest run apps/components/generic-sub-domain/board`                                                                                                                                                                        | Passed: 1 file, 2 tests. Board has no package-local test script.                     |
| `npm --prefix apps/components/core-domain/workspace run typecheck`                                                                                                                                                               | Passed.                                                                              |
| `npm --prefix apps/components/core-domain/workspace run build`                                                                                                                                                                   | Passed; refreshed referenced declarations required by isolated Board typecheck.      |
| `npm --prefix apps/components/generic-sub-domain/board run typecheck`                                                                                                                                                            | Passed after the Workspace declaration refresh and one test literal-type correction. |
| `npm --prefix apps/components/core-domain/workspace run lint`                                                                                                                                                                    | Passed.                                                                              |
| `npm --prefix apps/components/generic-sub-domain/board run lint`                                                                                                                                                                 | Passed.                                                                              |
| Targeted `npx prettier --check` over all 13 source/test files                                                                                                                                                                    | Passed.                                                                              |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict`                                                                                                                                         | Passed: `[component layer dependency] ok`.                                           |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict`                                                                                                                                          | Passed: `[component hexagonal shape] ok`.                                            |
| `git diff --check`                                                                                                                                                                                                               | Passed.                                                                              |

Package-wide `format:check` is a residual baseline failure and was not repaired
outside this lane: Workspace reported 183 pre-existing/generated formatting
warnings and Board reported 171, including many `dist/**` outputs and untouched
source files. All Lane A source and tests pass the targeted format check.

## Residual Stops

- Board external provisioning remains intentionally stopped until an authorized
  provider adapter and exact Admin-to-Board service identity are selected.
- Obsidian missing canonical state still returns
  `obsidian-create-if-absent-unproven`; no PUT/PATCH behavior was added.
- Notion exact parent/resource creation and additive schema reconciliation
  remain outside this wave.
- Board HTTP mounting, Admin journal recording, durable secret/configuration
  binding, and cross-runtime restart behavior remain for later serial slices.
- No second receipt journal was introduced. Admin remains the sole owner that
  may persist the returned `receiptId`.
