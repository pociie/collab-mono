# Phase 4B Notion Provisioning Readiness

## Run Identity

- `execution_mode`: `orca_orchestration_read_only_review`
- Executor: dispatched Codex worker
  `term_b5253f23-bdb9-45fe-8149-33711f9d543f`
- Task: `task_0407b2bbc025`
- Dispatch: `ctx_c3e585ed551a`
- Started: `2026-07-27T11:34:20Z`
- Ended: `2026-07-27T11:47:50Z`
- Files written:
  `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase4b-contract-readiness/30-notion-provisioning-readiness.md`
- Source and test edits: none

## Decision

The current Team and Workspace Notion paths are **not safe to compose into the
Admin bootstrap journal**. Team is a read-only, title-discovered projection;
Workspace's operation named `test` can select an unrelated database, select an
arbitrary parent page, create a database, mutate its schema, and persist only an
in-memory database ID.

Accept a bounded Phase 4B implementation contract with all of these conditions:

1. a claimed setup session supplies an explicitly confirmed parent page and a
   `use-existing` or `provision-new` choice;
2. database-container IDs and data-source IDs are modeled separately;
3. read-only inspection and mutating provisioning are different use cases;
4. reconciliation is additive only, preserves unknown properties and select
   options, and stops on title/type/identity ambiguity;
5. new resources have an Admin-operation-derived, non-secret binding marker so
   recovery never depends on a display title alone;
6. Team schema provisioning, Workspace schema provisioning, and first-directory
   creation record three separate bounded receipt IDs in the existing Admin
   journal;
7. discovered IDs are persisted as non-secret Admin configuration facts, not in
   Team/Workspace runtime singletons and not in a second journal;
8. a provider error is converted to a closed safe code before it crosses the
   adapter boundary.

This contract permits a first-time create-or-match bootstrap. It does **not**
approve the later general-purpose Phase 8 last-writer-wins page updater; mutable
row updates without a provider conditional-write contract remain unresolved.

## Exact Current Source Evidence

