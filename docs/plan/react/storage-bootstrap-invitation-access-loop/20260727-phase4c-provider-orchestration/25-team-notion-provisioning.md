# Team Notion Directory Provisioning

## Run Identity

- `execution_mode`: `orca_orchestration`
- Executor: dispatched Codex worker
  `term_48577e43-072d-4206-bf9f-868d5da18635`
- Task: `task_c3bcfde9b18c`
- Dispatch: `ctx_d269ba93853f`
- Selected slice: Phase 4C Team Notion first-directory provisioning
- Owner: `@collab/feature-team-collaboration`
- Direct consumer: coordinator-owned Admin bootstrap composition through the
  existing `./inbound` and `./composition` package subpaths
- Public compatibility: additive contracts only; no package name, root export,
  manifest, lockfile, or existing Team contract was removed

## Implemented Contract

The Team application layer now exposes one provider-neutral
`ProvisionTeamDirectory` capability with an explicit `storage` or `directory`
scope. Its input carries:

- a bounded operation/configuration identity;
- an opaque request-scoped credential handle, never a raw token;
- explicit provider, parent, and `use-existing`/`provision-new` selection;
- all five exact resource bindings for `use-existing`;
- exactly one active first team, owner user/membership, active first project,
  and one or more work areas.

The coordinator rejected the worker's initial combined schema-and-row call
because it violated the frozen Admin journal order. The accepted correction
enforces two independently replayable operations:

1. `storage` inspects or provisions the five resources and schemas, persists
   their bindings, and returns zero directory entities;
2. `directory` requires all five exact persisted `use-existing` bindings and
   only creates or exact-matches the first directory rows.

The adapter rejects schema drift during `directory`, and it performs no page
writes during `storage`. Contract versions and receipt evidence are
scope-specific (`team-storage-v1` and `team-directory-v1`).

The outbound `TeamDirectoryProvisioner` returns bounded provider-neutral
evidence or a closed failure envelope. The application use case validates both
input and provider output, rejects unbounded evidence, and creates stable
SHA-256-backed success and failure receipt IDs without serializing credential
handles, provider IDs, response bodies, URLs, request IDs, or exception
messages.

Composition exports additive factories for the provider-neutral use case and
the Notion implementation. The Notion factory accepts request-scoped
credential resolution and resource-binding persistence collaborations, so the
Team package does not introduce a second journal or secret store.

## Notion `2025-09-03` Behavior

`TeamNotionDirectoryProvisioner`:

1. creates its SDK client with explicit API version `2025-09-03`;
2. requires the operator-confirmed parent ID;
3. enumerates that parent's direct child databases with pagination and never
   uses global search for provisioning identity;
4. recovers `provision-new` resources only by exact operation/resource marker;
5. stops on multiple markers or same-title unmarked resources;
6. requires an exact database/data-source pair for every `use-existing`
   resource and rejects zero/multiple children, parent mismatch, or title
   mismatch;
7. creates each database under the exact parent with one
   `initial_data_source`;
8. persists each database/data-source binding through the supplied
   collaboration immediately after resolution;
9. reads and updates schema only through `notion.dataSources`;
10. adds missing non-title properties and unions select/multi-select options
    without deleting unknown properties/options;
11. stops before schema mutation on title or property-type conflicts;
12. queries stable IDs through paginated `dataSources.query`;
13. creates pages with a `data_source_id` parent only when zero exact rows
    exist;
14. accepts one exact row as matched, rejects divergent rows, and rejects
    duplicate stable IDs across all pages;
15. re-queries after an uncertain page create before returning
    `unknown-create-outcome`.

The bootstrap lane remains create-or-exact-match for existing rows. It does not
overwrite a divergent page because Notion does not provide the conditional
revision contract required for safe general mutable Phase 8 updates.

The frozen schema deliberately omits membership `title` and `enrolledAt`.
Those input fields therefore do not enter the provider page or projection
fingerprint; membership persistence remains the frozen `UserId`, `TeamId`, and
`Role` contract.

## Receipt Bounds

Successful receipts contain:

- contract/version and operation/configuration identity;
- hashed resource, schema, and projection revisions;
- one bounded overall disposition;
- exactly five logical resource outcomes with canonical added-property names;
- one outcome for team, user, membership, project, and each bounded work area.

The receipt ID excludes action labels and per-run `created`/`matched`
dispositions. A successful create followed by a matched replay therefore
returns the same receipt ID and the same final resource/schema/projection
revisions.

Failures expose only:

- bounded phase and safe failure code;
- retryability and reconciliation requirement;
- allowlisted diagnostics;
- a deterministic failure receipt ID derived from safe fields.

## Focused Fake Evidence

`test/team-notion-directory-provisioning.test.ts` proves:

- five resources and schemas are prepared without any first-directory row
  writes;
- the later directory scope creates six first-directory rows only from exact
  persisted bindings;
- replay matches existing markers, schemas, and rows without duplicate writes;
- created and matched replay receipts keep the same receipt ID and revision
  evidence;
- an existing missing property and missing select option reconcile additively
  while preserving an unknown option;
- exact parent enumeration and stable-ID queries follow pagination;
- zero, multiple, and title-mismatched configured resources fail closed;
- multiple marker matches never select the first resource;
- a property-type conflict prevents every schema/page mutation;
- partial provider failure returns bounded cleanup evidence and retains
  already persisted binding facts;
- one divergent stable-ID row returns `identity-conflict` without update or
  append;
- malformed provider outcomes are sanitized at the application boundary;
- malformed first-directory requests fail before provider invocation;
- credential handles, raw tokens, provider bodies, provider IDs, URLs, and
  request IDs are absent from receipt and digest evidence.

## Files Written

- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-directory-provisioning.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory-provisioning.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/team-directory/provision-team-directory-use-case.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.ts`
- `apps/components/core-domain/team-collaboration/composition/team/team-directory-provisioning-composition.ts`
- `apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts`
- additive exports in `inbound.ts`, `application/index.ts`, and
  `composition/index.ts`
- collaboration responsibility updates in `README.md`
- this report

## Validation

Passed:

```text
npm --prefix apps/components/core-domain/team-collaboration run test -- --run test/team-notion-directory-provisioning.test.ts
  Test Files 1 passed; Tests 9 passed

npm --prefix apps/components/core-domain/team-collaboration run test
  Test Files 8 passed; Tests 70 passed

npm --prefix apps/components/core-domain/team-collaboration run typecheck
  passed

npm --prefix apps/components/core-domain/team-collaboration run lint
  passed

npx prettier --check <11 touched Team source/test/report files>
  passed
```

The required package-wide Prettier command was run:

```text
npm --prefix apps/components/core-domain/team-collaboration run format:check
  failed: 283 pre-existing/generated files are not formatted, including
  ignored dist output and untouched legacy source files
```

No broad formatting rewrite was performed because it would exceed this lane
and overwrite unrelated active work. Every file touched by this dispatch
passes the focused Prettier check.

## Residuals

- Admin owns request-scoped credential handle creation, durable binding
  persistence, receipt digester wiring, journal steps, and Team/Workspace
  orchestration; those responsibilities are composed in the coordinator fan-in
  report.
- Live Notion verification remains unrun; the active plan requires a serial,
  disposable, explicitly confirmed parent before parity is claimed.
- General mutable Phase 8 page updates remain stopped on divergent identity or
  intent.
- Root typecheck, architecture fitness, and fan-in validation remain
  coordinator-owned checks.
- Package-wide formatting has unrelated baseline drift described above.
