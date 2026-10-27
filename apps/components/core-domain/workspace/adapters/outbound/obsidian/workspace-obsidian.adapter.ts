import { parse, stringify } from 'yaml';
import { compileDocumentPair } from '@collab/engine';
import { ObsidianApiClient, type ObsidianPingResult } from './obsidian-api-client.js';
import type {
  ColabDoc,
  ColabMission,
  ColabGoal,
  ColabWorkflow,
  ColabWorkflowStatus,
} from '../storage/collab-doc.js';
import type { AgentWorkflow, Doc, Mission, Goal, MissionStatus } from '@collab/engine';
import type { MarkdownBlock } from '@collab/engine';
import {
  projectWorkspaceDocs,
  type WorkspaceStoreSnapshot,
  type WorkAreaCatalog,
  type SyncDiagnostic,
} from '../storage/workspace-projection.js';

interface WorkAreaEntry {
  workAreaId: string;
  label: string;
  color?: string;
}

interface WorkAreasFile {
  kind: 'collab-work-areas';
  version: number;
  workAreas: WorkAreaEntry[];
}

export interface CreateObsidianDocumentInput {
  teamId: string;
  projectId: string;
  workAreaId: string;
  title: string;
  dueDate: string;
  markdown: string;
}

export interface CreateObsidianDocumentResult {
  documentId: string;
  path: string;
}

export interface WriteMissionDeployRecordInput {
  missionId: string;
  reportId: string;
  title: string;
  confirmedAt: string;
  metadata: {
    document?: { id: string; title: string };
    mission: {
      id: string;
      title: string;
      teamName: string;
      assigneeId?: string;
      collaboratorIds: string[];
      reviewerIds: string[];
    };
    goals: Array<{
      id: string;
      title: string;
      category: string;
      agentKind?: string | null;
      status?: string;
      progress?: number;
    }>;
  };
}

/**
 * Document-as-directory vault layout (under collab/documents/):
 *
 *   collab/
 *     settings/
 *       teams.collab.yaml
 *       users.collab.yaml
 *       memberships.collab.yaml
 *       projects.collab.yaml
 *       personal-settings.collab.yaml
 *     documents/
 *       {projectId}/
 *         {workAreaId}/
 *           {slug}/
 *             index.md
 *             {slug}.collab.yaml
 *             assets/
 *             fragments/
 */

const SETTINGS_TEAMS_TEMPLATE = `kind: collab-teams
version: 1
teams: []
`;

export class WorkspaceObsidianAdapter {
  private readonly client: ObsidianApiClient;

  constructor(
    apiUrl: string,
    apiKey: string,
    private readonly defaultTeamId = 'product',
  ) {
    this.client = new ObsidianApiClient(apiUrl, apiKey);
  }

  async ping(): Promise<ObsidianPingResult> {
    return this.client.ping();
  }

  async loadSnapshot(): Promise<WorkspaceStoreSnapshot> {
    const lastAttemptedAt = new Date().toISOString();
    const [{ docs, diagnostics, excluded }, catalog] = await Promise.all([
      this.scanDocuments(),
      this.loadWorkAreaCatalog(),
    ]);
    const base = projectWorkspaceDocs(docs, 'obsidian', catalog);
    return {
      ...base,
      lastAttemptedAt,
      lastSucceededAt: lastAttemptedAt,
      excludedDocumentCount: excluded,
      diagnostics: diagnostics.length > 0 ? diagnostics : undefined,
    };
  }

  private async loadWorkAreaCatalog(): Promise<WorkAreaCatalog | undefined> {
    try {
      const raw = await this.client.readFile('collab/settings/work-areas.collab.yaml');
      const file = parse(raw) as WorkAreasFile;
      if (file.kind !== 'collab-work-areas' || !Array.isArray(file.workAreas)) return undefined;
      return Object.fromEntries(
        file.workAreas.map(wa => [wa.workAreaId, { label: wa.label, color: wa.color }]),
      );
    } catch {
      return undefined;
    }
  }

  /** Returns the top-level project folder names under collab/documents/. */
  async listKindFolders(): Promise<string[]> {
    return this.client.listSubdirectories('collab/documents');
  }

  /**
   * Returns true if the vault still needs initial scaffolding.
   * Settings file is the canonical indicator; roster.md is a legacy fallback.
   */
  async needsInitialization(): Promise<boolean> {
    const hasSettings = await this.client.fileExists('collab/settings/teams.collab.yaml');
    if (hasSettings) return false;
    const hasRoster = await this.client.fileExists('collab/teams/roster.md');
    return !hasRoster;
  }