| Finding             | Exact current behavior                                                                                                                                                                                                                                                                          | Current authority owner                   | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NOTION-CURRENT-01` | Team accepts only one optional Teams database ID plus a raw token. It has no parent-page, mode, full binding map, schema plan, or provisioning result contract.                                                                                                                                 | Team inbound storage port                 | [Team storage input and test DTOs](../../../../../apps/components/core-domain/team-collaboration/application/ports/inbound/team-storage.ts#L17)                                                                                                                                                                                                                                                                           |
| `NOTION-CURRENT-02` | Team searches the whole connected workspace by each display title, uses the first exact-title search result, and suppresses search failures. Only the Teams ID can be configured; the other four IDs are discovered by title.                                                                   | `TeamNotionAdapter`                       | [Team discovery](../../../../../apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts#L98)                                                                                                                                                                                                                                                                                       |
| `NOTION-CURRENT-03` | If any of Teams, Users, Memberships, or Projects cannot be found, Team returns an empty list. Its test use case then returns `ok: true`, including for zero records, and converts thrown exception messages directly into diagnostics.                                                          | Team test use case                        | [Missing-database behavior](../../../../../apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts#L131), [test result mapping](../../../../../apps/components/core-domain/team-collaboration/application/use-cases/storage-endpoint/test-team-storage-use-case.ts#L21)                                                                                                            |
| `NOTION-CURRENT-04` | Team's Notion adapter only loads pages. It does not create/reconcile databases or schemas and does not implement the directory upsert/reconcile collaborations.                                                                                                                                 | `TeamNotionAdapter`                       | [Only public operation](../../../../../apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts#L304), [current directory contract](../../../../../apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts#L104)                                                                                                                                |
| `NOTION-CURRENT-05` | The current provider-neutral-looking Team reconciliation receipt is physically file-shaped (`files`, seven YAML file keys, file revision, Obsidian blocker). It cannot truthfully describe five Notion data sources without semantic aliasing.                                                  | Team application outbound port            | [File receipt shape](../../../../../apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts#L55)                                                                                                                                                                                                                                                                                      |
| `NOTION-CURRENT-06` | Workspace has a real schema definition and detects missing names and type mismatches.                                                                                                                                                                                                           | `WorkspaceNotionAdapter`                  | [Workspace schema contract](../../../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts#L86)                                                                                                                                                                                                                                                                                |
| `NOTION-CURRENT-07` | Workspace's `findOrCreateDatabase` treats any configured-ID retrieve error as permission to fall back, accepts the first database returned by a broad `Collab` search without checking its title, and otherwise chooses the first accessible page as the parent.                                | `WorkspaceNotionAdapter`                  | [Find/create behavior](../../../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts#L214)                                                                                                                                                                                                                                                                                    |
| `NOTION-CURRENT-08` | `ensureSchema` adds missing properties, but when area IDs are supplied it replaces the complete `WorkAreaId` select option list. It computes type mismatches but still applies the patch.                                                                                                       | `WorkspaceNotionAdapter`                  | [Schema mutation](../../../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts#L276)                                                                                                                                                                                                                                                                                         |
| `NOTION-CURRENT-09` | The Notion branch of `TestWorkspaceStorage` calls `findOrCreateDatabase`, persists a discovered ID, calls `ensureSchema`, and then returns `ok: true`. It ignores `typeMismatches`, so connectivity, creation, schema mutation, and successful provisioning are collapsed into one test result. | Workspace application test use case       | [Mutating test flow](../../../../../apps/components/core-domain/workspace/application/use-cases/test-workspace-storage-use-case.ts#L111)                                                                                                                                                                                                                                                                                  |
| `NOTION-CURRENT-10` | Workspace's direct file-upload path pins `2026-03-11` while its SDK client calls use the package default. One error includes the provider response body in the thrown message.                                                                                                                  | `WorkspaceNotionAdapter`                  | [Mixed direct request and raw-body error](../../../../../apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts#L475)                                                                                                                                                                                                                                                                 |
| `NOTION-CURRENT-11` | Both core packages pin `@notionhq/client` `^2.3.0`; current code uses `databases.query/retrieve/update` for schema and rows.                                                                                                                                                                    | Team and Workspace package manifests      | [Team dependency](../../../../../apps/components/core-domain/team-collaboration/package.json#L45), [Workspace dependency](../../../../../apps/components/core-domain/workspace/package.json#L45)                                                                                                                                                                                                                          |
| `NOTION-CURRENT-12` | Admin and Board runtime configuration retain raw tokens and one database ID in process memory with environment fallbacks. `notionConfigured` means only token-plus-one-ID, not six verified schemas.                                                                                            | Admin/Board runtime config services       | [Admin config](../../../../../apps/components/generic-sub-domain/admin/adapters/outbound/storage/runtime-config/storage-config.service.ts#L23), [Board config](../../../../../apps/components/generic-sub-domain/board/adapters/outbound/storage/runtime-config/workspace-storage-config.service.ts#L9)                                                                                                                   |
| `NOTION-CURRENT-13` | Board's "persist discovered documents DB ID" callback only writes the in-memory runtime config service. Team has no corresponding persistence for its four title-discovered IDs.                                                                                                                | Board and Admin composition               | [Board provider wiring](../../../../../apps/components/generic-sub-domain/board/composition/workspace-storage/workspace-storage.providers.ts#L70), [Team provider wiring](../../../../../apps/components/generic-sub-domain/admin/composition/team-storage/team-storage.providers.ts#L58)                                                                                                                                 |
| `NOTION-CURRENT-14` | Current Admin and Board `/admin/storage/test` callers accept raw provider credentials and the legacy single database ID. Neither current path records a bootstrap step receipt.                                                                                                                 | Admin and Board HTTP/CQRS composition     | [Admin caller](../../../../../apps/components/generic-sub-domain/admin/adapters/inbound/http/admin.controller.ts#L75), [Board caller](../../../../../apps/components/generic-sub-domain/board/adapters/inbound/http/admin.controller.ts#L141)                                                                                                                                                                             |
| `NOTION-CURRENT-15` | Admin already owns exactly the required three operation steps, closed failure codes, retryability/reconciliation state, and a safe `receiptId` per step. Successful step receipts must match a bounded identifier grammar.                                                                      | Admin security-control domain/application | [Journal shape](../../../../../apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts#L39), [step recording](../../../../../apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts#L28), [receipt validation](../../../../../apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts#L263) |
| `NOTION-CURRENT-16` | Admin durable storage configuration has one `resource_kind/resource_id` pair. It can represent a parent or one database, not a confirmed parent plus six database/data-source pairs.                                                                                                            | Admin control store                       | [Current schema](../../../../../apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts#L90), [current redacted model](../../../../../apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts#L126)                                                                                                                                              |
| `NOTION-CURRENT-17` | There are no Team, Workspace, Admin, or Board tests that exercise either Notion adapter, Notion schema provisioning, title ambiguity, retry-after-unknown-create, or Notion receipt restart behavior.                                                                                           | Package test suites                       | [Team tests](../../../../../apps/components/core-domain/team-collaboration/test/), [Workspace tests](../../../../../apps/components/core-domain/workspace/test/)                                                                                                                                                                                                                                                          |

## Contradictions Against The Active Plan

The active plan requires a confirmed parent, explicit mode, type-aware
reconciliation, non-destructive mismatch stops, durable non-secret IDs, secret
storage, and idempotent create/reconcile
([Notion requirements](../../storage-bootstrap-invitation-access-loop-plan.md#L943)).
Current source contradicts those requirements as follows:

| Plan contract                                           | Current contradiction                                                                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Explicitly selected/confirmed parent                    | Workspace selects `pageSearch.results[0]`; Team has no parent input.                                                                  |
| Use-existing versus provision-new                       | Both inputs collapse the modes; Workspace silently falls from failed retrieve to discovery/create.                                    |
| Verify names **and types**                              | Team verifies neither; Workspace computes mismatches but the test ignores them and still returns success.                             |
| Add compatible properties, stop on destructive mismatch | Workspace patches before stopping and replaces a full select option list.                                                             |
| Durable discovered IDs                                  | Board writes an in-memory singleton; Team retains only a discovered Teams ID on the adapter instance.                                 |
| Token in secret store                                   | Runtime services accept/store raw token strings and fall back directly to process environment.                                        |
| Idempotent create/reconcile                             | Team has no creator. Workspace's search-then-create has no exact identity, parent constraint, marker, or unknown-outcome recovery.    |
| Do not identity-match by display title alone            | Team matches four resources by title; Workspace accepts the first broad search result.                                                |
| Reuse Workspace-owned `Collab Documents` capability     | That capability currently combines test, selection, creation, mutation, and runtime persistence and cannot be safely reused by Admin. |

The Phase 4 coordinator must distinguish durable steps and prevent duplicate
first identities
([Phase 4 contract](../../storage-bootstrap-invitation-access-loop-plan.md#L1570)).
The current Notion paths do not collaborate with that coordinator at all.

## Official Notion Semantics Verified For This Lane

Only official Notion documentation was used for unstable provider behavior.

1. The latest API version is `2026-03-11`. The official versioning guide says
   the TypeScript SDK needs `v5.12.0` or later for that version; SDK major
   versions can change the default API version.
   [Versioning](https://developers.notion.com/reference/versioning),
   [2026-03-11 upgrade guide](https://developers.notion.com/guides/get-started/upgrade-guide-2026-03-11).
2. Since `2025-09-03`, a database is a container and its child data sources own
   schema and rows. Database IDs and data-source IDs are not interchangeable.
   Query, retrieve-schema, and update-schema operations use a data-source ID.
   [2025-09-03 upgrade guide](https://developers.notion.com/guides/get-started/upgrade-guide-2025-09-03),
   [Database object](https://developers.notion.com/reference/database),
   [Data source object](https://developers.notion.com/reference/data-source).
3. Creating a database with its first schema uses an explicitly supplied parent
   and `initial_data_source`; adding another table to a container is a separate
   create-data-source operation.
   [Create a database](https://developers.notion.com/reference/create-a-database),
   [Create a data source](https://developers.notion.com/reference/create-a-data-source).
4. Search is not exhaustive or immediately indexed. It is inappropriate as the
   identity authority for provisioning. Direct page children can be paginated
   and include `child_database` blocks, which provides a parent-scoped recovery
   surface.
   [Search limitations](https://developers.notion.com/reference/search-optimizations-and-limitations),
   [Retrieve block children](https://developers.notion.com/reference/get-block-children),
   [Child database blocks](https://developers.notion.com/reference/block).
5. Every data source requires exactly one title property. The API rejects a
   source with no title or attempts to add/remove the title property.
   [Data source properties](https://developers.notion.com/reference/property-object).
6. Updating a select or multi-select configuration removes existing options
   omitted from the submitted list. A safe additive reconciliation must union
   existing and required options rather than submit only required options.
   [Update data source properties](https://developers.notion.com/reference/update-data-source-properties).
7. Property type changes can make data stop being returned. The active-plan
   stop-on-mismatch rule is therefore stricter and safer than provider
   conversion.
   [Update a data source](https://developers.notion.com/reference/update-a-data-source).
8. A `404 object_not_found` can mean either no such resource or no access. A
   failed exact-ID retrieve must not authorize fallback discovery or creation.
   A `409 conflict_error` may be retryable after re-reading, and `429` must
   honor `Retry-After`.
   [Status codes](https://developers.notion.com/reference/status-codes),
   [Request limits](https://developers.notion.com/reference/request-limits).
9. The documented create-database, create-data-source, and create-page request
   schemas expose no idempotency-key parameter. This report therefore makes the
   conservative inference that provider-side request idempotency is unproven;
   retries must reconcile by stable Collab identity before another create.
   [Create a database](https://developers.notion.com/reference/create-a-database),
   [Create a page](https://developers.notion.com/reference/post-page).

## Proposed Smallest Contracts

### Selection And Binding DTOs

The HTTP/setup DTO may contain the plaintext token only at the protected inbound
boundary. Team/Workspace application ports receive an opaque request-scoped
credential handle supplied by Admin composition, never a raw token or Notion SDK
object.

```ts
type NotionProvisionMode = 'use-existing' | 'provision-new';

