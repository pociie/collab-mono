import { createHash } from 'node:crypto';
import { Client } from '@notionhq/client';
import type {
  ProvisionTeamDirectoryInput,
  TeamDirectoryProvisioningDiagnosticCode,
  TeamDirectoryProvisioningEntityReceipt,
  TeamDirectoryProvisioningFailureCode,
  TeamDirectoryProvisioningPhase,
  TeamDirectoryProvisioningResource,
  TeamDirectoryProvisioningResourceBinding,
  TeamDirectoryProvisioningResourceReceipt,
} from '../../../application/ports/inbound/team-directory-provisioning.js';
import type {
  TeamDirectoryProvisioner,
  TeamDirectoryProvisioningOutcome,
} from '../../../application/ports/outbound/team-directory-provisioning.js';
import { TEAM_NOTION_API_VERSION } from './notion-data-source.js';

export const TEAM_NOTION_SCHEMA_CONTRACT_VERSION = 'team-notion-schema-v1';

type NotionPropertyType =
  | 'title'
  | 'rich_text'
  | 'select'
  | 'multi_select'
  | 'number'
  | 'date'
  | 'relation';

interface PropertyDefinition {
  readonly type: NotionPropertyType;
  readonly options?: readonly string[];
  readonly relationResource?: TeamDirectoryProvisioningResource;
}

interface ResourceDefinition {
  readonly resource: TeamDirectoryProvisioningResource;
  readonly title: string;
  readonly identityProperty: string;
  readonly properties: Readonly<Record<string, PropertyDefinition>>;
}

interface ResolvedResource {
  readonly definition: ResourceDefinition;
  readonly binding: TeamDirectoryProvisioningResourceBinding;
  readonly dataSource: unknown;
  readonly created: boolean;
}

interface SchemaPlan {
  readonly resource: ResolvedResource;
  readonly patch: Record<string, unknown>;
  readonly addedProperties: readonly string[];
  readonly schemaFingerprint: string;
}

interface ExpectedPage {
  readonly kind: TeamDirectoryProvisioningEntityReceipt['kind'];
  readonly resource: TeamDirectoryProvisioningResource;
  readonly identityFilter: unknown;
  readonly values: Readonly<Record<string, string | number | readonly string[]>>;
}

interface ProvisionState {
  mutationOccurred: boolean;
}

export interface TeamNotionPersistedResourceBinding {
  readonly operationId: string;
  readonly configurationRevision: number;
  readonly provider: 'notion';
  readonly parentId: string;
  readonly binding: TeamDirectoryProvisioningResourceBinding;
  readonly schemaContractVersion: typeof TEAM_NOTION_SCHEMA_CONTRACT_VERSION;
}

export interface TeamNotionDirectoryProvisionerDependencies {
  resolveCredential(credentialHandleId: string): Promise<string | undefined>;
  persistResourceBinding(binding: TeamNotionPersistedResourceBinding): Promise<void>;
  createClient?(apiKey: string): Client;
}

const RESOURCE_DEFINITIONS: readonly ResourceDefinition[] = [
  {
    resource: 'teams',
    title: 'Collab Teams',
    identityProperty: 'TeamId',
    properties: {
      Name: { type: 'title' },
      TeamId: { type: 'rich_text' },
      Short: { type: 'rich_text' },
      Accent: { type: 'rich_text' },
      Language: { type: 'rich_text' },
      Status: { type: 'select', options: ['active', 'archived'] },
    },
  },
  {
    resource: 'users',
    title: 'Collab Users',
    identityProperty: 'UserId',
    properties: {
      DisplayName: { type: 'title' },
      UserId: { type: 'rich_text' },
    },
  },
  {
    resource: 'memberships',
    title: 'Collab Memberships',
    identityProperty: 'UserId',
    properties: {
      UserId: { type: 'title' },
      TeamId: { type: 'rich_text' },
      User: { type: 'relation', relationResource: 'users' },
      Role: { type: 'select', options: ['owner', 'member', 'observer'] },
      Title: { type: 'rich_text' },
      EnrolledAt: { type: 'date' },
    },
  },
  {
    resource: 'projects',
    title: 'Collab Projects',
    identityProperty: 'ProjectId',
    properties: {
      Name: { type: 'title' },
      ProjectId: { type: 'rich_text' },
      TeamId: { type: 'rich_text' },
      Description: { type: 'rich_text' },
      Color: { type: 'rich_text' },
      Status: { type: 'select', options: ['active', 'archived'] },
      ActiveWorkAreaIds: { type: 'multi_select' },
    },
  },
  {
    resource: 'work-areas',
    title: 'Collab Work Areas',
    identityProperty: 'WorkAreaId',
    properties: {
      Label: { type: 'title' },
      WorkAreaId: { type: 'rich_text' },
      Description: { type: 'rich_text' },
      Color: { type: 'rich_text' },
      Order: { type: 'number' },
    },
  },
];

