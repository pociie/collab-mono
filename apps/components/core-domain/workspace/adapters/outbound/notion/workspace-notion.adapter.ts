import { Client } from '@notionhq/client';
import { parse, stringify } from 'yaml';
import type { ColabDoc } from '../storage/collab-doc.js';
import {
  projectWorkspaceDocs,
  type WorkspaceStoreSnapshot,
} from '../storage/workspace-projection.js';

const NOTION_API_VERSION = '2025-09-03';
const WORKSPACE_DATABASE_TITLE = 'Collab Documents';

// ── Notion property helpers ───────────────────────────────────────────────────

type DocumentBlock = NonNullable<ColabDoc['blocks']>[number];

interface NotionRichText {
  plain_text: string;
}

interface NotionBlockShape {
  id: string;
  type: string;
  [key: string]: unknown;
}

interface NotionPageProperties {
  [key: string]: {
    type?: string;
    select?: { name: string } | null;
    multi_select?: { name: string }[];
    rich_text?: NotionRichText[];
    title?: NotionRichText[];
    checkbox?: boolean;
    date?: { start: string } | null;
    files?: { name: string; type: string; external?: { url: string }; file?: { url: string } }[];
  };
}

interface NotionDataSourceShape {
  object: 'data_source';
  id: string;
  title?: NotionRichText[];
  parent?: {
    type: string;
    database_id?: string;
  };
  properties?: Record<
    string,
    {
      type: string;
      select?: { options: { name: string }[] };
    }
  >;
}

interface NotionDatabaseShape {
  object: 'database';
  id: string;
  title?: NotionRichText[];
  parent?: {
    type: string;
    page_id?: string;
  };
  data_sources?: { id: string; name: string }[];
}

function titleOf(resource: unknown): string {
  const title = (resource as { title?: NotionRichText[] }).title ?? [];
  return title.map(item => item.plain_text).join('');
}

function richText(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const v = value as { rich_text?: NotionRichText[] };
  return v.rich_text?.map(t => t.plain_text).join('') ?? '';
}

function selectName(props: NotionPageProperties, key: string): string {
  return props[key]?.select?.name ?? '';
}

function toDocumentBlock(block: NotionBlockShape): DocumentBlock | undefined {
  const value = block[block.type];
  const text = richText(value);

  switch (block.type) {
    case 'heading_1':
      return text ? { id: block.id, type: 'h1', text } : undefined;
    case 'heading_2':
    case 'heading_3':
      return text ? { id: block.id, type: 'h2', text } : undefined;
    case 'paragraph':
      return text ? { id: block.id, type: 'paragraph', text } : undefined;
    case 'bulleted_list_item':
    case 'numbered_list_item':
      return text ? { id: block.id, type: 'bullet', text } : undefined;
    case 'quote':
      return text ? { id: block.id, type: 'callout', text, icon: '❝' } : undefined;
    case 'callout': {
      if (!text) return undefined;
      const callout = value as { icon?: { type?: string; emoji?: string } };
      return {
        id: block.id,
        type: 'callout',
        text,
        icon: callout.icon?.type === 'emoji' ? callout.icon.emoji : '✦',
        tone: 'primary',
      };
    }
    case 'to_do': {
      if (!text) return undefined;
      const todo = value as { checked?: boolean };
      return { id: block.id, type: 'todo', text, checked: Boolean(todo.checked) };
    }
    case 'code': {
      const code = value as { language?: string };
      if (!text || code.language === 'yaml' || code.language === 'yml') return undefined;
      return { id: block.id, type: 'code', text };
    }
    default:
      return undefined;
  }
}

// ── Notion DB schema ──────────────────────────────────────────────────────────

export interface NotionSchemaMismatch {
  property: string;
  expected: string;
  actual: string;
}

export interface NotionSchemaCheck {
  workAreaOptions: string[];
  missingPropertyNames: string[];
  typeMismatches: NotionSchemaMismatch[];
}

const REQUIRED_PROPERTIES = [
  'Name',
  'Status',
  'DueDate',
  'DocId',
  'TeamId',
  'manifest',
  'ProjectId',
  'WorkAreaId',
];

