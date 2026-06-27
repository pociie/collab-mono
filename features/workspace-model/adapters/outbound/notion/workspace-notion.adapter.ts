import { Client } from '@notionhq/client';
import { parse, stringify } from 'yaml';
import type { ColabDoc } from '../storage/collab-doc.js';
import { projectWorkspaceDocs, type WorkspaceStoreSnapshot } from '../storage/workspace-projection.js';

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
  typeOptions: string[];
  missingProperties: string[];
  typeMismatches: NotionSchemaMismatch[];
}

const REQUIRED_PROPERTIES = [
  'Title',
  'Type',
  'Category',
  'Status',
  'DueDate',
  'DocId',
  'TeamId',
  'Source',
  'SyncedAt',
  'manifest',
  'ProjectId',
  'WorkAreaId',
];

// Expected Notion property types for schema reconciliation.
const EXPECTED_PROPERTY_TYPES: Record<string, string> = {
  DocId: 'rich_text',
  Type: 'select',
  Category: 'select',
  Status: 'select',
  DueDate: 'date',
  TeamId: 'rich_text',
  Source: 'rich_text',
  SyncedAt: 'date',
  manifest: 'files',
  ProjectId: 'rich_text',
  WorkAreaId: 'select',
};

// Property definitions used for DB creation and schema patching.
const DB_PROPERTY_DEFINITIONS: Record<string, unknown> = {
  DocId: { rich_text: {} },
  Type: { select: { options: [] } },
  Category: { select: { options: [] } },
  Status: { select: { options: [{ name: 'Draft' }, { name: 'Active' }, { name: 'Archived' }] } },
  DueDate: { date: {} },
  TeamId: { rich_text: {} },
  Source: { rich_text: {} },
  SyncedAt: { date: {} },
  manifest: { files: {} },
  ProjectId: { rich_text: {} },
  WorkAreaId: { select: { options: [] } },
};

function computeTypeMismatches(
  props: Record<string, { type: string }>,
): NotionSchemaMismatch[] {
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
  isNew: boolean;
}

export class WorkspaceNotionAdapter {
  private readonly notion: Client;
  private readonly apiKey: string;
  private databaseId: string;
  private readonly defaultTeamId: string;

  constructor(apiKey: string, databaseId: string, defaultTeamId = '') {
    this.apiKey = apiKey;
    this.notion = new Client({ auth: apiKey });
    this.databaseId = databaseId;
    this.defaultTeamId = defaultTeamId;
  }

  async loadSnapshot(): Promise<WorkspaceStoreSnapshot> {
    return projectWorkspaceDocs(await this.fetchDocs(), 'notion');
  }

  /**
   * Searches for an existing Collab Documents database; creates one under the
   * first accessible Notion page if none is found.  Idempotent — calling it
   * twice returns the same DB.
   */
  async findOrCreateDatabase(): Promise<FindOrCreateResult> {
    if (this.databaseId) {
      // Already configured — just verify it exists.
      try {
        await this.notion.databases.retrieve({ database_id: this.databaseId });
        return { id: this.databaseId, isNew: false };
      } catch {
        /* fall through to search */
      }
    }

    // Search workspace for an existing database named "Collab Documents".
    const searchResult = await this.notion.search({
      filter: { value: 'database', property: 'object' },
      query: 'Collab',
      page_size: 10,
    });

    for (const result of searchResult.results) {
      if (result.object === 'database') {
        this.databaseId = result.id;
        return { id: result.id, isNew: false };
      }
    }

    // No existing DB — find a parent page to create under.
    const pageSearch = await this.notion.search({
      filter: { value: 'page', property: 'object' },
      page_size: 1,
    });

    if (pageSearch.results.length === 0) {
      throw new Error(
        'Notion 통합에 접근 가능한 페이지가 없습니다. Notion에서 페이지를 공유해주세요.',
      );
    }

    const parentId = pageSearch.results[0].id;

    const db = await this.notion.databases.create({
      parent: { type: 'page_id', page_id: parentId },
      title: [{ type: 'text', text: { content: 'Collab Documents' } }],
      properties: {
        Title: { title: {} },
        ...(DB_PROPERTY_DEFINITIONS as Parameters<
          typeof this.notion.databases.create
        >[0]['properties']),
      },
    });

    this.databaseId = db.id;
    return { id: db.id, isNew: true };
  }

  /**
   * Checks which REQUIRED_PROPERTIES are missing and creates them.
   * Also updates Category select options to match the provided work area IDs.
   */
  async ensureSchema(typeOptions: string[] = []): Promise<NotionSchemaCheck> {
    if (!this.databaseId) {
      return { typeOptions: [], missingProperties: REQUIRED_PROPERTIES, typeMismatches: [] };
    }

    const db = await this.notion.databases.retrieve({ database_id: this.databaseId });
    const props = db.properties as Record<
      string,
      { type: string; select?: { options: { name: string }[] } }
    >;

    const existing = Object.keys(props);
    const missingNames = REQUIRED_PROPERTIES.filter(p => !existing.includes(p));
    const typeMismatches = computeTypeMismatches(props);

    const patch: Record<string, unknown> = {};

    for (const name of missingNames) {
      if (DB_PROPERTY_DEFINITIONS[name]) {
        patch[name] = DB_PROPERTY_DEFINITIONS[name];
      }
    }

    // Category is the legacy WorkArea ID field; keep in sync with WorkAreaId.
    if (typeOptions.length > 0) {
      const selectOpts = typeOptions.map(n => ({ name: n }));
      patch['Category'] = { select: { options: selectOpts } };
      patch['WorkAreaId'] = { select: { options: selectOpts } };
    }

    if (Object.keys(patch).length > 0) {
      await this.notion.databases.update({
        database_id: this.databaseId,
        properties: patch as Parameters<typeof this.notion.databases.update>[0]['properties'],
      });
    }

    const updatedTypeOptions =
      typeOptions.length > 0
        ? typeOptions
        : (props['Category']?.select?.options.map(o => o.name) ?? []);

    return { typeOptions: updatedTypeOptions, missingProperties: missingNames, typeMismatches };
  }