type NotionResourceKey =
  | 'teams'
  | 'users'
  | 'memberships'
  | 'projects'
  | 'work-areas'
  | 'documents';

interface NotionResourceBinding {
  readonly databaseId: string;
  readonly dataSourceId: string;
}

interface NotionProvisioningSelection {
  readonly parentPageId: string;
  readonly mode: NotionProvisionMode;
  readonly existing?: Partial<Record<NotionResourceKey, NotionResourceBinding>>;
}

interface StorageCredentialHandle {
  readonly credentialHandleId: string;
}
```

Rules:

- `parentPageId`, every database ID, and every data-source ID are normalized
  UUID identifiers.
- `use-existing` requires all resources for the selected step. A database with
  multiple data sources requires an explicit data-source ID.
- `provision-new` does not adopt an unmarked similarly titled resource. Such a
  resource is a conflict until the operator explicitly selects it.
- The parent, mode, existing bindings, schema-contract versions, and stable
  binding-marker seed are part of the Admin operation request fingerprint.
- The credential handle cannot be serialized into a receipt, audit, read model,
  query cache, or runtime status.

### Separate Inspect And Provision Ports

Add provider-neutral application capabilities to the existing explicit
`/inbound` and `/composition` public surfaces:

```ts
interface InspectTeamStorageProvisioning {
  conduct(input: InspectStorageProvisioningInput): Promise<StorageProvisioningPlan>;
}