export class TeamNotionDirectoryProvisioner implements TeamDirectoryProvisioner {
  constructor(private readonly dependencies: TeamNotionDirectoryProvisionerDependencies) {}

  async provision(input: ProvisionTeamDirectoryInput): Promise<TeamDirectoryProvisioningOutcome> {
    if (input.provider !== 'notion') {
      return failure('inspect', 'internal', false, true, 'provider-result-mismatch');
    }

    let apiKey: string | undefined;
    try {
      apiKey = await this.dependencies.resolveCredential(input.credentialHandleId);
    } catch {
      return failure('inspect', 'unavailable', false, false, 'authentication-rejected');
    }
    if (!apiKey) {
      return failure('inspect', 'unavailable', false, false, 'authentication-rejected');
    }

    let notion: Client;
    try {
      notion =
        this.dependencies.createClient?.(apiKey) ??
        new Client({
          auth: apiKey,
          notionVersion: TEAM_NOTION_API_VERSION,
        });
    } catch {
      return failure('inspect', 'unavailable', true, false, 'provider-unavailable');
    }

    const state: ProvisionState = { mutationOccurred: false };
    try {
      const resources = await this.resolveResources(notion, input, state);
      const relationTargets = resourceCollectionIds(resources);
      const plans = resources.map(resource =>
        inspectSchema(resource, requiredOptions(input), relationTargets),
      );
      const receipts: TeamDirectoryProvisioningResourceReceipt[] = [];

      for (const plan of plans) {
        if (input.scope === 'directory' && Object.keys(plan.patch).length > 0) {
          throw new TeamNotionProvisioningError(
            'reconcile-schema',
            'invalid-schema',
            false,
            true,
            'property-type-mismatch',
          );
        }
        if (Object.keys(plan.patch).length > 0) {
          state.mutationOccurred = true;
          try {
            await notion.dataSources.update({
              data_source_id: plan.resource.binding.collectionId,
              properties: plan.patch as Parameters<
                typeof notion.dataSources.update
              >[0]['properties'],
            });
          } catch (error) {
            throw providerFailure(error, 'reconcile-schema', state.mutationOccurred);
          }
        }

        const verified = await retrieveDataSource(
          notion,
          plan.resource.binding.collectionId,
          'reconcile-schema',
          state,
        );
        const verifiedPlan = inspectSchema(
          { ...plan.resource, dataSource: verified },
          requiredOptions(input),
          relationTargets,
        );
        if (Object.keys(verifiedPlan.patch).length > 0) {
          throw new TeamNotionProvisioningError(
            'reconcile-schema',
            'invalid-schema',
            false,
            true,
            'property-type-mismatch',
          );
        }

        receipts.push({
          resource: plan.resource.definition.resource,
          outcome: plan.resource.created
            ? 'created'
            : Object.keys(plan.patch).length > 0
              ? 'patched'
              : 'matched',
          addedProperties: [...plan.addedProperties],
        });
      }

      const entityReceipts: TeamDirectoryProvisioningEntityReceipt[] = [];
      if (input.scope === 'directory') {
        for (const expected of expectedPages(input)) {
          entityReceipts.push(
            await reconcileExpectedPage(
              notion,
              resourceByKey(resources, expected.resource).binding.collectionId,
              expected,
              state,
            ),
          );
        }
      }

      const disposition = overallDisposition(receipts, entityReceipts);
      return {
        ok: true,
        provider: 'notion',
        evidence: {
          provider: 'notion',
          resourceRevision: fingerprint(
            'resource',
            resources.flatMap(resource => [
              resource.definition.resource,
              resource.binding.containerId,
              resource.binding.collectionId,
            ]),
          ),
          schemaRevision: fingerprint(
            'schema',
            plans.map(plan => plan.schemaFingerprint),
          ),
          projectionRevision: fingerprint('projection', [
            input.scope === 'storage'
              ? JSON.stringify({
                  scope: 'storage',
                  workAreaIds: [...input.project.activeWorkAreaIds].sort(),
                })
              : JSON.stringify(canonicalProjection(input)),
          ]),
          disposition,
          resources: receipts,
          entities: entityReceipts,
        },
        diagnostics: [],
      };
    } catch (error) {
      if (error instanceof TeamNotionProvisioningError) {
        const diagnostics = state.mutationOccurred
          ? uniqueDiagnostics([error.diagnostic, 'partial-provider-state'])
          : [error.diagnostic];
        return {
          ok: false,
          provider: 'notion',
          phase: error.phase,
          failureCode: error.failureCode,
          retryable: error.retryable,
          reconciliationRequired: error.reconciliationRequired || state.mutationOccurred,
          diagnostics,
        };
      }
      return failure(
        'inspect',
        state.mutationOccurred ? 'cleanup-required' : 'internal',
        false,
        state.mutationOccurred,
        state.mutationOccurred ? 'partial-provider-state' : 'internal-error',
      );
    }
  }

