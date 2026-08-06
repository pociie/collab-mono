# Team Notion v5 Implementation

## Scope

This lane migrated the two Team Notion readers to the Notion
`2025-09-03` database/data-source model:

- `TeamNotionAdapter`
- `LegacyTeamNotionRosterReader`

The package dependency was already coordinator-owned and satisfies the selected
SDK lane (`@notionhq/client` is declared at `^5.23.2`, newer than the v5.22
minimum). Both production clients now set `notionVersion: '2025-09-03'`
explicitly. No dependency manifests or lockfiles were edited by this lane.

## Implementation Evidence

- Added one Team-local data-source resolver shared by both readers.
- A configured ID is retrieved first as a direct data-source ID.
- If it is not a data source, it is retrieved as a database container and is
  accepted only when:
  - the database title exactly matches the expected Collab title;
  - the container exposes exactly one child data source;
  - the child reference and retrieved data-source title exactly match;
  - the retrieved child points back to the configured database.
- Unconfigured resources use paginated `data_source` search and require exactly
  one exact-title match across all pages. Similar titles and duplicate exact
  titles are rejected rather than selected by result position.
- All Team row reads now use `notion.dataSources.query` with
  `data_source_id`. Paginated queries reject malformed or repeated cursors
  without returning a partial projection.
- The legacy `discoveredDatabaseId` field remains stable and continues to
  report the containing database ID when it is available.
- Resolution, search, and query failures remain closed at the adapter boundary:
  `loadTeams()` returns an empty collection instead of adopting an ambiguous or
  mismatched resource.

These Team adapters are read-only. They contain no schema update or page
creation path, so `dataSources.update` and page creation with
`data_source_id` are not applicable to this lane.

## Test Evidence

`test/team-notion-v5.test.ts` adds fake-client coverage for:

- configured database to exactly one child data source;
- zero-child and multiple-child rejection;
- database, child-reference, and direct-data-source title mismatch rejection;
- direct data-source acceptance;
- paginated exact-title discovery after a mismatched first search result;
- duplicate exact-title search rejection;
- paginated `TeamNotionAdapter` data-source queries;
- paginated `LegacyTeamNotionRosterReader` data-source queries;
- preservation of the containing database identity.

## Validation

Passed:

```text
npm --prefix apps/components/core-domain/team-collaboration run test -- --run test/team-notion-v5.test.ts
  1 file passed; 10 tests passed

npm --prefix apps/components/core-domain/team-collaboration run test
  7 files passed; 61 tests passed

npm --prefix apps/components/core-domain/team-collaboration run typecheck
  passed

npm --prefix apps/components/core-domain/team-collaboration run lint
  passed

npx prettier --check <four Team Notion implementation/test files>
  passed after formatting
```

## Residuals

- Root typecheck and architecture fitness remain coordinator fan-in checks, as
  required by the shared evidence.
- SDK dependency pinning and lockfile state remain coordinator-owned.
- Schema mutation, page creation, and provisioning replay evidence belong to
  the provisioning-owning lane; these Team readers only discover and query
  existing data sources.