// Expected Notion property types for schema reconciliation.
const EXPECTED_PROPERTY_TYPES: Record<string, string> = {
  Name: 'title',
  DocId: 'rich_text',
  Status: 'select',
  DueDate: 'date',
  TeamId: 'rich_text',
  manifest: 'files',
  ProjectId: 'rich_text',
  WorkAreaId: 'select',
};

// Property definitions used for DB creation and schema patching.
const DB_PROPERTY_DEFINITIONS: Record<string, unknown> = {
  Name: { title: {} },
  DocId: { rich_text: {} },
  Status: { select: { options: [{ name: 'Draft' }, { name: 'Active' }, { name: 'Archived' }] } },
  DueDate: { date: {} },
  TeamId: { rich_text: {} },
  manifest: { files: {} },
  ProjectId: { rich_text: {} },
  WorkAreaId: { select: { options: [] } },
};

function computeTypeMismatches(props: Record<string, { type: string }>): NotionSchemaMismatch[] {
  const mismatches: NotionSchemaMismatch[] = [];
  for (const [name, expected] of Object.entries(EXPECTED_PROPERTY_TYPES)) {
    const actual = props[name]?.type;
    if (actual && actual !== expected) {
      mismatches.push({ property: name, expected, actual });
    }
  }
  return mismatches;
}

// ── Sidecar sync scope ────────────────────────────────────────────────────────

export type SidecarWriteScope = 'full' | 'missions-only' | 'doc-only';

export interface SidecarSyncContext {
  scope: SidecarWriteScope;
  triggeredBy: 'manual-sync' | 'mission-extract' | 'settings-save';
}

// ── Page content extraction ───────────────────────────────────────────────────