  private async resolveResources(
    notion: Client,
    input: ProvisionTeamDirectoryInput,
    state: ProvisionState,
  ): Promise<ResolvedResource[]> {
    const resolved: ResolvedResource[] = [];
    for (const definition of RESOURCE_DEFINITIONS) {
      const resource =
        input.selection.mode === 'use-existing'
          ? await resolveExistingResource(notion, input, definition, state)
          : await resolveOrCreateResource(notion, input, definition, state, resolved);

      try {
        await this.dependencies.persistResourceBinding({
          operationId: input.operationId,
          configurationRevision: input.configurationRevision,
          provider: 'notion',
          parentId: input.selection.parentId,
          binding: resource.binding,
          schemaContractVersion: TEAM_NOTION_SCHEMA_CONTRACT_VERSION,
        });
      } catch {
        throw new TeamNotionProvisioningError(
          'persist-binding',
          'cleanup-required',
          false,
          true,
          'partial-binding-persist',
        );
      }
      resolved.push(resource);
    }
    return resolved;
  }
}

async function resolveExistingResource(
  notion: Client,
  input: ProvisionTeamDirectoryInput,
  definition: ResourceDefinition,
  state: ProvisionState,
): Promise<ResolvedResource> {
  const binding = input.selection.bindings?.find(
    candidate => candidate.resource === definition.resource,
  );
  if (!binding) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'ambiguous-resource');
  }

  const database = await retrieveDatabase(notion, binding.containerId, 'inspect', state);
  if (
    titleOf(database) !== definition.title ||
    !sameNotionId(parentPageId(database) ?? '', input.selection.parentId)
  ) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'title-mismatch');
  }
  const children = dataSourceReferences(database);
  if (children.length !== 1 || !sameNotionId(children[0]!.id, binding.collectionId)) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'ambiguous-resource');
  }

  const dataSource = await retrieveDataSource(notion, binding.collectionId, 'inspect', state);
  if (
    titleOf(dataSource) !== definition.title ||
    !sameNotionId(parentDatabaseId(dataSource) ?? '', binding.containerId)
  ) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'title-mismatch');
  }

  return { definition, binding, dataSource, created: false };
}

async function resolveOrCreateResource(
  notion: Client,
  input: ProvisionTeamDirectoryInput,
  definition: ResourceDefinition,
  state: ProvisionState,
  resolved: readonly ResolvedResource[],
): Promise<ResolvedResource> {
  const databases = await enumerateParentDatabases(notion, input.selection.parentId, state);
  const marker = bindingMarker(input.operationId, definition.resource);
  const markerMatches = databases.filter(database => descriptionOf(database) === marker);
  if (markerMatches.length > 1) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'ambiguous-resource');
  }
  if (markerMatches.length === 0) {
    const sameTitle = databases.filter(database => titleOf(database) === definition.title);
    if (sameTitle.length > 0) {
      throw new TeamNotionProvisioningError(
        'inspect',
        'conflict',
        false,
        true,
        'unconfirmed-existing-resource',
      );
    }
    return createResource(notion, input, definition, marker, state, resolved);
  }

  const database = markerMatches[0]!;
  if (titleOf(database) !== definition.title) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'title-mismatch');
  }
  const children = dataSourceReferences(database);
  if (children.length !== 1) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'ambiguous-resource');
  }
  const dataSource = await retrieveDataSource(notion, children[0]!.id, 'inspect', state);
  if (
    titleOf(dataSource) !== definition.title ||
    !sameNotionId(parentDatabaseId(dataSource) ?? '', databaseId(database))
  ) {
    throw new TeamNotionProvisioningError('inspect', 'conflict', false, true, 'title-mismatch');
  }
  return {
    definition,
    binding: {
      resource: definition.resource,
      containerId: databaseId(database),
      collectionId: children[0]!.id,
    },
    dataSource,
    created: false,
  };
}