  /**
   * Creates the collab/ settings scaffold.
   * Safe to call multiple times — skips files that already exist.
   */
  async initializeVaultStructure(areaIds: string[]): Promise<void> {
    if (!(await this.client.fileExists('collab/settings/teams.collab.yaml'))) {
      await this.client.writeFile('collab/settings/teams.collab.yaml', SETTINGS_TEAMS_TEMPLATE);
    }

    // Placeholder keep files ensure project/area folder structure is visible in Obsidian
    for (const areaId of areaIds) {
      const placeholder = `collab/documents/${this.defaultTeamId}-default/${areaId}/.keep`;
      if (!(await this.client.fileExists(placeholder))) {
        await this.client.writeFile(placeholder, '');
      }
    }
  }

  async createDocument(input: CreateObsidianDocumentInput): Promise<CreateObsidianDocumentResult> {
    const slug = await this.nextAvailableSlug(input.projectId, input.workAreaId, input.title);
    const basePath = `collab/documents/${input.projectId}/${input.workAreaId}/${slug}`;
    const now = new Date().toISOString();
    const markdown = normalizeMarkdown(input.title, input.markdown);
    const sidecar = {
      version: 1,
      doc: {
        id: slug,
        title: input.title,
        teamId: input.teamId || this.defaultTeamId,
        projectId: input.projectId,
        workAreaId: input.workAreaId,
        dueDate: input.dueDate,
        bodyFormat: 'markdown',
        syncedAt: now,
      },
      missions: [],
      workflows: [],
    };

    await this.ensureArea(input.projectId, input.workAreaId);
    await this.client.writeFile(`${basePath}/index.md`, markdown);
    await this.client.writeFile(`${basePath}/${slug}.collab.yaml`, stringify(sidecar));

    return { documentId: slug, path: basePath };
  }

  async writeMissionDeployRecord(input: WriteMissionDeployRecordInput): Promise<void> {
    const record = {
      missionId: input.missionId,
      reportId: input.reportId,
      title: input.title,
      confirmedAt: input.confirmedAt,
      document: input.metadata.document ?? null,
      mission: input.metadata.mission,
      goals: input.metadata.goals,
    };

    await this.client.writeFile(
      `collab/missions/${input.missionId}/deploy-record.yaml`,
      stringify(record),
    );
  }

  async writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void> {
    const path = `collab/missions/extraction-records/${documentId}.yaml`;
    let existing: { extractedAt: string; anchorIds: string[] }[] = [];
    try {
      const raw = await this.client.readFile(path);
      const parsed = parse(raw);
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      // Missing extraction record is the normal first-write path.
    }

    existing.push({ extractedAt: new Date().toISOString(), anchorIds: extractedAnchorIds });
    await this.client.writeFile(path, stringify(existing));
  }