// Extracts visible document blocks from a Notion page.
// Sidecar metadata is sourced exclusively from the manifest file property —
// YAML code blocks in the page body are treated as regular (excluded) content.
async function extractPageBlocks(notion: Client, pageId: string): Promise<DocumentBlock[]> {
  try {
    const blocks: DocumentBlock[] = [];
    let cursor: string | undefined;

    do {
      const resp = await notion.blocks.children.list({
        block_id: pageId,
        page_size: 100,
        start_cursor: cursor,
      });

      for (const block of resp.results) {
        if (block.object !== 'block') continue;
        const b = block as unknown as NotionBlockShape;
        const db = toDocumentBlock(b);
        if (db) blocks.push(db);
      }

      cursor = resp.has_more ? (resp.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return blocks;
  } catch {
    return [];
  }
}

// ── Adapter ───────────────────────────────────────────────────────────────────

export interface FindOrCreateResult {
  id: string;
  databaseId: string;
  dataSourceId: string;
  isNew: boolean;
}

export type WorkspaceNotionAdapterFailureCode =
  | 'resource-not-found'
  | 'resource-conflict'
  | 'schema-invalid'
  | 'provider-unavailable';

export class WorkspaceNotionAdapterError extends Error {
  constructor(readonly code: WorkspaceNotionAdapterFailureCode) {
    super(code);
    this.name = 'WorkspaceNotionAdapterError';
  }
}

export interface CreateWorkspaceNotionDocumentInput {
  teamId: string;
  projectId: string;
  workAreaId: string;
  title: string;
  dueDate: string;
  docId?: string;
}

export class WorkspaceNotionAdapter {
  private readonly notion: Client;
  private readonly configuredResourceId: string;
  private databaseId = '';
  private dataSourceId = '';
  private readonly defaultTeamId: string;

  constructor(apiKey: string, configuredResourceId: string, defaultTeamId = '', notion?: Client) {
    this.notion = notion ?? new Client({ auth: apiKey, notionVersion: NOTION_API_VERSION });
    this.configuredResourceId = configuredResourceId;
    this.defaultTeamId = defaultTeamId;
  }

  async loadSnapshot(options?: {
    syncMissingManifests?: boolean;
  }): Promise<WorkspaceStoreSnapshot> {
    return projectWorkspaceDocs(
      await this.fetchDocs(options?.syncMissingManifests ?? true),
      'notion',
    );
  }

  /**
   * Resolves a configured database or data-source ID. Creation is allowed only
   * when the configured ID is an explicitly selected page parent. Database
   * containers with zero or multiple data sources are conflicts: this adapter
   * never picks an arbitrary child or page.
   */
  async findOrCreateDatabase(): Promise<FindOrCreateResult> {
    if (this.databaseId && this.dataSourceId) {
      return this.binding(false);
    }

    let explicitParentPageId: string | undefined;
    if (this.configuredResourceId) {
      const configuredDataSource = await this.tryRetrieveDataSource(this.configuredResourceId);
      if (configuredDataSource) {
        this.bindDataSource(configuredDataSource);
        return this.binding(false);
      }

      const configuredDatabase = await this.tryRetrieveDatabase(this.configuredResourceId);
      if (configuredDatabase) {
        this.bindDatabase(configuredDatabase);
        return this.binding(false);
      }
      explicitParentPageId = await this.tryRetrievePageId(this.configuredResourceId);
      if (!explicitParentPageId) {
        throw new WorkspaceNotionAdapterError('resource-not-found');
      }
    }

    const exactMatches = await this.searchDataSourcesByExactTitle(WORKSPACE_DATABASE_TITLE);
    const scopedMatches = explicitParentPageId
      ? await this.matchesUnderParent(exactMatches, explicitParentPageId)
      : exactMatches;
    if (scopedMatches.length > 1) {
      throw new WorkspaceNotionAdapterError('resource-conflict');
    }
    if (scopedMatches.length === 1) {
      const match = scopedMatches[0] as unknown as NotionDataSourceShape;
      const dataSource =
        match.parent?.type === 'database_id' && match.parent.database_id
          ? match
          : await this.retrieveDataSource(match.id);
      this.bindDataSource(dataSource);
      return this.binding(false);
    }

    if (!explicitParentPageId) {
      throw new WorkspaceNotionAdapterError('resource-not-found');
    }

    const db = await this.notion.databases.create({
      parent: { type: 'page_id', page_id: explicitParentPageId },
      title: [{ type: 'text', text: { content: WORKSPACE_DATABASE_TITLE } }],
      initial_data_source: {
        properties: DB_PROPERTY_DEFINITIONS as NonNullable<
          Parameters<typeof this.notion.databases.create>[0]['initial_data_source']
        >['properties'],
      },
    });

    const createdDatabase =
      db.object === 'database' && 'data_sources' in db
        ? (db as unknown as NotionDatabaseShape)
        : await this.retrieveDatabase(db.id);
    this.bindDatabase(createdDatabase);
    return this.binding(true);
  }

  /**
   * Checks which REQUIRED_PROPERTIES are missing and creates them.
   * Also updates WorkAreaId select options to match the provided work area IDs.
   */
  async ensureSchema(workAreaOptions: string[] = []): Promise<NotionSchemaCheck> {
    if (!this.dataSourceId) {
      return { workAreaOptions: [], missingPropertyNames: REQUIRED_PROPERTIES, typeMismatches: [] };
    }

    const dataSource = await this.retrieveDataSource(this.dataSourceId);
    const props = this.propertiesOf(dataSource);

    const existing = Object.keys(props);
    const missingNames = REQUIRED_PROPERTIES.filter(p => !existing.includes(p));
    const typeMismatches = computeTypeMismatches(props);
    if (typeMismatches.length > 0) {
      return {
        workAreaOptions: props['WorkAreaId']?.select?.options.map(option => option.name) ?? [],
        missingPropertyNames: missingNames,
        typeMismatches,
      };
    }

    const patch: Record<string, unknown> = {};

    for (const name of missingNames) {
      if (DB_PROPERTY_DEFINITIONS[name]) {
        patch[name] =
          name === 'WorkAreaId' && workAreaOptions.length > 0
            ? { select: { options: workAreaOptions.map(option => ({ name: option })) } }
            : DB_PROPERTY_DEFINITIONS[name];
      }
    }

    const existingWorkAreaOptions =
      props['WorkAreaId']?.select?.options.map(option => option.name) ?? [];
    const reconciledWorkAreaOptions = [
      ...existingWorkAreaOptions,
      ...workAreaOptions.filter(option => !existingWorkAreaOptions.includes(option)),
    ];
    if (
      reconciledWorkAreaOptions.length !== existingWorkAreaOptions.length &&
      !missingNames.includes('WorkAreaId')
    ) {
      patch['WorkAreaId'] = {
        select: { options: reconciledWorkAreaOptions.map(name => ({ name })) },
      };
    }

    if (Object.keys(patch).length > 0) {
      await this.notion.dataSources.update({
        data_source_id: this.dataSourceId,
        properties: patch as Parameters<typeof this.notion.dataSources.update>[0]['properties'],
      });
    }

    return {
      workAreaOptions: reconciledWorkAreaOptions,
      missingPropertyNames: missingNames,
      typeMismatches,
    };
  }

  /**
   * Read-only schema check — does not modify the DB.
   */
  async checkSchema(): Promise<NotionSchemaCheck> {
    if (!this.dataSourceId) {
      return { workAreaOptions: [], missingPropertyNames: REQUIRED_PROPERTIES, typeMismatches: [] };
    }

    const dataSource = await this.retrieveDataSource(this.dataSourceId);
    const props = this.propertiesOf(dataSource);

    const workAreaOptions = props['WorkAreaId']?.select?.options.map(o => o.name) ?? [];
    const missingPropertyNames = REQUIRED_PROPERTIES.filter(p => !props[p]);
    const typeMismatches = computeTypeMismatches(props);

    return { workAreaOptions, missingPropertyNames, typeMismatches };
  }

  getDatabaseId(): string {
    return this.databaseId;
  }

  getDataSourceId(): string {
    return this.dataSourceId;
  }

  async createDocument(input: CreateWorkspaceNotionDocumentInput): Promise<{ id: string }> {
    if (!this.dataSourceId) {
      throw new WorkspaceNotionAdapterError('resource-not-found');
    }

    const page = await this.notion.pages.create({
      parent: { type: 'data_source_id', data_source_id: this.dataSourceId },
      properties: {
        Name: { title: [{ type: 'text', text: { content: input.title } }] },
        DocId: {
          rich_text: [
            {
              type: 'text',
              text: { content: input.docId ?? `${input.workAreaId}/${input.title}` },
            },
          ],
        },
        Status: { select: { name: 'Draft' } },
        DueDate: { date: { start: input.dueDate } },
        TeamId: { rich_text: [{ type: 'text', text: { content: input.teamId } }] },
        ProjectId: { rich_text: [{ type: 'text', text: { content: input.projectId } }] },
        WorkAreaId: { select: { name: input.workAreaId } },
      },
    });

    return { id: page.id };
  }

  private binding(isNew: boolean): FindOrCreateResult {
    return {
      id: this.databaseId,
      databaseId: this.databaseId,
      dataSourceId: this.dataSourceId,
      isNew,
    };
  }

  private bindDatabase(database: NotionDatabaseShape): void {
    const dataSources = database.data_sources ?? [];
    if (
      titleOf(database) !== WORKSPACE_DATABASE_TITLE ||
      dataSources.length !== 1 ||
      dataSources[0]?.name !== WORKSPACE_DATABASE_TITLE
    ) {
      throw new WorkspaceNotionAdapterError('resource-conflict');
    }
    this.databaseId = database.id;
    this.dataSourceId = dataSources[0].id;
  }

  private bindDataSource(dataSource: NotionDataSourceShape): void {
    if (
      titleOf(dataSource) !== WORKSPACE_DATABASE_TITLE ||
      dataSource.parent?.type !== 'database_id' ||
      !dataSource.parent.database_id
    ) {
      throw new WorkspaceNotionAdapterError('resource-conflict');
    }
    this.databaseId = dataSource.parent.database_id;
    this.dataSourceId = dataSource.id;
  }

  private async tryRetrieveDatabase(id: string): Promise<NotionDatabaseShape | undefined> {
    try {
      return await this.retrieveDatabase(id);
    } catch {
      return undefined;
    }
  }

  private async retrieveDatabase(id: string): Promise<NotionDatabaseShape> {
    const database = await this.notion.databases.retrieve({ database_id: id });
    if (database.object !== 'database' || !('data_sources' in database)) {
      throw new WorkspaceNotionAdapterError('provider-unavailable');
    }
    return database as unknown as NotionDatabaseShape;
  }

  private async tryRetrieveDataSource(id: string): Promise<NotionDataSourceShape | undefined> {
    try {
      return await this.retrieveDataSource(id);
    } catch {
      return undefined;
    }
  }

  private async retrieveDataSource(id: string): Promise<NotionDataSourceShape> {
    const dataSource = await this.notion.dataSources.retrieve({ data_source_id: id });
    if (dataSource.object !== 'data_source') {
      throw new WorkspaceNotionAdapterError('provider-unavailable');
    }
    return dataSource as unknown as NotionDataSourceShape;
  }

  private async tryRetrievePageId(id: string): Promise<string | undefined> {
    try {
      const page = await this.notion.pages.retrieve({ page_id: id });
      return page.object === 'page' && sameNotionId(page.id, id) ? page.id : undefined;
    } catch {
      return undefined;
    }
  }

  private async matchesUnderParent(
    matches: readonly NotionDataSourceShape[],
    parentPageId: string,
  ): Promise<NotionDataSourceShape[]> {
    const scoped: NotionDataSourceShape[] = [];
    for (const match of matches) {
      if (match.parent?.type !== 'database_id' || !match.parent.database_id) continue;
      let database: NotionDatabaseShape;
      try {
        database = await this.retrieveDatabase(match.parent.database_id);
      } catch {
        continue;
      }
      if (
        database.parent?.type === 'page_id' &&
        database.parent.page_id &&
        sameNotionId(database.parent.page_id, parentPageId)
      ) {
        scoped.push(match);
      }
    }
    return scoped;
  }

  private propertiesOf(
    dataSource: NotionDataSourceShape,
  ): Record<string, { type: string; select?: { options: { name: string }[] } }> {
    if (!dataSource.properties) {
      throw new WorkspaceNotionAdapterError('schema-invalid');
    }
    return dataSource.properties;
  }

  private async searchDataSourcesByExactTitle(title: string): Promise<NotionDataSourceShape[]> {
    const exactMatches: NotionDataSourceShape[] = [];
    let cursor: string | undefined;

    do {
      const response = await this.notion.search({
        filter: { value: 'data_source', property: 'object' },
        query: title,
        page_size: 100,
        start_cursor: cursor,
      });
      exactMatches.push(
        ...response.results
          .filter(result => result.object === 'data_source' && titleOf(result) === title)
          .map(result => result as unknown as NotionDataSourceShape),
      );
      if (exactMatches.length > 1) {
        throw new WorkspaceNotionAdapterError('resource-conflict');
      }
      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return exactMatches;
  }

  private async fetchDocs(syncMissingManifests: boolean): Promise<ColabDoc[]> {
    if (!this.dataSourceId) return [];

    const docs: ColabDoc[] = [];
    let cursor: string | undefined;

    do {
      const response = await this.notion.dataSources.query({
        data_source_id: this.dataSourceId,
        start_cursor: cursor,
        page_size: 100,
      });

      for (const page of response.results) {
        if (page.object !== 'page') continue;

        const props = (page as { properties: NotionPageProperties }).properties;

        // ── Page properties (canonical source of truth) ──────────────────────
        const workAreaId = selectName(props, 'WorkAreaId');
        const projectId = richText(props['ProjectId']);
        const dueDate = props['DueDate']?.date?.start ?? '';
        const resolvedDueDate = dueDate.slice(0, 10);
        const titleText = props['Name']?.title?.[0]?.plain_text ?? '';

        if (!workAreaId) continue;

        const docId =
          richText(props['DocId']) ||
          `${workAreaId}/${(page as { id: string }).id.replace(/-/g, '').slice(0, 8)}`;
        const teamId =
          richText(props['TeamId']) || selectName(props, 'TeamId') || this.defaultTeamId;

        // ── Manifest sidecar (missions) ──────────────────────────────────────
        const manifestFiles = props['manifest']?.files ?? [];
        let sidecarMissions: ColabDoc['missions'] = [];

        if (manifestFiles.length > 0) {
          const fileEntry = manifestFiles[0];
          const url = fileEntry.type === 'file' ? fileEntry.file?.url : fileEntry.external?.url;
          if (url) {
            const yaml = await this.fetchManifestWithRetry(page.id, url);
            if (yaml) {
              try {
                const parsed = parse(yaml) as ColabDoc;
                if (parsed.version === 1 && Array.isArray(parsed.missions)) {
                  sidecarMissions = parsed.missions;
                }
              } catch {
                /* malformed YAML — use empty missions */
              }
            }
          }
        }

        // ── Page blocks (display content) ────────────────────────────────────
        const blocks = await extractPageBlocks(this.notion, page.id);

        const doc: ColabDoc = {
          version: 1,
          doc: {
            id: docId,
            projectId,
            teamId,
            title: titleText || docId,
            workAreaId,
            dueDate: resolvedDueDate,
            source: `notion:${workAreaId}`,
            syncedAt: new Date().toISOString(),
          },
          missions: sidecarMissions,
          blocks,
        };

        // If no manifest file exists yet, upload one asynchronously.
        // The next revision-poll cycle will detect the Notion page change and
        // refresh the client with complete data.
        if (syncMissingManifests && manifestFiles.length === 0) {
          void this.uploadManifest(page.id, this.buildScopedYaml(doc, 'full')).catch(() => {
            // Non-critical: retried on next manual sync or ensureFresh reload
          });
        }

        const existing = docs.findIndex(d => d.doc.id === doc.doc.id);
        if (existing < 0) {
          docs.push(doc);
        } else if ((doc.blocks?.length ?? 0) > (docs[existing].blocks?.length ?? 0)) {
          docs[existing] = doc;
        }
      }

      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return docs;
  }

  // ── Manifest (sidecar) upload / sync ────────────────────────────────────────

  /**
   * Compares the current manifest on the Notion page (within the given scope)
   * against the provided doc.  Uploads a new .collab.yaml only if content changed.
   * Returns true if an upload occurred.
   */
  async syncDocManifest(
    pageId: string,
    colabDoc: ColabDoc,
    context: SidecarSyncContext,
  ): Promise<boolean> {
    const page = await this.notion.pages.retrieve({ page_id: pageId });
    const props = (page as unknown as { properties: NotionPageProperties }).properties;

    const files = props['manifest']?.files ?? [];
    let currentYaml: string | null = null;
    if (files.length > 0) {
      const url = files[0].type === 'file' ? files[0].file?.url : files[0].external?.url;
      if (url) currentYaml = await this.fetchManifestWithRetry(pageId, url);
    }

    const newYaml = this.buildScopedYaml(colabDoc, context.scope);
    if (currentYaml && this.isScopeUnchanged(currentYaml, newYaml, context.scope)) {
      return false;
    }

    await this.uploadManifest(pageId, newYaml);
    return true;
  }

  /**
   * Uploads yamlContent as .collab.yaml to the Notion File Upload API and
   * attaches the result to the page's `manifest` property.
   */
  async uploadManifest(pageId: string, yamlContent: string): Promise<void> {
    const upload = await this.notion.fileUploads.create({
      mode: 'single_part',
      filename: '.collab.yaml',
      content_type: 'text/yaml',
    });

    await this.notion.fileUploads.send({
      file_upload_id: upload.id,
      file: {
        filename: '.collab.yaml',
        data: new Blob([yamlContent], { type: 'text/yaml' }),
      },
    });

    await this.notion.pages.update({
      page_id: pageId,
      properties: {
        manifest: {
          files: [{ type: 'file_upload', file_upload: { id: upload.id } }],
        },
      },
    });
  }

  /**
   * Walks every Notion page in the DB, compares the YAML within the given scope,
   * and uploads .collab.yaml only when content actually changed.
   * Intended for manual sync — does NOT re-read the in-memory snapshot.
   */
  async syncAllManifests(
    context: SidecarSyncContext,
  ): Promise<{ synced: number; skipped: number; errors: number }> {
    if (!this.dataSourceId) return { synced: 0, skipped: 0, errors: 0 };

    let synced = 0,
      skipped = 0,
      errors = 0;
    let cursor: string | undefined;

    do {
      const response = await this.notion.dataSources.query({
        data_source_id: this.dataSourceId,
        start_cursor: cursor,
        page_size: 100,
      });

      for (const page of response.results) {
        if (page.object !== 'page') continue;
        try {
          const props = (page as { properties: NotionPageProperties }).properties;

          // 1. Resolve current manifest YAML from file property (no code-block fallback).
          const manifestFiles = props['manifest']?.files ?? [];
          let currentYaml: string | null = null;
          if (manifestFiles.length > 0) {
            const fileEntry = manifestFiles[0];
            const url = fileEntry.type === 'file' ? fileEntry.file?.url : fileEntry.external?.url;
            if (url) currentYaml = await this.fetchManifestWithRetry(page.id, url);
          }

          // 2. Build ColabDoc from page properties (canonical source).
          const workAreaId = selectName(props, 'WorkAreaId');
          const dueDate = props['DueDate']?.date?.start ?? '';
          if (!workAreaId) {
            skipped++;
            continue;
          }

          // Preserve missions from current manifest if available.
          let missions: ColabDoc['missions'] = [];
          if (currentYaml) {
            try {
              const parsed = parse(currentYaml) as ColabDoc;
              if (Array.isArray(parsed.missions)) missions = parsed.missions;
            } catch {
              /* ignore malformed YAML */
            }
          }

          const blocks = await extractPageBlocks(this.notion, page.id);
          const colabDoc: ColabDoc = {
            version: 1,
            doc: {
              id:
                richText(props['DocId']) ||
                `${workAreaId}/${(page as { id: string }).id.replace(/-/g, '').slice(0, 8)}`,
              projectId: richText(props['ProjectId']),
              teamId:
                richText(props['TeamId']) || selectName(props, 'TeamId') || this.defaultTeamId,
              title: props['Name']?.title?.[0]?.plain_text ?? '',
              workAreaId,
              dueDate: dueDate.slice(0, 10),
              source: `notion:${workAreaId}`,
              syncedAt: new Date().toISOString(),
            },
            missions,
            blocks,
          };

          // 3. Compare within scope and upload only if changed.
          const newYaml = this.buildScopedYaml(colabDoc, context.scope);
          if (currentYaml && this.isScopeUnchanged(currentYaml, newYaml, context.scope)) {
            skipped++;
          } else {
            await this.uploadManifest(page.id, newYaml);
            synced++;
          }
        } catch {
          errors++;
        }
      }

      cursor = response.has_more ? (response.next_cursor ?? undefined) : undefined;
    } while (cursor);

    return { synced, skipped, errors };
  }

  /**
   * Fetches manifest YAML from a Notion presigned URL.
   * On 403/410 (URL expired) re-fetches the page to obtain a fresh URL and retries once.
   */
  private async fetchManifestWithRetry(pageId: string, initialUrl: string): Promise<string | null> {
    try {
      const res = await fetch(initialUrl);
      if (res.ok) return await res.text();
      if (res.status !== 403 && res.status !== 410) return null;
    } catch {
      /* network error — attempt refresh */
    }

    // Re-fetch page to get a fresh presigned URL
    try {
      const freshPage = await this.notion.pages.retrieve({ page_id: pageId });
      const freshProps = (freshPage as unknown as { properties: NotionPageProperties }).properties;
      const freshFiles = freshProps['manifest']?.files ?? [];
      if (freshFiles.length === 0) return null;

      const freshEntry = freshFiles[0];
      const freshUrl = freshEntry.type === 'file' ? freshEntry.file?.url : freshEntry.external?.url;
      if (!freshUrl || freshUrl === initialUrl) return null;

      const res2 = await fetch(freshUrl);
      return res2.ok ? await res2.text() : null;
    } catch {
      return null;
    }
  }

  private buildScopedYaml(doc: ColabDoc, scope: SidecarWriteScope): string {
    if (scope === 'missions-only') {
      return stringify({ version: doc.version, missions: doc.missions });
    }
    if (scope === 'doc-only') {
      return stringify({ version: doc.version, doc: doc.doc });
    }
    return stringify(doc);
  }

  private isScopeUnchanged(
    currentYaml: string,
    newYaml: string,
    scope: SidecarWriteScope,
  ): boolean {
    try {
      const current = parse(currentYaml) as ColabDoc;
      const updated = parse(newYaml) as ColabDoc;
      if (scope === 'missions-only') {
        return JSON.stringify(current.missions) === JSON.stringify(updated.missions);
      }
      if (scope === 'doc-only') {
        return JSON.stringify(current.doc) === JSON.stringify(updated.doc);
      }
      return JSON.stringify(current) === JSON.stringify(updated);
    } catch {
      return false;
    }
  }
}

function sameNotionId(left: string, right: string): boolean {
  return left.replaceAll('-', '').toLowerCase() === right.replaceAll('-', '').toLowerCase();
}