async function createResource(
  notion: Client,
  input: ProvisionTeamDirectoryInput,
  definition: ResourceDefinition,
  marker: string,
  state: ProvisionState,
  resolved: readonly ResolvedResource[],
): Promise<ResolvedResource> {
  let created: unknown;
  try {
    created = await notion.databases.create({
      parent: { type: 'page_id', page_id: input.selection.parentId },
      title: textRequest(definition.title),
      description: textRequest(marker),
      initial_data_source: {
        properties: createSchemaProperties(
          definition,
          requiredOptions(input),
          resourceCollectionIds(resolved),
        ) as NonNullable<
          Parameters<typeof notion.databases.create>[0]['initial_data_source']
        >['properties'],
      },
    });
    state.mutationOccurred = true;
  } catch {
    throw new TeamNotionProvisioningError(
      'inspect',
      'cleanup-required',
      false,
      true,
      'unknown-create-outcome',
    );
  }

  const children = dataSourceReferences(created);
  if (
    objectType(created) !== 'database' ||
    titleOf(created) !== definition.title ||
    !sameNotionId(parentPageId(created) ?? '', input.selection.parentId) ||
    descriptionOf(created) !== marker ||
    children.length !== 1
  ) {
    throw new TeamNotionProvisioningError(
      'inspect',
      'cleanup-required',
      false,
      true,
      'unknown-create-outcome',
    );
  }

  const dataSource = await retrieveDataSource(notion, children[0]!.id, 'inspect', state);
  if (
    titleOf(dataSource) !== definition.title ||
    !sameNotionId(parentDatabaseId(dataSource) ?? '', databaseId(created))
  ) {
    throw new TeamNotionProvisioningError(
      'inspect',
      'cleanup-required',
      false,
      true,
      'title-mismatch',
    );
  }
  return {
    definition,
    binding: {
      resource: definition.resource,
      containerId: databaseId(created),
      collectionId: children[0]!.id,
    },
    dataSource,
    created: true,
  };
}