  /**
   * Read-only schema check — does not modify the DB.
   */
  async checkSchema(): Promise<NotionSchemaCheck> {
    if (!this.databaseId) {
      return { typeOptions: [], missingProperties: REQUIRED_PROPERTIES, typeMismatches: [] };
    }

    try {
      const db = await this.notion.databases.retrieve({ database_id: this.databaseId });
      const props = db.properties as Record<
        string,
        { type: string; select?: { options: { name: string }[] } }
      >;

      const typeOptions =
        props['WorkAreaId']?.select?.options.map(o => o.name) ??
        props['Category']?.select?.options.map(o => o.name) ?? [];
      const missingProperties = REQUIRED_PROPERTIES.filter(p => !props[p]);
      const typeMismatches = computeTypeMismatches(props);

      return { typeOptions, missingProperties, typeMismatches };
    } catch {
      return { typeOptions: [], missingProperties: REQUIRED_PROPERTIES, typeMismatches: [] };
    }
  }

  getDatabaseId(): string {
    return this.databaseId;
  }

  private async fetchDocs(): Promise<ColabDoc[]> {
    if (!this.databaseId) return [];

    const docs: ColabDoc[] = [];
    let cursor: string | undefined;

    do {
      const response = await this.notion.databases.query({
        database_id: this.databaseId,
        start_cursor: cursor,
        page_size: 100,
      });

      for (const page of response.results) {
        if (page.object !== 'page') continue;

        const props = (page as { properties: NotionPageProperties }).properties;

        // ── Page properties (canonical source of truth) ──────────────────────
        const docType = selectName(props, 'Type');
        const workAreaId =
          selectName(props, 'WorkAreaId') || selectName(props, 'Category') || docType;
        const projectId = richText(props['ProjectId']);
        const dueDate = props['DueDate']?.date?.start ?? '';
        const resolvedDueDate = dueDate.slice(0, 10);
        const titleText =
          props['Title']?.title?.[0]?.plain_text ?? props['Name']?.title?.[0]?.plain_text ?? '';

        if (!workAreaId) continue;

        const sourceType = docType || workAreaId;
        const docId =
          richText(props['DocId']) ||
          `${sourceType}/${(page as { id: string }).id.replace(/-/g, '').slice(0, 8)}`;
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
              } catch { /* malformed YAML — use empty missions */ }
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
            source: `notion:${sourceType}`,
            syncedAt: new Date().toISOString(),
          },
          missions: sidecarMissions,
          blocks,
        };

        // If no manifest file exists yet, upload one asynchronously.
        // The next revision-poll cycle will detect the Notion page change and
        // refresh the client with complete data.
        if (manifestFiles.length === 0) {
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
  /**
   * Uploads yamlContent as .collab.yaml to the Notion File Upload API and
   * attaches the result to the page's `manifest` property.
   *
   * Requires Notion-Version 2026-03-11 for file_uploads endpoint.
   * Falls back silently when the API is unavailable (older integration token).
   */
  async uploadManifest(pageId: string, yamlContent: string): Promise<void> {
    // 1. Create a file upload object (Notion API 2026-03-11+)
    const initResp = await fetch('https://api.notion.com/v1/file_uploads', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Notion-Version': '2026-03-11',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: '.collab.yaml', content_type: 'text/yaml' }),
    });

    if (!initResp.ok) {
      const body = await initResp.text();
      throw new Error(`Notion file upload init failed: ${initResp.status} ${body}`);
    }

    const { id: uploadId, upload_url } = (await initResp.json()) as {
      id: string;
      upload_url: string;
    };

    // 2. Send file content via multipart/form-data (auth header required on Notion endpoint)
    const form = new FormData();
    form.append('file', new Blob([yamlContent], { type: 'text/yaml' }), '.collab.yaml');

    const sendResp = await fetch(upload_url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Notion-Version': '2026-03-11',
      },
      body: form,
    });

    if (!sendResp.ok) {
      throw new Error(`Notion manifest content upload failed: ${sendResp.status}`);
    }

    // 3. Attach the uploaded file to the page's manifest property.
    // file_upload is not yet typed in @notionhq/client v2.x — double cast required.
    await this.notion.pages.update({
      page_id: pageId,
      properties: {
        manifest: {
          files: [{ type: 'file_upload', file_upload: { id: uploadId } }],
        },
      } as unknown as Parameters<typeof this.notion.pages.update>[0]['properties'],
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
    if (!this.databaseId) return { synced: 0, skipped: 0, errors: 0 };

    let synced = 0, skipped = 0, errors = 0;
    let cursor: string | undefined;

    do {
      const response = await this.notion.databases.query({
        database_id: this.databaseId,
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
          const docType = selectName(props, 'Type');
          const workAreaId =
            selectName(props, 'WorkAreaId') || selectName(props, 'Category') || docType;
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
            } catch { /* ignore malformed YAML */ }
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
              title:
                props['Title']?.title?.[0]?.plain_text ??
                props['Name']?.title?.[0]?.plain_text ??
                '',
              workAreaId,
              dueDate: dueDate.slice(0, 10),
              source: `notion:${docType || workAreaId}`,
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
    } catch { /* network error — attempt refresh */ }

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