interface ProvisionTeamStorage {
  conduct(input: ProvisionStorageInput): Promise<BoundedProvisioningReceipt>;
}

interface InspectWorkspaceStorageProvisioning {
  conduct(input: InspectStorageProvisioningInput): Promise<StorageProvisioningPlan>;
}

interface ProvisionWorkspaceStorage {
  conduct(input: ProvisionStorageInput): Promise<BoundedProvisioningReceipt>;
}
```

`inspect` is read-only: retrieve the confirmed parent and exact bindings, return
an additive schema plan, and never create or patch. `provision` is mutating and
is invoked only by the Admin bootstrap coordinator after `prepare`. The
application ports expose plain Collab DTOs, not `@notionhq/client` types.

The existing `TestWorkspaceStorage` contract must no longer call
`findOrCreateDatabase` or `ensureSchema`. Compatibility callers may temporarily
map it to `inspect`, but a successful test means only verified access plus a
safe plan; it does not mean provisioned.

### Frozen Minimum Schema

The title choice must be explicit because Notion requires exactly one:

| Resource    | Canonical property types                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Teams       | `Name:title`, `TeamId:rich_text`, `Short:rich_text`, `Accent:rich_text`, `Language:rich_text`, `Status:select`                                                 |
| Users       | `DisplayName:title`, `UserId:rich_text`                                                                                                                        |
| Memberships | `UserId:title`, `TeamId:rich_text`, `Role:select`                                                                                                              |
| Projects    | `Name:title`, `ProjectId:rich_text`, `TeamId:rich_text`, `Description:rich_text`, `Color:rich_text`, `Status:select`, `ActiveWorkAreaIds:multi_select`         |
| Work Areas  | `Label:title`, `WorkAreaId:rich_text`, `Description:rich_text`, `Color:rich_text`, `Order:number`                                                              |
| Documents   | preserve Workspace's current `Name:title`, `DocId/TeamId/ProjectId:rich_text`, `Status:select`, `DueDate:date`, `manifest:files`, `WorkAreaId:select` contract |

Reconciliation may:

- add a missing non-title canonical property;
- add required select/multi-select options by submitting the union of existing
  and required options;
- preserve every unknown property and option.

Reconciliation must not rename/remove a property, change a property type,
replace an option list, move/trash a database or data source, or add a second
title. A differently named existing title property is `invalid-schema`, not
permission to add the canonical title.

### Create, Recover, Reconcile, And Conflict Rules

#### Schema resources

For `provision-new`, derive a stable visible marker from
`operationId + resourceKey + schemaContractVersion`; it is an identifier, not a
secret. Put it in the database description (and validate it after create).

1. Enumerate the confirmed parent's direct children with pagination.
2. If exactly one database has the marker, retrieve its container and selected
   data source, verify parent and schema, and converge on it.
3. If more than one has the marker, return `ambiguous-resource` and do not
   mutate.
4. If none has the marker but a same-title unmarked database exists, return
   `unconfirmed-existing-resource`.
5. Otherwise create the database plus `initial_data_source` under the exact
   parent and immediately persist the returned database/data-source pair in the
   Admin resource-binding store.
6. After a timeout, `409`, or transport loss with unknown outcome, do not replay
   create. Re-enumerate by marker. One match converges; multiple matches stop;
   no match after a bounded observation/retry window returns
   `unknown-create-outcome`/`cleanup-required`.

For `use-existing`, retrieve the exact database and data source, verify their
parent relationship and selected parent page, then apply only the approved
additive schema plan. `404` is an access/not-found stop, never a discovery
fallback.

#### First-directory pages

Phase 4B should be create-or-match, not general update:

1. query the exact bound data source using the stable Collab identity property;
2. for memberships query the compound `TeamId + UserId` identity;
3. zero rows: create one row;
4. one row: require every bootstrap-owned value to match the prepared intent;
5. divergent identity or intent: return `identity-conflict` without update;
6. more than one row: return `duplicate-stable-id`;
7. after an unknown create outcome, query again before any retry.

The Admin singleton and one serialized Notion writer prevent two Collab
bootstrap writers. They do not lock out humans or other integrations. Because
the official create contract documents no unique constraint or idempotency key,
duplicate detection and the no-blind-retry rule remain mandatory.

General mutable page upserts from Phase 8 are not included here. Notion's page
update contract does not provide the conditional revision contract already
proven for Obsidian, so a later writer must define Collab-owned-field conflict
policy before overwriting an existing row.

## Bounded Receipt Compatible With The Admin Journal

No new Team, Workspace, or Board journal is needed.

```ts
type ProvisioningOutcome = 'matched' | 'created' | 'patched';