async function enumerateParentDatabases(
  notion: Client,
  parentId: string,
  state: ProvisionState,
): Promise<unknown[]> {
  const databaseIds: string[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  try {
    do {
      const response = await notion.blocks.children.list({
        block_id: parentId,
        start_cursor: cursor,
        page_size: 100,
      });
      for (const block of response.results) {
        if (block.object === 'block' && (block as { type?: string }).type === 'child_database') {
          databaseIds.push(block.id);
        }
      }
      if (!response.has_more) break;
      const nextCursor = response.next_cursor ?? undefined;
      if (!nextCursor || seenCursors.has(nextCursor)) {
        throw new TeamNotionProvisioningError(
          'inspect',
          'conflict',
          false,
          true,
          'ambiguous-resource',
        );
      }
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    } while (cursor);
  } catch (error) {
    if (error instanceof TeamNotionProvisioningError) throw error;
    throw providerFailure(error, 'inspect', state.mutationOccurred, 'parent-not-accessible');
  }

  const databases: unknown[] = [];
  for (const id of databaseIds) {
    const database = await retrieveDatabase(notion, id, 'inspect', state);
    if (sameNotionId(parentPageId(database) ?? '', parentId)) databases.push(database);
  }
  return databases;
}

function inspectSchema(
  resource: ResolvedResource,
  options: Readonly<Record<TeamDirectoryProvisioningResource, readonly string[]>>,
  relationTargets: Readonly<Partial<Record<TeamDirectoryProvisioningResource, string>>>,
): SchemaPlan {
  const properties = dataSourceProperties(resource.dataSource);
  const titleProperties = Object.entries(properties).filter(
    ([, property]) => property.type === 'title',
  );
  const expectedTitle = Object.entries(resource.definition.properties).find(
    ([, definition]) => definition.type === 'title',
  )?.[0];
  if (!expectedTitle || titleProperties.length !== 1 || titleProperties[0]?.[0] !== expectedTitle) {
    throw new TeamNotionProvisioningError(
      'reconcile-schema',
      'invalid-schema',
      false,
      true,
      'title-property-conflict',
    );
  }

  const patch: Record<string, unknown> = {};
  const addedProperties: string[] = [];
  const canonicalProperties: unknown[] = [];

  for (const [name, definition] of Object.entries(resource.definition.properties)) {
    const current = properties[name];
    const required = propertyOptions(resource.definition.resource, definition, options);
    const relationTarget = definition.relationResource
      ? relationTargets[definition.relationResource]
      : undefined;
    if (definition.type === 'relation' && !relationTarget) {
      throw new TeamNotionProvisioningError(
        'reconcile-schema',
        'invalid-schema',
        false,
        true,
        'property-type-mismatch',
      );
    }
    if (!current) {
      if (definition.type === 'title') {
        throw new TeamNotionProvisioningError(
          'reconcile-schema',
          'invalid-schema',
          false,
          true,
          'title-property-conflict',
        );
      }
      patch[name] = propertyRequest(definition.type, required, relationTarget);
      addedProperties.push(name);
      canonicalProperties.push([
        name,
        definition.type,
        [...required].sort(),
        relationTarget ?? null,
      ]);
      continue;
    }
    if (current.type !== definition.type) {
      throw new TeamNotionProvisioningError(
        'reconcile-schema',
        'invalid-schema',
        false,
        true,
        'property-type-mismatch',
      );
    }

    const existingOptions = configuredOptions(current, definition.type);
    if (definition.type === 'relation' && !configuredRelationMatches(current, relationTarget!)) {
      throw new TeamNotionProvisioningError(
        'reconcile-schema',
        'invalid-schema',
        false,
        true,
        'property-type-mismatch',
      );
    }
    const mergedOptions = [...new Set([...existingOptions, ...required])].sort();
    if (
      (definition.type === 'select' || definition.type === 'multi_select') &&
      mergedOptions.length !== existingOptions.length
    ) {
      patch[name] = propertyRequest(definition.type, mergedOptions, relationTarget);
    }
    canonicalProperties.push([name, definition.type, mergedOptions, relationTarget ?? null]);
  }

  return {
    resource,
    patch,
    addedProperties,
    schemaFingerprint: fingerprint('resource-schema', [
      resource.definition.resource,
      JSON.stringify(canonicalProperties),
    ]),
  };
}

async function reconcileExpectedPage(
  notion: Client,
  dataSourceId: string,
  expected: ExpectedPage,
  state: ProvisionState,
): Promise<TeamDirectoryProvisioningEntityReceipt> {
  const pages = await queryExpectedPages(notion, dataSourceId, expected, state);
  if (pages.length > 1) {
    throw new TeamNotionProvisioningError(
      'upsert-directory',
      'conflict',
      false,
      true,
      'duplicate-stable-id',
    );
  }
  if (pages.length === 1) {
    if (!pageMatches(pages[0], expected.values)) {
      throw new TeamNotionProvisioningError(
        'upsert-directory',
        'conflict',
        false,
        true,
        'identity-conflict',
      );
    }
    return { kind: expected.kind, outcome: 'matched' };
  }

  try {
    await notion.pages.create({
      parent: { type: 'data_source_id', data_source_id: dataSourceId },
      properties: requestPageProperties(expected.values) as Parameters<
        typeof notion.pages.create
      >[0]['properties'],
    });
    state.mutationOccurred = true;
    const verified = await queryExpectedPages(notion, dataSourceId, expected, state);
    if (verified.length === 1 && pageMatches(verified[0], expected.values)) {
      return { kind: expected.kind, outcome: 'created' };
    }
    if (verified.length > 1) {
      throw new TeamNotionProvisioningError(
        'upsert-directory',
        'conflict',
        false,
        true,
        'duplicate-stable-id',
      );
    }
    if (verified.length === 1) {
      throw new TeamNotionProvisioningError(
        'upsert-directory',
        'conflict',
        false,
        true,
        'identity-conflict',
      );
    }
    throw new TeamNotionProvisioningError(
      'upsert-directory',
      'cleanup-required',
      false,
      true,
      'unknown-create-outcome',
    );
  } catch {
    const recovered = await queryExpectedPages(notion, dataSourceId, expected, state);
    if (recovered.length === 1 && pageMatches(recovered[0], expected.values)) {
      return { kind: expected.kind, outcome: 'reconciled' };
    }
    if (recovered.length > 1) {
      throw new TeamNotionProvisioningError(
        'upsert-directory',
        'conflict',
        false,
        true,
        'duplicate-stable-id',
      );
    }
    if (recovered.length === 1) {
      throw new TeamNotionProvisioningError(
        'upsert-directory',
        'conflict',
        false,
        true,
        'identity-conflict',
      );
    }
    throw new TeamNotionProvisioningError(
      'upsert-directory',
      'cleanup-required',
      false,
      true,
      'unknown-create-outcome',
    );
  }
}

async function queryExpectedPages(
  notion: Client,
  dataSourceId: string,
  expected: ExpectedPage,
  state: ProvisionState,
): Promise<unknown[]> {
  const pages: unknown[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  try {
    do {
      const response = await notion.dataSources.query({
        data_source_id: dataSourceId,
        filter: expected.identityFilter as Parameters<typeof notion.dataSources.query>[0]['filter'],
        start_cursor: cursor,
        page_size: 100,
      });
      pages.push(...response.results.filter(result => result.object === 'page'));
      if (!response.has_more) break;
      const nextCursor = response.next_cursor ?? undefined;
      if (!nextCursor || seenCursors.has(nextCursor)) {
        throw new TeamNotionProvisioningError(
          'upsert-directory',
          'conflict',
          false,
          true,
          'duplicate-stable-id',
        );
      }
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    } while (cursor);
  } catch (error) {
    if (error instanceof TeamNotionProvisioningError) throw error;
    throw providerFailure(error, 'upsert-directory', state.mutationOccurred);
  }
  return pages;
}

function expectedPages(input: ProvisionTeamDirectoryInput): ExpectedPage[] {
  return [
    {
      kind: 'team',
      resource: 'teams',
      identityFilter: richTextEquals('TeamId', input.team.teamId),
      values: {
        Name: input.team.name,
        TeamId: input.team.teamId,
        Short: input.team.handle,
        Accent: input.team.color ?? '',
        Language: input.team.language ?? '',
        Status: input.team.status,
      },
    },
    {
      kind: 'user',
      resource: 'users',
      identityFilter: richTextEquals('UserId', input.user.userId),
      values: {
        DisplayName: input.user.displayName,
        UserId: input.user.userId,
      },
    },
    {
      kind: 'membership',
      resource: 'memberships',
      identityFilter: {
        and: [
          richTextEquals('TeamId', input.membership.teamId),
          titleEquals('UserId', input.membership.userId),
        ],
      },
      values: {
        UserId: input.membership.userId,
        TeamId: input.membership.teamId,
        Role: input.membership.role,
      },
    },
    {
      kind: 'project',
      resource: 'projects',
      identityFilter: richTextEquals('ProjectId', input.project.projectId),
      values: {
        Name: input.project.name,
        ProjectId: input.project.projectId,
        TeamId: input.project.teamId,
        Description: input.project.description ?? '',
        Color: input.project.color ?? '',
        Status: input.project.status,
        ActiveWorkAreaIds: [...input.project.activeWorkAreaIds].sort(),
      },
    },
    ...input.workAreas.map(
      (workArea): ExpectedPage => ({
        kind: 'work-area',
        resource: 'work-areas',
        identityFilter: richTextEquals('WorkAreaId', workArea.workAreaId),
        values: {
          Label: workArea.label,
          WorkAreaId: workArea.workAreaId,
          Description: workArea.description ?? '',
          Color: workArea.color ?? '',
          Order: workArea.order ?? 0,
        },
      }),
    ),
  ];
}

function pageMatches(
  page: unknown,
  expectedValues: Readonly<Record<string, string | number | readonly string[]>>,
): boolean {
  const properties = (
    page as {
      properties?: Record<string, unknown>;
    }
  ).properties;
  if (!properties) return false;
  return Object.entries(expectedValues).every(([name, expected]) => {
    const actual = pagePropertyValue(properties[name]);
    return Array.isArray(expected)
      ? Array.isArray(actual) &&
          JSON.stringify([...actual].sort()) === JSON.stringify([...expected].sort())
      : actual === expected;
  });
}

function pagePropertyValue(value: unknown): string | number | string[] {
  const property = value as {
    type?: string;
    title?: Array<{ plain_text?: string }>;
    rich_text?: Array<{ plain_text?: string }>;
    select?: { name?: string } | null;
    multi_select?: Array<{ name?: string }>;
    number?: number | null;
  };
  if (property.type === 'title' || property.title) {
    return (property.title ?? []).map(item => item.plain_text ?? '').join('');
  }
  if (property.type === 'rich_text' || property.rich_text) {
    return (property.rich_text ?? []).map(item => item.plain_text ?? '').join('');
  }
  if (property.type === 'select' || property.select) {
    return property.select?.name ?? '';
  }
  if (property.type === 'multi_select' || property.multi_select) {
    return (property.multi_select ?? []).map(item => item.name ?? '').filter(Boolean);
  }
  return typeof property.number === 'number' ? property.number : 0;
}

function requestPageProperties(
  values: Readonly<Record<string, string | number | readonly string[]>>,
): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      properties[name] = {
        multi_select: value.map(option => ({ name: option })),
      };
    } else if (typeof value === 'number') {
      properties[name] = { number: value };
    } else if (name === 'Name' || name === 'DisplayName' || name === 'UserId' || name === 'Label') {
      properties[name] = { title: textRequest(value as string) };
    } else if (name === 'Status' || name === 'Role') {
      properties[name] = { select: { name: value } };
    } else {
      properties[name] = { rich_text: textRequest(value as string) };
    }
  }
  return properties;
}