  async updateSidecarMissionStatus(
    document: ColabDoc,
    missionId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void> {
    const sidecarPath = `collab/documents/${document.doc.projectId}/${document.doc.workAreaId}/${document.doc.id}/${document.doc.id}.collab.yaml`;

    let sidecar: Record<string, unknown>;
    try {
      const raw = await this.client.readFile(sidecarPath);
      sidecar = parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const missions = sidecar['missions'];
    if (!Array.isArray(missions)) return;

    let updated = false;
    for (const item of missions) {
      if (
        item &&
        typeof item === 'object' &&
        (item as Record<string, unknown>)['id'] === missionId
      ) {
        (item as Record<string, unknown>)['status'] = status;
        updated = true;
      }
    }

    if (updated) {
      await this.client.writeFile(sidecarPath, stringify(sidecar));
    }
  }

  private async ensureArea(projectId: string, workAreaId: string): Promise<void> {
    const keepPath = `collab/documents/${projectId}/${workAreaId}/.keep`;
    if (await this.client.fileExists(keepPath)) return;
    await this.client.writeFile(keepPath, '');
  }

  private async nextAvailableSlug(
    projectId: string,
    workAreaId: string,
    title: string,
  ): Promise<string> {
    const base = slugify(title) || 'document';
    for (let i = 0; i < 100; i += 1) {
      const candidate = i === 0 ? base : `${base}-${i + 1}`;
      const bodyPath = `collab/documents/${projectId}/${workAreaId}/${candidate}/index.md`;
      if (!(await this.client.fileExists(bodyPath))) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  private async scanDocuments(): Promise<{
    docs: ColabDoc[];
    diagnostics: SyncDiagnostic[];
    excluded: number;
  }> {
    const projectIds = await this.client.listSubdirectories('collab/documents');
    const docs: ColabDoc[] = [];
    const diagnostics: SyncDiagnostic[] = [];
    let excluded = 0;

    for (const projectId of projectIds) {
      const workAreaIds = await this.client.listSubdirectories(`collab/documents/${projectId}`);
      for (const workAreaId of workAreaIds) {
        const slugDirs = await this.client.listSubdirectories(
          `collab/documents/${projectId}/${workAreaId}`,
        );
        for (const slug of slugDirs) {
          const result = await this.loadDocument(projectId, workAreaId, slug);
          if (result.doc) {
            docs.push(result.doc);
            if (result.diagnostic) diagnostics.push(result.diagnostic);
          } else {
            excluded++;
            if (result.diagnostic) diagnostics.push(result.diagnostic);
          }
        }
      }
    }

    return { docs, diagnostics, excluded };
  }

  private async loadDocument(
    projectId: string,
    workAreaId: string,
    slug: string,
  ): Promise<{ doc: ColabDoc | null; diagnostic?: SyncDiagnostic }> {
    const base = `collab/documents/${projectId}/${workAreaId}/${slug}`;
    const bodyPath = `${base}/index.md`;
    const sidecarPath = `${base}/${slug}.collab.yaml`;

    let body = '';
    try {
      body = await this.client.readFile(bodyPath);
    } catch {
      return {
        doc: null,
        diagnostic: { code: 'document.missing_sidecar', path: base, detail: 'index.md not found' },
      };
    }

    let sidecarBody = '';
    try {
      sidecarBody = await this.client.readFile(sidecarPath);
    } catch {
      return {
        doc: null,
        diagnostic: { code: 'document.missing_sidecar', path: base },
      };
    }

    try {
      const compiled = compileDocumentPair({
        markdown: { path: bodyPath, body },
        sidecar: { path: sidecarPath, body: sidecarBody },
      });

      const dueDateDiagnostic: SyncDiagnostic | undefined =
        compiled.doc.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(compiled.doc.dueDate)
          ? { code: 'document.invalid_due_date', path: base, detail: compiled.doc.dueDate }
          : undefined;

      return {
        doc: astToColabDoc(
          compiled.doc,
          compiled.blocks,
          projectId,
          workAreaId,
          this.defaultTeamId,
        ),
        diagnostic: dueDateDiagnostic,
      };
    } catch {
      return { doc: null };
    }
  }
}

// ── AST → ColabDoc mapping ────────────────────────────────────────────────────

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/['"]/g, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function normalizeMarkdown(title: string, markdown: string): string {
  const body = markdown.trim();
  if (body.length === 0) return `# ${title}\n`;
  if (/^#\s+/m.test(body)) return `${body}\n`;
  return `# ${title}\n\n${body}\n`;
}

type ColabBlock = NonNullable<ColabDoc['blocks']>[number];
type BlockType = ColabBlock['type'];

function headingBlockType(depth: number | undefined): BlockType {
  const normalized = Math.min(6, Math.max(1, depth ?? 2));
  return `h${normalized}` as BlockType;
}

function isMissionCandidateAnchor(anchorId: string | undefined): anchorId is string {
  return Boolean(anchorId && /^mission-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(anchorId));
}

function missionTitle(blocks: readonly MarkdownBlock[]): string {
  const source = blocks.map(block => block.raw ?? block.text).join('\n\n');
  return (
    source.match(/^\s*(?:#{1,6}\s+)?Mission\s*:\s*(.+?)\s*$/imu)?.[1]?.trim() ??
    blocks[0]?.text.replace(/^Mission\s*:\s*/iu, '').trim() ??
    'Mission 후보'
  );
}

function missionSectionEnd(blocks: readonly MarkdownBlock[], start: number): number {
  const root = blocks[start];
  const rootDepth = root?.type === 'heading' ? (root.depth ?? 3) : 3;
  let index = start + 1;
  while (index < blocks.length) {
    const block = blocks[index];
    if (isMissionCandidateAnchor(block?.anchorId)) break;
    if (block?.type === 'heading' && (block.depth ?? 6) <= rootDepth) {
      break;
    }
    index += 1;
  }
  return index;
}

function mapMissionSection(blocks: readonly MarkdownBlock[]): ColabBlock {
  const anchorId = blocks[0]?.anchorId;
  if (!isMissionCandidateAnchor(anchorId)) {
    throw new Error('Mission section requires a mission candidate anchor.');
  }
  return {
    id: anchorId,
    type: 'mission',
    text: missionTitle(blocks),
    markdown: blocks.map(block => block.raw ?? block.text).join('\n\n'),
    candidate: true,
  };
}

function mapBlockType(b: MarkdownBlock): ColabBlock | null {
  const shared = {
    id: b.anchorId ?? b.id,
    text: b.text,
    markdown: b.raw,
    ...(isMissionCandidateAnchor(b.anchorId) ? { candidate: true } : {}),
  };
  switch (b.type) {
    case 'heading':
      return { ...shared, type: headingBlockType(b.depth) };
    case 'paragraph':
      return { ...shared, type: 'paragraph' };
    case 'list':
      return { ...shared, type: 'list', ordered: b.ordered, items: b.items };
    case 'code':
      return { ...shared, type: 'code', language: b.language };
    case 'blockquote':
      return { ...shared, type: 'callout' };
    case 'table':
      return { ...shared, type: 'table' };
    case 'thematic_break':
      return { ...shared, type: 'divider' };
    case 'html':
      return { ...shared, type: 'raw', language: 'html' };
    default:
      return null;
  }
}

function mapMissionStatus(
  status: MissionStatus | undefined,
): ColabDoc['missions'][number]['status'] {
  if (!status) return undefined;
  const table: Record<MissionStatus, ColabDoc['missions'][number]['status']> = {
    progress: 'active',
    deployed: 'deployed',
    discuss: 'pending',
    paused: 'pending',
    closed: 'deployed',
  };
  return table[status];
}

function mapGoal(g: Goal): ColabGoal {
  return {
    id: g.id,
    title: g.title ?? g.id,
    category: g.category ?? '',
    dod: g.dod,
    order: g.order ?? 0,
    agentWorkflow: g.agentWorkflow ? { workflowId: g.agentWorkflow.workflowId } : undefined,
    due: g.due,
    assignee: g.owner ? { name: g.owner } : undefined,
  };
}

function mapMission(m: Mission): ColabMission {
  return {
    id: m.id,
    title: m.title ?? m.id,
    status: mapMissionStatus(m.status),
    sourceAnchor: m.sourceAnchor,
    previous: m.previous,
    goals: m.goals.map(mapGoal),
  };
}

function mapWorkflowStatus(status: string): ColabWorkflowStatus {
  if (status === 'done') return 'done';
  if (status === 'running' || status === 'waiting_feedback') return 'active';
  return 'pending';
}

function mapWorkflow(workflow: AgentWorkflow): ColabWorkflow {
  return {
    id: workflow.id,
    goalId: workflow.goalId,
    missionId: workflow.missionId,
    status: mapWorkflowStatus(workflow.status),
    primaryAgent: workflow.primaryAgent,
    steps: workflow.steps.map(step => ({
      id: step.id,
      agent: step.agent,
      status: mapWorkflowStatus(step.status),
    })),
  };
}

function astToColabDoc(
  doc: Doc,
  blocks: MarkdownBlock[],
  projectId: string,
  workAreaId: string,
  defaultTeamId: string,
): ColabDoc {
  let n = 0;
  const docBlocks: ColabBlock[] = [];
  for (let index = 0; index < blocks.length; ) {
    const block = blocks[index];
    if (!block) break;
    if (isMissionCandidateAnchor(block.anchorId)) {
      const end = missionSectionEnd(blocks, index);
      docBlocks.push(mapMissionSection(blocks.slice(index, end)));
      index = end;
      continue;
    }
    const mapped = mapBlockType(block);
    if (mapped) {
      const generatedId = `${doc.id}:block:${n++}`;
      docBlocks.push({ ...mapped, id: block.anchorId ?? generatedId });
    }
    index += 1;
  }

  return {
    version: 1,
    doc: {
      id: doc.id,
      projectId: doc.projectId || projectId,
      title: doc.title ?? doc.id,
      teamId: doc.team ?? defaultTeamId,
      workAreaId: doc.workAreaId || workAreaId,
      dueDate: doc.dueDate,
      source: `obsidian:${projectId}/${workAreaId}`,
      bodyFormat: doc.bodyFormat,
      syncedAt: doc.syncedAt,
    },
    missions: doc.missions.map(mapMission),
    workflows: doc.workflows.map(mapWorkflow),
    blocks: docBlocks,
  };
}