interface BoundedProvisioningResourceReceipt {
  readonly resource: NotionResourceKey;
  readonly outcome: ProvisioningOutcome;
  readonly addedProperties: readonly CanonicalPropertyName[];
}

interface BoundedProvisioningReceipt {
  readonly receiptId: string;
  readonly contractVersion: 'notion-team-v1' | 'notion-workspace-v1' | 'notion-directory-v1';
  readonly status: 'succeeded';
  readonly resources: readonly BoundedProvisioningResourceReceipt[];
}
```

Bounds and persistence:

- Team receipt has exactly five resources; Workspace exactly one; first
  directory has at most the five active-plan entity kinds.
- `addedProperties` is a bounded enum list, never provider content.
- Admin generates
  `notion.<step>.v1.<digest-of-final-binding-and-schema-fingerprint>`. The
  digest input contains the final non-secret resource bindings and contract
  versions, not action labels, so a later matched replay yields the same ID.
- The format fits the Admin journal's current 200-character safe receipt
  grammar. Only `receiptId` is persisted on `bootstrap_operation`.
- Database/data-source IDs and schema versions are persisted separately as
  resource configuration facts in the Admin control store.
- Operation audits retain their existing event type and subject identifiers;
  they do not receive the receipt body.
- Public setup progress may expose step, status, safe code, retryability, and
  bounded resource outcomes. It must omit resource IDs, token/credential
  handles, idempotency material, provider request IDs, URLs, response bodies,
  and exception messages.

Step mapping:

| Admin step          | Notion work                                                                             | Success receipt                        |
| ------------------- | --------------------------------------------------------------------------------------- | -------------------------------------- |
| `team-storage`      | inspect/provision five Team schemas and persist five bindings                           | `notion.team-storage.v1.<digest>`      |
| `workspace-storage` | inspect/provision Documents schema and persist one binding                              | `notion.workspace-storage.v1.<digest>` |
| `first-directory`   | create-or-match prepared first user, team, membership, project, and selected work areas | `notion.first-directory.v1.<digest>`   |

## Safe Error Vocabulary And Admin Mapping

| Safe adapter/application code                                                                     | Admin failure code | Retryable                                | Reconciliation required               |
| ------------------------------------------------------------------------------------------------- | ------------------ | ---------------------------------------- | ------------------------------------- |
| `invalid-credential`                                                                              | `unavailable`      | no; new secret/configuration required    | no                                    |
| `parent-not-accessible`, `resource-not-accessible`                                                | `unavailable`      | yes after operator access repair         | no                                    |
| `rate-limited`, `provider-unavailable`                                                            | `unavailable`      | yes; honor bounded backoff/`Retry-After` | no                                    |
| `write-capability-missing`                                                                        | `read-only`        | yes after capability repair              | no                                    |
| `title-property-conflict`, `property-type-mismatch`                                               | `invalid-schema`   | no                                       | yes                                   |
| `unconfirmed-existing-resource`, `ambiguous-resource`, `duplicate-stable-id`, `identity-conflict` | `conflict`         | no                                       | yes                                   |
| `unknown-create-outcome`, `partial-binding-persist`                                               | `cleanup-required` | no blind retry                           | yes                                   |
| `unexpected-provider-failure`                                                                     | `internal`         | no by default                            | yes if any mutation may have occurred |

The adapter may inspect official structured status/code fields. It must not copy
the provider's message/body or a raw exception into diagnostics, receipts,
audits, logs, or tests.

## Durable Configuration And Migration

### Admin control-store migration

Add an additive Admin schema migration (expected next version: `4`) for a
`storage_resource_binding` table owned by the existing control store. It is a
configuration registry, not an operation journal. Minimum columns:

- storage configuration revision;
- provider (`notion`);
- confirmed parent page ID;
- bounded logical resource key;
- database ID;
- data-source ID;
- schema contract version;
- non-secret binding marker;
- created/updated timestamps.

Use a unique key on configuration revision plus logical resource key and a
uniqueness check for each database/data-source binding. Binding compare-and-set
and the related bootstrap step CAS should be orchestrated by Admin. Keep partial
bindings on failure so restart reconciliation has facts; do not erase external
state.

The current singleton storage configuration continues to own provider, parent
page, secret reference, and revision. The encrypted secret store continues to
own the token. Team and Board runtime configuration become read-through
compatibility adapters over Admin-owned redacted configuration rather than
authoritative stores.

### API/SDK migration

- Upgrade both package-local Notion dependencies and the lockfile to an SDK
  version supporting `2026-03-11` (`v5.12.0+` per official guidance).
- Construct every SDK client with one explicit `notionVersion`.
- Replace schema/row calls with `dataSources.retrieve/query/update`; retain
  `databases.retrieve/create` only for the container operations they own.
- Replace the latest-version search filter model if search remains for
  non-authoritative UI discovery; provisioning identity must not use it.
- Remove the mixed raw-fetch/old-SDK model or place all calls behind one
  versioned Notion transport that returns safe local errors.

### Existing installations

- Preserve legacy Notion configurations as read-only until an authorized
  migration confirms a parent and resolves every data source.
- Treat `NOTION_TEAMS_DB_ID` and `NOTION_DOCUMENTS_DB_ID` as legacy database
  container IDs. Retrieve the container's child data sources; exactly one may
  be proposed for operator confirmation, while zero or multiple is a stop.
- Do not auto-adopt the other Team databases by title. Require exact IDs or an
  explicit new-provision choice.
- After confirmed migration, store the token under the existing encrypted
  secret reference and store all bindings in the Admin registry. Environment
  fallback may remain a temporary read-only compatibility source but cannot
  authorize new provisioning.
- No package rename, root facade export, root workspace change, or dependency
  cycle is required. New contracts belong on the existing explicit `inbound`
  and `composition` subpaths.

## Likely Implementation Files

### Team core domain

- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-storage.ts`
- new
  `apps/components/core-domain/team-collaboration/application/ports/outbound/team-storage-provisioner.ts`