function canonicalProjection(input: ProvisionTeamDirectoryInput): unknown {
  return {
    user: input.user,
    team: input.team,
    membership: {
      teamId: input.membership.teamId,
      userId: input.membership.userId,
      role: input.membership.role,
    },
    project: {
      ...input.project,
      activeWorkAreaIds: [...input.project.activeWorkAreaIds].sort(),
    },
    workAreas: [...input.workAreas].sort((left, right) =>
      left.workAreaId.localeCompare(right.workAreaId),
    ),
  };
}

function requiredOptions(
  input: ProvisionTeamDirectoryInput,
): Readonly<Record<TeamDirectoryProvisioningResource, readonly string[]>> {
  return {
    teams: [],
    users: [],
    memberships: [],
    projects: [...input.project.activeWorkAreaIds],
    'work-areas': [],
  };
}

function propertyOptions(
  resource: TeamDirectoryProvisioningResource,
  definition: PropertyDefinition,
  required: Readonly<Record<TeamDirectoryProvisioningResource, readonly string[]>>,
): readonly string[] {
  return [
    ...(definition.options ?? []),
    ...(definition.type === 'multi_select' ? required[resource] : []),
  ];
}

function createSchemaProperties(
  definition: ResourceDefinition,
  options: Readonly<Record<TeamDirectoryProvisioningResource, readonly string[]>>,
  relationTargets: Readonly<Partial<Record<TeamDirectoryProvisioningResource, string>>>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(definition.properties).map(([name, property]) => [
      name,
      propertyRequest(
        property.type,
        propertyOptions(definition.resource, property, options),
        property.relationResource ? relationTargets[property.relationResource] : undefined,
      ),
    ]),
  );
}

