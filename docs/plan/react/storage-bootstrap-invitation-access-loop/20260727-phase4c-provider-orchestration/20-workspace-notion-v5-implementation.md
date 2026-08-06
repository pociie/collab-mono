# Workspace Notion v5 Implementation

## Scope

Implemented the Phase 4C Workspace lane only:

- `apps/components/core-domain/workspace/adapters/outbound/notion/**`
- the Workspace storage composition export required for provider wiring
- focused Workspace Notion provisioning tests

No root dependency files, Team, Admin, Board, Web, active plan, or other lane
reports were edited. The coordinator-provided Workspace package dependency is
`@notionhq/client@^5.23.2`, which supplies the v5 data-source API required by
this lane.

## Transport Result

`WorkspaceNotionAdapter` now constructs the SDK client with explicit Notion API
version `2025-09-03`.

- A configured data-source ID is accepted directly and resolved to its database
  parent.
- A configured database ID is retrieved as a container and must expose exactly
  one child data source. Zero or multiple children close as a bounded resource
  conflict.
- Discovery searches `data_source` results, paginates them, and accepts only an
  exact `Collab Documents` title. A title mismatch is never adopted, and
  multiple exact matches close as a conflict.
- First-time creation requires an explicitly configured page ID. With no
  configured resource and no exact data-source match, the adapter returns
  `resource-not-found` and never searches for or selects an arbitrary page.
- When the configured ID is a page parent, exact matches are scoped back to
  that page through their database container before reuse.
- Database creation sends schema properties under
  `initial_data_source.properties` and records both returned database and data
  source identities.
- Schema retrieve/update use `notion.dataSources.retrieve/update`.
- Document and manifest queries use `notion.dataSources.query` with
  `data_source_id`.
- Page creation uses a `data_source_id` parent.
- Manifest uploads use the versioned v5 SDK file-upload surface; the former
  mixed-version raw request and provider-body error path were removed.
- Work-area reconciliation preserves existing select options and adds missing
  values. Property type mismatches stop before mutation.

This follows the official
[2025-09-03 upgrade guide](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03)
and the official
[Notion JavaScript SDK](https://github.com/makenotion/notion-sdk-js).

## Provisioning Result

`WorkspaceNotionStorageProvisioner` implements the provider-neutral
`WorkspaceStorageProvisioner` port through injected credential and configured
resource resolvers.

Success evidence is released only after:

1. database/data-source identity is resolved or created;
2. the existing schema is inspected without mutation;
3. compatible missing schema and work-area options are reconciled;
4. the final schema is retrieved and validated;
5. a read-only Workspace projection reload validates source, revision, and
   document count.

The returned resource, schema, and projection revisions are bounded SHA-256
fingerprints. They do not expose database IDs, data-source IDs, credential
handles, tokens, request IDs, URLs, provider bodies, or raw exception messages.
The disposition is `created` for a new container, `reconciled` for a compatible
existing schema change, and `matched` for an unchanged validated binding.
Identical provider state replays to identical evidence.

The composition subpath now exports
`createWorkspaceNotionStorageProvisioner` and its dependency contract for
Admin/Board fan-in wiring.

## Focused Proof

`workspace-notion-provisioning.test.ts` covers:

- configured database to exactly one data source;
- direct data-source configuration;
- zero and multiple child data-source conflicts;
- exact-title mismatch followed by creation under an explicit page parent;
- missing explicit parent stopping without a database create call;
- schema retrieve/update through `dataSources`, including option union;
- query and page parent use of `data_source_id`;
- bounded `matched`, `created`, and `reconciled` evidence;
- stable replay evidence;
- type mismatch stop before mutation;
- failed reconciliation withholding success evidence and raw provider data.

## Validation

Passed:

```text
npx vitest run apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts
# 1 file, 15 tests passed

npm --prefix apps/components/core-domain/workspace run test
# 6 files, 38 tests passed

npm --prefix apps/components/core-domain/workspace run typecheck

npm --prefix apps/components/core-domain/workspace run lint
```

## Residuals

- No live Notion workspace was used; API behavior is proven with SDK v5 types
  and deterministic fakes.
- The provisioner intentionally depends on coordinator-owned credential-handle
  resolution and configured resource lookup. Admin/Board fan-in must supply
  those dependencies and persist any selected binding.

## Coordinator Takeover

The dispatched worker stopped responding before applying the explicit-parent
review finding. Orca task `task_37e2cb6933ab` was recorded as failed, its
materialized patch was preserved, and the Root Coordinator removed arbitrary
page selection, added the fail-closed proof, and reran the complete Workspace
validation above.