- new inspection/provision use cases under
  `apps/components/core-domain/team-collaboration/application/use-cases/storage-endpoint/`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion.adapter.ts`
  or a new dedicated provisioning adapter beside it
- new bounded/versioned Notion transport under
  `apps/components/core-domain/team-collaboration/adapters/outbound/notion/`
- `apps/components/core-domain/team-collaboration/composition/team/team-storage-composition.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts`
  only if the coordinator selects a provider-neutral `resources` receipt
  migration; do not relabel Notion resources as YAML files
- `apps/components/core-domain/team-collaboration/package.json`

### Workspace core domain

- `apps/components/core-domain/workspace/application/ports/inbound/workspace-storage.ts`
- `apps/components/core-domain/workspace/application/use-cases/test-workspace-storage-use-case.ts`
- new inspection/provision use cases under
  `apps/components/core-domain/workspace/application/use-cases/`
- `apps/components/core-domain/workspace/adapters/outbound/notion/workspace-notion.adapter.ts`
- new bounded/versioned Notion transport under
  `apps/components/core-domain/workspace/adapters/outbound/notion/`
- `apps/components/core-domain/workspace/composition/workspace/workspace-storage-composition.ts`
- `apps/components/core-domain/workspace/package.json`

### Admin/Board runtime and control plane

- `apps/components/generic-sub-domain/admin/domain/security-control/security-control.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/ports/control-store.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.ts`
  plus a serial Team/Workspace provisioning orchestrator
- `apps/components/generic-sub-domain/admin/application/security-control/storage-security-control.service.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.ts`
- `apps/components/generic-sub-domain/admin/composition/team-storage/`
- `apps/components/generic-sub-domain/admin/adapters/outbound/storage/runtime-config/storage-config.service.ts`
- `apps/components/generic-sub-domain/board/composition/workspace-storage/`
- `apps/components/generic-sub-domain/board/adapters/outbound/storage/runtime-config/workspace-storage-config.service.ts`
- protected HTTP/CQRS callers selected by the Admin HTTP/session fan-in lane
- root `package-lock.json` only for the selected package dependency migration

## Required Tests

1. Team mocked-adapter contract:
   empty parent, explicit existing bindings, same-title unmarked conflict,
   marker recovery, multiple marker conflict, missing property add, type/title
   mismatch stop, preserved extra properties/options, 404 access stop, 429
   retry mapping, unknown create outcome, partial five-resource receipt,
   replay convergence, and first-directory zero/one/many row behavior.
2. Workspace mocked-adapter contract:
   the same schema/create/retry cases for Documents, including proof that
   `inspect` never mutates and that area option union never deletes an existing
   option.
3. Application tests proving `test` cannot call create/update/persist and
   `provision` cannot run without a prepared operation context.
4. Admin SQLite migration/restart tests for all six bindings, partial bindings,
   same receipt after replay, receipt grammar, step CAS, safe error mapping, and
   absence of credential/provider body/raw message/idempotency material in
   database bytes, audits, receipts, logs, and DTOs.
5. Admin/Board composition and controller tests proving setup-session or
   `storage:manage` authorization, correct credential-handle lifetime, and no
   runtime-singleton authority.
6. Opt-in live tests must use one disposable confirmed parent serially. They
   must not run concurrent workers against the same parent/data sources and
   must have an explicit cleanup/retention decision.

Likely focused test files:

- new
  `apps/components/core-domain/team-collaboration/test/team-notion-provisioning.test.ts`
- new
  `apps/components/core-domain/workspace/test/workspace-notion-provisioning.test.ts`
- new storage use-case tests in both core packages
- extend
  `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-store.test.ts`
- extend
  `apps/components/generic-sub-domain/admin/application/security-control/bootstrap-coordination.service.test.ts`
- new Admin/Board composition/controller Notion tests

## Validation Commands

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
npm --prefix apps/components/core-domain/workspace run test
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix apps/components/core-domain/workspace run lint
npx vitest run apps/components/generic-sub-domain/admin
npx vitest run apps/components/generic-sub-domain/board
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
npm --prefix apps/components/generic-sub-domain/board run typecheck
npm --prefix apps/components/generic-sub-domain/board run lint
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
npm run typecheck
npm run fitness
```