function propertyRequest(
  type: NotionPropertyType,
  options: readonly string[],
  relationTarget?: string,
): unknown {
  if (type === 'select' || type === 'multi_select') {
    return {
      [type]: {
        options: [...new Set(options)].sort().map(name => ({ name })),
      },
    };
  }
  if (type === 'relation') {
    if (!relationTarget) {
      throw new TeamNotionProvisioningError(
        'reconcile-schema',
        'invalid-schema',
        false,
        true,
        'property-type-mismatch',
      );
    }
    return {
      relation: {
        data_source_id: relationTarget,
        type: 'single_property',
        single_property: {},
      },
    };
  }
  return { [type]: {} };
}

function configuredOptions(
  property: { type?: string; [key: string]: unknown },
  type: NotionPropertyType,
): string[] {
  if (type !== 'select' && type !== 'multi_select') return [];
  const config = property[type] as { options?: Array<{ name?: string }> } | undefined;
  return (config?.options ?? [])
    .map(option => option.name ?? '')
    .filter(Boolean)
    .sort();
}

function configuredRelationMatches(
  property: { type?: string; [key: string]: unknown },
  expectedDataSourceId: string,
): boolean {
  const relation = property.relation as
    | {
        data_source_id?: string;
        type?: string;
        single_property?: unknown;
      }
    | undefined;
  return (
    typeof relation?.data_source_id === 'string' &&
    sameNotionId(relation.data_source_id, expectedDataSourceId) &&
    relation.type === 'single_property' &&
    relation.single_property !== undefined
  );
}

function resourceCollectionIds(
  resources: readonly ResolvedResource[],
): Readonly<Partial<Record<TeamDirectoryProvisioningResource, string>>> {
  return Object.fromEntries(
    resources.map(resource => [resource.definition.resource, resource.binding.collectionId]),
  );
}

function dataSourceProperties(
  dataSource: unknown,
): Record<string, { type?: string; [key: string]: unknown }> {
  const properties = (
    dataSource as {
      properties?: Record<string, { type?: string; [key: string]: unknown }>;
    }
  ).properties;
  if (!properties) {
    throw new TeamNotionProvisioningError(
      'reconcile-schema',
      'invalid-schema',
      false,
      true,
      'property-type-mismatch',
    );
  }
  return properties;
}

async function retrieveDatabase(
  notion: Client,
  id: string,
  phase: TeamDirectoryProvisioningPhase,
  state: ProvisionState,
): Promise<unknown> {
  try {
    const database = await notion.databases.retrieve({ database_id: id });
    if (database.object !== 'database' || !('data_sources' in database)) {
      throw new TeamNotionProvisioningError(phase, 'conflict', false, true, 'ambiguous-resource');
    }
    return database;
  } catch (error) {
    if (error instanceof TeamNotionProvisioningError) throw error;
    throw providerFailure(error, phase, state.mutationOccurred);
  }
}

async function retrieveDataSource(
  notion: Client,
  id: string,
  phase: TeamDirectoryProvisioningPhase,
  state: ProvisionState,
): Promise<unknown> {
  try {
    const dataSource = await notion.dataSources.retrieve({
      data_source_id: id,
    });
    if (dataSource.object !== 'data_source' || !('title' in dataSource)) {
      throw new TeamNotionProvisioningError(phase, 'conflict', false, true, 'ambiguous-resource');
    }
    return dataSource;
  } catch (error) {
    if (error instanceof TeamNotionProvisioningError) throw error;
    throw providerFailure(error, phase, state.mutationOccurred);
  }
}

function providerFailure(
  error: unknown,
  phase: TeamDirectoryProvisioningPhase,
  mutationOccurred: boolean,
  notFoundDiagnostic: TeamDirectoryProvisioningDiagnosticCode = 'resource-not-accessible',
): TeamNotionProvisioningError {
  const code = (error as { code?: string }).code;
  if (code === 'unauthorized') {
    return new TeamNotionProvisioningError(
      phase,
      'unavailable',
      false,
      false,
      'authentication-rejected',
    );
  }
  if (code === 'object_not_found') {
    return new TeamNotionProvisioningError(phase, 'unavailable', true, false, notFoundDiagnostic);
  }
  if (code === 'rate_limited') {
    return new TeamNotionProvisioningError(
      phase,
      'unavailable',
      true,
      mutationOccurred,
      'rate-limited',
    );
  }
  if (code === 'restricted_resource') {
    return new TeamNotionProvisioningError(
      phase,
      'read-only',
      false,
      mutationOccurred,
      'write-capability-missing',
    );
  }
  return new TeamNotionProvisioningError(
    phase,
    mutationOccurred ? 'cleanup-required' : 'unavailable',
    !mutationOccurred,
    mutationOccurred,
    mutationOccurred ? 'partial-provider-state' : 'provider-unavailable',
  );
}

