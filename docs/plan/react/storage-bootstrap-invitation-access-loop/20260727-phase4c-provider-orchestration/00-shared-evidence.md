# Phase 4C Provider Orchestration Shared Evidence

## Wave Decision

This wave upgrades the Notion transport model and characterizes the Obsidian
creation stop before composing provider success into Admin.

The coordinator owns dependency versions, the shared contract, fan-in,
Admin/Board composition, and final validation. Two source writers may work in
parallel because their file ownership does not overlap:

| Lane                | Exclusive ownership                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| Team Notion v5      | Team Notion adapters, Team-focused tests, and `10-team-notion-v5-implementation.md`                           |
| Workspace Notion v5 | Workspace Notion adapter/provisioner, Workspace-focused tests, and `20-workspace-notion-v5-implementation.md` |

Neither worker may edit root/package lock files, Admin, Board, Web, the active
plan, or the other package.

## Frozen Provider Decisions

### Obsidian

Selected containment: **operator-prepared canonical scaffold**.

The official Local REST API 5.0.2 source routes whole-file PUT directly to
`vault.adapter.write`. It does not inspect `If-None-Match` and does not expose
an exclusive-create operation. A missing canonical file therefore remains
`obsidian-create-if-absent-unproven`, with no PUT or PATCH. Existing compatible
canonical files may be conditionally reconciled.

Primary evidence:

- https://github.com/coddingtonbear/obsidian-local-rest-api
- https://raw.githubusercontent.com/coddingtonbear/obsidian-local-rest-api/main/src/requestHandler.ts
- https://raw.githubusercontent.com/coddingtonbear/obsidian-local-rest-api/main/src/vaultOperations.ts

### Notion

Selected model: **Notion API `2025-09-03` data-source model through the official
SDK v5**.

- database is the container;
- data source owns the schema and query surface;
- page creation uses `data_source_id`;
- existing configured database IDs are resolved to a concrete child data
  source before schema/query work;
- multiple child data sources require an explicit deterministic selection or a
  bounded conflict, never “first result wins”;
- search handles `data_source` results;
- created databases store both database and initial data-source identity;
- no provider response body or credential enters the common receipt.

Primary evidence:

- https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03
- https://developers.notion.com/reference/data-source
- https://github.com/makenotion/notion-sdk-js

The coordinator upgraded both owning packages to
`@notionhq/client@^5.22.0` before dispatch. Workers must not run dependency
installation.

## Required Proof

- Existing database ID resolves to exactly one data source.
- Direct data-source ID remains accepted.
- Zero and multiple data-source cases fail with closed, bounded outcomes.
- Search never accepts a title-mismatched resource.
- Schema reads and updates use `notion.dataSources`.
- Page query and creation use `data_source_id`.
- Replaying provisioning returns stable resource/schema/projection evidence.
- Team and Workspace package tests, typecheck, lint, root typecheck, and
  architecture fitness pass after fan-in.