Run the selected E2E profile only after following `e2e/AGENTS.md` and after the
HTTP/session fan-in freezes the protected endpoints.

## Stop Conditions

Stop the implementation or return a failed Admin step without another provider
mutation when:

- the parent page is not explicitly confirmed;
- an exact existing database/data-source pair is missing, inaccessible, under a
  different parent, or ambiguous;
- a database contains multiple sources and the selected source is not explicit;
- identity would rely only on a display title or non-exhaustive search result;
- an existing canonical property has the wrong type or the canonical title
  cannot be satisfied without rename/add/remove;
- any planned schema request would omit an existing option or property;
- a same-title unmarked resource or multiple matching markers exist;
- a create outcome is unknown and marker reconciliation has not converged;
- a stable page identity query returns more than one row or one divergent row;
- a raw provider error/body would cross the adapter boundary;
- resource bindings cannot survive restart in the Admin control store;
- success cannot yield one deterministic receipt ID accepted by the existing
  Admin journal;
- the implementation requires a package-root export, dependency cycle, root
  workspace change, or second operation journal.

## Residual Risks

- Notion does not provide a proven application idempotency key or unique
  constraint for Collab rich-text IDs. The proposed marker/query reconciliation
  converts uncertain outcomes into converge-or-stop behavior; it does not make
  provider create atomic.