class TeamNotionProvisioningError extends Error {
  constructor(
    readonly phase: TeamDirectoryProvisioningPhase,
    readonly failureCode: TeamDirectoryProvisioningFailureCode,
    readonly retryable: boolean,
    readonly reconciliationRequired: boolean,
    readonly diagnostic: TeamDirectoryProvisioningDiagnosticCode,
  ) {
    super(diagnostic);
  }
}

function failure(
  phase: TeamDirectoryProvisioningPhase,
  failureCode: TeamDirectoryProvisioningFailureCode,
  retryable: boolean,
  reconciliationRequired: boolean,
  diagnostic: TeamDirectoryProvisioningDiagnosticCode,
): TeamDirectoryProvisioningOutcome {
  return {
    ok: false,
    provider: 'notion',
    phase,
    failureCode,
    retryable,
    reconciliationRequired,
    diagnostics: [diagnostic],
  };
}

function resourceByKey(
  resources: readonly ResolvedResource[],
  resource: TeamDirectoryProvisioningResource,
): ResolvedResource {
  const found = resources.find(candidate => candidate.definition.resource === resource);
  if (!found) {
    throw new TeamNotionProvisioningError('inspect', 'internal', false, true, 'internal-error');
  }
  return found;
}

function overallDisposition(
  resources: readonly TeamDirectoryProvisioningResourceReceipt[],
  entities: readonly TeamDirectoryProvisioningEntityReceipt[],
): 'matched' | 'created' | 'reconciled' {
  if (
    resources.some(resource => resource.outcome === 'created') ||
    entities.some(entity => entity.outcome === 'created')
  ) {
    return 'created';
  }
  if (
    resources.some(resource => resource.outcome === 'patched') ||
    entities.some(entity => entity.outcome === 'reconciled')
  ) {
    return 'reconciled';
  }
  return 'matched';
}

function uniqueDiagnostics(
  diagnostics: readonly TeamDirectoryProvisioningDiagnosticCode[],
): TeamDirectoryProvisioningDiagnosticCode[] {
  return [...new Set(diagnostics)];
}

function richTextEquals(property: string, equals: string): unknown {
  return { property, rich_text: { equals } };
}

function titleEquals(property: string, equals: string): unknown {
  return { property, title: { equals } };
}

function bindingMarker(operationId: string, resource: TeamDirectoryProvisioningResource): string {
  return `collab:team-directory:v1:${operationId}:${resource}`;
}

function fingerprint(kind: string, values: readonly string[]): string {
  const digest = createHash('sha256')
    .update(JSON.stringify([kind, ...values]))
    .digest('base64url');
  return `team-notion-${kind}-v1-${digest}`;
}

function textRequest(value: string): Array<{
  type: 'text';
  text: { content: string };
}> {
  return value ? [{ type: 'text', text: { content: value } }] : [];
}

function objectType(resource: unknown): string | undefined {
  return (resource as { object?: string }).object;
}

function databaseId(database: unknown): string {
  return (database as { id: string }).id;
}

function titleOf(resource: unknown): string {
  return ((resource as { title?: Array<{ plain_text?: string }> }).title ?? [])
    .map(item => item.plain_text ?? '')
    .join('');
}

function descriptionOf(resource: unknown): string {
  return ((resource as { description?: Array<{ plain_text?: string }> }).description ?? [])
    .map(item => item.plain_text ?? '')
    .join('');
}

function parentPageId(resource: unknown): string | undefined {
  const parent = (
    resource as {
      parent?: { type?: string; page_id?: string };
    }
  ).parent;
  return parent?.type === 'page_id' ? parent.page_id : undefined;
}

function parentDatabaseId(resource: unknown): string | undefined {
  const parent = (
    resource as {
      parent?: { type?: string; database_id?: string };
    }
  ).parent;
  return parent?.type === 'database_id' ? parent.database_id : undefined;
}

function dataSourceReferences(database: unknown): Array<{ id: string; name: string }> {
  return (
    (
      database as {
        data_sources?: Array<{ id: string; name: string }>;
      }
    ).data_sources ?? []
  );
}

function sameNotionId(left: string, right: string): boolean {
  return left.replaceAll('-', '').toLowerCase() === right.replaceAll('-', '').toLowerCase();
}