- Search and potentially UI-visible child enumeration may lag. The bounded
  recovery window must stop rather than issue a second uncertain create.
- Human or other-integration edits can race with Collab. Phase 4B avoids updates
  to divergent first-directory rows; general mutable Phase 8 writes still need
  a conflict/ownership decision.
- A crash can occur between provider creation and local binding persistence.
  The operation-derived marker is required to recover that gap.
- Six external resources plus local state are not one distributed transaction.
  Partial bindings and journal receipts are reconciliation evidence, not a
  rollback promise.
- The active plan does not yet define member `title`/`enrolledAt` Notion
  properties even though the newer Team directory port carries those values.
  Phase 4B should not invent them; Phase 8/invitation persistence must resolve
  the extension.

## Finding Classification

### Accepted

- `NOTION-A01`: Current Team and Workspace Notion behavior must remain outside
  secure bootstrap composition until the inspect/provision split is
  implemented.
- `NOTION-A02`: Explicit confirmed parent, explicit mode, exact database and
  data-source bindings, and an operation-derived marker are mandatory.
- `NOTION-A03`: Migrate schema and row operations to the current data-source API
  with one explicit API version.
- `NOTION-A04`: Schema reconciliation is additive only; unknown properties and
  options are preserved, and title/type mismatches stop.
- `NOTION-A05`: Phase 4B first-directory behavior is create-or-exact-match. It
  does not mutate divergent existing rows.
- `NOTION-A06`: Admin remains the only journal/receipt authority. Add a durable
  resource-binding registry inside the existing control store and persist only
  deterministic receipt IDs on operation steps.
- `NOTION-A07`: Structured provider failures are mapped to closed safe codes;
  provider messages/bodies never cross the adapter.
- `NOTION-A08`: Existing legacy Notion configuration remains read-only until an
  authorized exact-ID/data-source migration succeeds.

### Rejected Or Non-Applicable

- `NOTION-R01`: Reject global title search as provisioning identity.
- `NOTION-R02`: Reject selecting the first accessible page or first broad
  database result.
- `NOTION-R03`: Reject treating `storage/test` as permission to create, patch,
  or persist configuration.
- `NOTION-R04`: Reject treating type mismatches as warnings after mutation.
- `NOTION-R05`: Reject replacing select/multi-select options with only the
  requested list.
- `NOTION-R06`: Reject falling back from an exact-ID `404` to discovery/create.
- `NOTION-R07`: Reject title-only retry, blind create retry, or provider-side
  idempotency assumptions.
- `NOTION-R08`: Reject serializing Notion SDK objects, raw errors, request IDs,
  credentials, or bodies through application ports or receipts.
- `NOTION-R09`: Reject a Team/Workspace/Board provisioning journal; the existing
  Admin operation remains the authority.
- `NOTION-R10`: Invitations and general mutable Phase 8 row updates are not part
  of this Phase 4B first-time provisioning slice.

### Unresolved

- `NOTION-U01`: Full Phase 8 mutable page upserts need a chosen ownership and
  conflict contract because current official page updates do not prove
  conditional revision writes.
- `NOTION-U02`: The exact Admin composition for request-scoped credential
  handles versus provisional encrypted-secret storage belongs to the Admin
  HTTP/session fan-in; no raw token may be persisted in receipts either way.
- `NOTION-U03`: The Team file-shaped reconciliation receipt should either remain
  Obsidian-specific or be migrated to a provider-neutral resource receipt.
  Fan-in must choose; Notion must not masquerade as seven YAML files.
- `NOTION-U04`: The active plan's Notion membership schema omits `title` and
  `enrolledAt` carried by the current Team directory port. Defer those columns
  until invitation persistence/Phase 8 explicitly selects them.
- `NOTION-U05`: Live provider verification remains unrun. Mocked contracts and a
  serial disposable-parent live profile are mandatory before adapter parity is
  claimed.
