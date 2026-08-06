import { parse, stringify } from 'yaml';
import { z } from 'zod';
import { ObsidianApiClient } from './obsidian-api-client.js';
import { ObsidianVaultTransport, ObsidianVaultTransportError } from './obsidian-vault-transport.js';
import type { TeamStoreRecord, TeamStoreMember } from '../storage/team-record.js';
import type { ColabTeamRoster } from '../storage/team-collab.js';
import type {
  CollabTeamsFile,
  CollabUsersFile,
  CollabMembershipsFile,
  CollabProjectsFile,
  CollabWorkAreasFile,
  CollabWorkArea,
  CollabUser,
  CollabTeam,
  CollabTeamMembership,
  CollabProject,
  CollabAgentsFile,
  CollabPersonalSettingsFile,
} from '../storage/team-contracts.js';
import {
  COLLAB_TEAM_CANONICAL_FILES,
  COLLAB_TEAM_SCHEMA_VERSION,
  computeAvatarColor,
  computeInitials,
} from '../storage/team-contracts.js';
import type {
  CollabAgentEntry,
  LocalWorkflowDeclaration,
  ModelProvider,
  TeamAgentSettingsDto,
} from '../../../read-model.js';
import { defaultModelProviders } from '../../../read-model.js';
import type {
  TeamDirectoryEntityKind,
  TeamDirectoryEntityReceipt,
  TeamDirectoryFileKey,
  TeamDirectoryFileReceipt,
  TeamDirectoryMembershipRecord,
  TeamDirectoryProjectRecord,
  TeamDirectoryReconciliationFailureCode,
  TeamDirectoryReconciliationReceipt,
  TeamDirectoryReconciliationRequest,
  TeamDirectoryTeamRecord,
  TeamDirectoryUserRecord,
  TeamDirectoryWorkAreaRecord,
} from '../../../application/ports/outbound/team-directory.js';

/**
 * Reads team data from an Obsidian vault via the Local REST API plugin.
 *
 * Priority order:
 *   1. collab/settings/ — normalized minimal files (new format)
 *        teams.collab.yaml + users.collab.yaml + memberships.collab.yaml
 *        + projects.collab.yaml
 *   2. collab/teams/roster.md — legacy single-file roster (kind: team-roster)
 *   3. collab/teams/{teamId}/roster.md — per-team legacy fallback
 */
export class TeamObsidianAdapter {
  private readonly client?: ObsidianApiClient;
  private readonly transport: ObsidianVaultTransport;

  constructor(apiUrl: string, apiKey: string);
  constructor(transport: ObsidianVaultTransport);
  constructor(apiUrlOrTransport: string | ObsidianVaultTransport, apiKey?: string) {
    if (typeof apiUrlOrTransport === 'string') {
      this.client = new ObsidianApiClient(apiUrlOrTransport, apiKey ?? '');
      this.transport = new ObsidianVaultTransport(this.client);
      return;
    }
    this.transport = apiUrlOrTransport;
  }

  async loadTeams(): Promise<TeamStoreRecord[]> {
    // 1. New normalized settings (separate files)
    const fromSettings = await this.tryNormalizedSettings();
    if (fromSettings.length > 0) return fromSettings;

    // 2. Legacy single-file roster
    const rootRoster = await this.tryRootRoster();
    if (rootRoster.length > 0) return rootRoster;

    // 3. Legacy per-team subdirectories
    const fromDirs = await this.scanTeamDirectories();
    if (fromDirs.length > 0) return fromDirs;

    // Canonical file creation is intentionally not attempted here. Plugin
    // 5.0.2 has no proven atomic create-if-absent operation for shared files.
    return [];
  }

  // ── New normalized settings ─────────────────────────────────────────────────

  async loadAgentSettings(): Promise<{
    entries: CollabAgentEntry[];
    declarations: LocalWorkflowDeclaration[];
    modelProviders: ModelProvider[];
    defaultModel: string;
    contextEvidence?: TeamAgentSettingsDto['contextEvidence'];
  }> {
    const agentsRaw = await this.tryReadYaml<CollabAgentsFile>(
      'collab/settings/agents.collab.yaml',
    );
    const modelProviders = agentsRaw?.modelProviders ?? [];
    return {
      entries: agentsRaw?.agents ?? [],
      declarations: agentsRaw?.workflows ?? [],
      modelProviders: modelProviders.length > 0 ? modelProviders : defaultModelProviders(),
      defaultModel:
        agentsRaw?.defaultModel ?? process.env['COLLAB_DEFAULT_CODEX_MODEL'] ?? 'gpt-5.5',
      contextEvidence: agentsRaw?.contextEvidence,
    };
  }

  async writeAgentSettings(teamId: string, dto: TeamAgentSettingsDto): Promise<void> {
    const current = await this.transport.readDocument(COLLAB_TEAM_CANONICAL_FILES.agents);
    parseCanonicalEnvelope('agents', current.content);
    const file: CollabAgentsFile = {
      kind: 'collab-agents',
      version: COLLAB_TEAM_SCHEMA_VERSION,
      defaultModel: dto.defaultModel,
      modelProviders: dto.modelProviders,
      agents: dto.entries,
      workflows: dto.declarations,
      contextEvidence: dto.contextEvidence,
    };
    await this.transport.replaceDocumentRoot(
      COLLAB_TEAM_CANONICAL_FILES.agents,
      stringify(file),
      current.revision,
    );
    void teamId;
  }

  async reconcileDirectory(
    request: TeamDirectoryReconciliationRequest,
  ): Promise<TeamDirectoryReconciliationReceipt> {
    const receipts = initialFileReceipts(request);
    const requestFailure = validateRequestedStableIds(request);
    if (requestFailure) {
      const index = CANONICAL_FILE_ORDER.indexOf(requestFailure.file);
      receipts[index] = stoppedFileReceipt(receipts[index]!, requestFailure.failureCode, false);
      return stoppedReceipt(receipts, requestFailure.failureCode, false);
    }

    try {
      await this.transport.negotiate();
    } catch (error) {
      const failure = classifyFailure(error);
      receipts[0] = stoppedFileReceipt(receipts[0]!, failure.code, failure.retryable);
      return stoppedReceipt(receipts, failure.code, failure.retryable);
    }

    const loaded = new Map<TeamDirectoryFileKey, LoadedCanonicalFile>();
    for (const [index, file] of CANONICAL_FILE_ORDER.entries()) {
      try {
        const document = await this.transport.readDocument(COLLAB_TEAM_CANONICAL_FILES[file]);
        if (document.revision.length === 0) {
          throw new CanonicalEnvelopeError('invalid_response');
        }
        loaded.set(file, {
          envelope: parseCanonicalEnvelope(file, document.content),
          revision: document.revision,
        });
        receipts[index] = {
          ...receipts[index]!,
          revision: document.revision,
        };
      } catch (error) {
        const failure = classifyFailure(error);
        receipts[index] = stoppedFileReceipt(receipts[index]!, failure.code, failure.retryable);
        return stoppedReceipt(receipts, failure.code, failure.retryable);
      }
    }

    const plans = buildMutationPlans(request, loaded, receipts);
    if (plans.some(plan => plan.receipt.status === 'conflict')) {
      return {
        status: 'conflict',
        retryable: false,
        files: plans.map(plan => plan.receipt),
      };
    }

    for (const plan of plans) {
      if (!plan.content) continue;
      try {
        await this.transport.replaceDocumentRoot(
          COLLAB_TEAM_CANONICAL_FILES[plan.file],
          plan.content,
          plan.receipt.revision!,
        );
        plan.receipt = {
          ...plan.receipt,
          status: 'updated',
          retryable: false,
          entities: settleEntitySuccess(plan.receipt.entities, plan.successOutcomes),
        };
      } catch (error) {
        const failure = classifyFailure(error);
        plan.receipt = {
          ...stoppedFileReceipt(plan.receipt, failure.code, failure.retryable),
          entities: settleEntityFailure(plan.receipt.entities, failure.code, failure.retryable),
        };
        return failedMutationReceipt(
          plans.map(candidate => candidate.receipt),
          failure,
        );
      }
    }

    return {
      status: 'succeeded',
      retryable: false,
      files: plans.map(plan => plan.receipt),
    };
  }

  private async tryNormalizedSettings(): Promise<TeamStoreRecord[]> {
    try {
      const [teamsRaw, usersRaw, membershipsRaw, projectsRaw, workAreasRaw] = await Promise.all([
        this.tryReadYaml<CollabTeamsFile>('collab/settings/teams.collab.yaml'),
        this.tryReadYaml<CollabUsersFile>('collab/settings/users.collab.yaml'),
        this.tryReadYaml<CollabMembershipsFile>('collab/settings/memberships.collab.yaml'),
        this.tryReadYaml<CollabProjectsFile>('collab/settings/projects.collab.yaml'),
        this.tryReadYaml<CollabWorkAreasFile>('collab/settings/work-areas.collab.yaml'),
      ]);

      if (!teamsRaw?.teams?.length) return [];

      const users: CollabUser[] = usersRaw?.users ?? [];
      const memberships: CollabTeamMembership[] = membershipsRaw?.memberships ?? [];
      const projects: CollabProject[] = projectsRaw?.projects ?? [];
      const workAreas: CollabWorkArea[] = workAreasRaw?.workAreas ?? [];

      return teamsRaw.teams.map(team =>
        this.composeTeamRecord(team, users, memberships, projects, workAreas),
      );
    } catch {
      return [];
    }
  }

  private composeTeamRecord(
    team: CollabTeam,
    users: CollabUser[],
    memberships: CollabTeamMembership[],
    projects: CollabProject[],
    workAreas: CollabWorkArea[],
  ): TeamStoreRecord {
    const teamMemberships = memberships.filter(m => m.teamId === team.teamId);
    const members: TeamStoreMember[] = teamMemberships.map(m => {
      const user = users.find(u => u.userId === m.userId);
      const displayName = user?.displayName ?? m.userId;
      return {
        userId: m.userId,
        displayName,
        role: m.role,
        // Computed from storage values — not stored in YAML
        initials: computeInitials(displayName),
        color: computeAvatarColor(m.userId),
        presence: 'offline' as const,
        // Projected from Workspace at runtime (Phase 6)
        activeMissionCount: 0,
        completedMissionCount: 0,
      };
    });

    const teamProjects = projects.filter(p => p.teamId === team.teamId);

    return {
      id: team.teamId,
      name: team.name,
      short: team.short,
      accent: team.accent,
      language: team.language,
      role: 'Member',
      members,
      projects: teamProjects.map(p => ({
        id: p.projectId,
        name: p.name,
        description: p.description,
        color: p.color,
        status: p.status,
        // Runtime projections — zero until Workspace integration (Phase 2/6)
        repositoryCount: 0,
        activeAgentCount: 0,
        activeWorkAreaCount: p.activeWorkAreaIds.length,
      })),
      workAreas: workAreas.map(wa => ({
        workAreaId: wa.workAreaId,
        label: wa.label,
        color: wa.color,
        description: wa.description,
        order: wa.order,
      })),
      rawProjects: teamProjects,
      rawMemberships: teamMemberships,
    };
  }

  private async tryReadYaml<T>(path: string): Promise<T | null> {
    if (!this.client) return null;
    try {
      const content = await this.client.readFile(path);
      return parse(content) as T;
    } catch {
      return null;
    }
  }

  // ── Legacy fallbacks ────────────────────────────────────────────────────────

  private async tryRootRoster(): Promise<TeamStoreRecord[]> {
    if (!this.client) return [];
    try {
      const content = await this.client.readFile('collab/teams/roster.md');
      const frontmatter = extractFrontmatter(content);
      if (!frontmatter) return [];

      const roster = parse(frontmatter) as ColabTeamRoster;
      if (
        (roster.kind === 'team-roster' || roster.kind === 'collab-teams') &&
        Array.isArray(roster.teams)
      ) {
        return (roster.teams as unknown as Partial<TeamStoreRecord>[]).map(t => ({
          id: t.id ?? '',
          name: t.name ?? '',
          short: t.short ?? '',
          accent: t.accent ?? '#6B7280',
          language: t.language ?? 'Korean',
          role: t.role ?? 'Member',
          members: t.members ?? [],
          projects: t.projects ?? [],
          workAreas: t.workAreas ?? [],
        }));
      }
    } catch {
      // file not found — proceed to directory scan
    }
    return [];
  }

  private async scanTeamDirectories(): Promise<TeamStoreRecord[]> {
    if (!this.client) return [];
    const subdirs = await this.client.listSubdirectories('collab/teams');
    const teams: TeamStoreRecord[] = [];

    for (const teamId of subdirs) {
      try {
        const content = await this.client.readFile(`collab/teams/${teamId}/roster.md`);
        const frontmatter = extractFrontmatter(content);
        if (!frontmatter) continue;

        const roster = parse(frontmatter) as ColabTeamRoster;
        if (roster.kind === 'team-roster' && Array.isArray(roster.teams)) {
          teams.push(
            ...(roster.teams as unknown as Partial<TeamStoreRecord>[]).map(t => ({
              id: t.id ?? teamId,
              name: t.name ?? teamId,
              short: t.short ?? teamId.slice(0, 3).toUpperCase(),
              accent: t.accent ?? '#6B7280',
              language: t.language ?? 'Korean',
              role: t.role ?? 'Member',
              members: t.members ?? [],
              projects: t.projects ?? [],
              workAreas: t.workAreas ?? [],
            })),
          );
          continue;
        }

        const record = parse(frontmatter) as Partial<TeamStoreRecord>;
        if (record.id || teamId) {
          teams.push({
            id: record.id ?? teamId,
            name: record.name ?? teamId,
            short: record.short ?? teamId.slice(0, 3).toUpperCase(),
            accent: record.accent ?? '#6B7280',
            language: record.language ?? 'Korean',
            role: record.role ?? 'Member',
            members: record.members ?? [],
            projects: record.projects ?? [],
            workAreas: record.workAreas ?? [],
          });
        }
      } catch {
        continue;
      }
    }

    return [...new Map(teams.map(t => [t.id, t])).values()];
  }
}

type CanonicalEnvelope =
  | CollabTeamsFile
  | CollabUsersFile
  | CollabMembershipsFile
  | CollabProjectsFile
  | CollabWorkAreasFile
  | CollabPersonalSettingsFile
  | CollabAgentsFile;

interface LoadedCanonicalFile {
  readonly envelope: CanonicalEnvelope;
  readonly revision: string;
}

interface ClassifiedFailure {
  readonly code: TeamDirectoryReconciliationFailureCode;
  readonly retryable: boolean;
}

interface CanonicalMutationPlan {
  readonly file: TeamDirectoryFileKey;
  receipt: TeamDirectoryFileReceipt;
  readonly content?: string;
  readonly successOutcomes: ReadonlyMap<string, 'created' | 'updated'>;
}

interface StableRecordPlan<T> {
  readonly records: readonly T[];
  readonly entities: readonly TeamDirectoryEntityReceipt[];
  readonly successOutcomes: ReadonlyMap<string, 'created' | 'updated'>;
  readonly changed: boolean;
  readonly conflict: boolean;
}

class CanonicalEnvelopeError extends Error {
  constructor(readonly code: TeamDirectoryReconciliationFailureCode) {
    super(code);
    this.name = 'CanonicalEnvelopeError';
  }
}

const CANONICAL_FILE_ORDER: readonly TeamDirectoryFileKey[] = [
  'teams',
  'users',
  'memberships',
  'projects',
  'work-areas',
  'personal-settings',
  'agents',
];

const nonEmptyString = z.string().refine(value => value.trim().length > 0);
const optionalNonEmptyString = nonEmptyString.optional();
const stringArray = z.array(nonEmptyString);
const workAreaRole = z.enum(['plan', 'design', 'front', 'back', 'data', 'devops', 'review', 'doc']);
const toolPolicySchema = z.object({
  executionProfile: z.enum(['strict', 'guided', 'loosePersonal']).optional(),
  webSearch: z.enum(['disabled', 'allowed']).optional(),
  browserFetch: z.enum(['disabled', 'allowed']).optional(),
  fileRead: z.enum(['disabled', 'workspaceOnly', 'allowedRoots']).optional(),
  shellCommand: z.enum(['disabled', 'readOnly', 'allowed']).optional(),
  workspaceEdit: z.enum(['disabled', 'proposalOnly', 'allowed']).optional(),
  providerNativeTools: z.enum(['disabled', 'allowed']).optional(),
  approvedRoots: stringArray.optional(),
  blockedPatterns: stringArray.optional(),
});
const personalOverrideSchema = z.object({
  agentRole: workAreaRole,
  preferredModel: optionalNonEmptyString,
  preferredProvider: optionalNonEmptyString,
  additionalInstructions: optionalNonEmptyString,
});
const modelAuthSchema = z.object({
  providerId: nonEmptyString,
  selectedModel: optionalNonEmptyString,
  reasoningEffort: z.enum(['low', 'medium', 'high']).optional(),
  toolPolicy: toolPolicySchema.optional(),
  connectionMethod: z.enum(['apiKey', 'cli', 'cloudSignin', 'localHttp']).optional(),
  authenticated: z.boolean().optional(),
  apiKey: optionalNonEmptyString,
  baseUrl: optionalNonEmptyString,
  organization: optionalNonEmptyString,
  checkedAt: optionalNonEmptyString,
});
const agentDefinitionSchema = z.object({
  id: nonEmptyString,
  name: optionalNonEmptyString,
  tier: z.enum(['team', 'personal']),
  scope: stringArray,
  instructions: optionalNonEmptyString,
  skills: stringArray.optional(),
  mcps: stringArray.optional(),
  initScript: optionalNonEmptyString,
});
const agentPolicySchema = z.object({
  allowModelOverride: z.boolean(),
  allowInstructionAppend: z.boolean(),
  requiresApproval: z.boolean(),
  preferredModel: nonEmptyString,
  preferredProvider: optionalNonEmptyString,
});
const workflowSchema = z.object({
  id: nonEmptyString,
  fromAgentId: nonEmptyString,
  toAgentId: nonEmptyString,
  spec: z.object({
    trigger: nonEmptyString,
    context: nonEmptyString,
    autoRoute: z.boolean(),
  }),
  policy: z.object({
    maxSessionWait: nonEmptyString,
    maxCoordination: z.number().finite(),
  }),
  confidencePolicy: z
    .object({
      threshold: z.number().finite(),
      spawnBudgetHint: z.number().finite(),
      lowConfidenceAction: z.enum([
        'request_context',
        'add_review_agent',
        'request_approval',
        'stop',
      ]),
    })
    .optional(),
  markdown: z.string().optional(),
});
const contextEvidenceSchema = z.object({
  kind: z.enum([
    'workspace_setting',
    'workspace_file',
    'workspace_directory',
    'attached_file',
    'runtime_inspection',
    'runtime_manifest',
    'trace_event',
    'quality_profile',
    'metric_report',
    'routing_knowledge',
    'coordination_response',
  ]),
  label: nonEmptyString,
  path: optionalNonEmptyString,
  sourceRef: optionalNonEmptyString,
  collection: optionalNonEmptyString,
  confidence: z.number().finite().optional(),
  policyStatus: z.enum(['allowed', 'needs_approval', 'blocked']).optional(),
  budgetStatus: z.enum(['within_budget', 'compact_required', 'over_budget']).optional(),
});

const canonicalEnvelopeSchemas: Readonly<Record<TeamDirectoryFileKey, z.ZodType<unknown>>> = {
  teams: z.object({
    kind: z.literal('collab-teams'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    teams: z.array(
      z.object({
        teamId: nonEmptyString,
        name: nonEmptyString,
        short: nonEmptyString,
        accent: nonEmptyString,
        language: nonEmptyString,
        status: z.enum(['active', 'archived']),
      }),
    ),
  }),
  users: z.object({
    kind: z.literal('collab-users'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    users: z.array(
      z.object({
        userId: nonEmptyString,
        displayName: nonEmptyString,
      }),
    ),
  }),
  memberships: z.object({
    kind: z.literal('collab-memberships'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    memberships: z.array(
      z.object({
        teamId: nonEmptyString,
        userId: nonEmptyString,
        role: z.enum(['owner', 'member', 'observer']),
      }),
    ),
  }),
  projects: z.object({
    kind: z.literal('collab-projects'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    projects: z.array(
      z.object({
        projectId: nonEmptyString,
        teamId: nonEmptyString,
        name: nonEmptyString,
        description: optionalNonEmptyString,
        color: optionalNonEmptyString,
        status: z.enum(['active', 'archived']),
        activeWorkAreaIds: stringArray,
      }),
    ),
  }),
  'work-areas': z.object({
    kind: z.literal('collab-work-areas'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    workAreas: z.array(
      z.object({
        workAreaId: nonEmptyString,
        label: nonEmptyString,
        description: optionalNonEmptyString,
        color: optionalNonEmptyString,
        order: z.number().finite().optional(),
      }),
    ),
  }),
  'personal-settings': z.object({
    kind: z.literal('collab-personal-settings'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    settings: z.array(
      z.object({
        userId: nonEmptyString,
        activeTeamId: nonEmptyString,
        activeProjectId: nonEmptyString,
        assignedWorkAreaIds: stringArray,
        role: optionalNonEmptyString,
        slotPluginMap: z.record(nonEmptyString, stringArray).optional(),
        workflowOverrides: z.array(personalOverrideSchema).optional(),
        modelAuth: z.array(modelAuthSchema).optional(),
      }),
    ),
  }),
  agents: z.object({
    kind: z.literal('collab-agents'),
    version: z.literal(COLLAB_TEAM_SCHEMA_VERSION),
    defaultModel: nonEmptyString,
    modelProviders: z.array(
      z.object({
        id: nonEmptyString,
        kind: z.enum(['anthropic', 'openai', 'ollama']),
        baseUrl: optionalNonEmptyString,
        models: stringArray,
      }),
    ),
    agents: z.array(
      z.object({
        agent: agentDefinitionSchema,
        policy: agentPolicySchema,
      }),
    ),
    workflows: z.array(workflowSchema),
    contextEvidence: z.record(nonEmptyString, z.array(contextEvidenceSchema)).optional(),
  }),
};

function parseCanonicalEnvelope(file: TeamDirectoryFileKey, content: string): CanonicalEnvelope {
  let value: unknown;
  try {
    value = parse(content);
  } catch {
    throw new CanonicalEnvelopeError('malformed');
  }
  if (!isRecord(value)) throw new CanonicalEnvelopeError('malformed');
  if (!Object.hasOwn(value, 'version')) throw new CanonicalEnvelopeError('malformed');
  if (typeof value['version'] !== 'number' || !Number.isInteger(value['version'])) {
    throw new CanonicalEnvelopeError('malformed');
  }
  if (value['version'] !== COLLAB_TEAM_SCHEMA_VERSION) {
    throw new CanonicalEnvelopeError('unknown_version');
  }
  if (!canonicalEnvelopeSchemas[file].safeParse(value).success) {
    throw new CanonicalEnvelopeError('malformed');
  }

  assertCanonicalStableIds(file, value);
  return value as unknown as CanonicalEnvelope;
}

function assertCanonicalStableIds(
  file: TeamDirectoryFileKey,
  envelope: Record<string, unknown>,
): void {
  switch (file) {
    case 'teams':
      return assertUniqueIds((envelope['teams'] as CollabTeam[]).map(team => team.teamId));
    case 'users':
      return assertUniqueIds((envelope['users'] as CollabUser[]).map(user => user.userId));
    case 'memberships':
      return assertUniqueIds(
        (envelope['memberships'] as CollabTeamMembership[]).map(membership =>
          membershipStableId(membership.teamId, membership.userId),
        ),
      );
    case 'projects':
      return assertUniqueIds(
        (envelope['projects'] as CollabProject[]).map(project => project.projectId),
      );
    case 'work-areas':
      return assertUniqueIds(
        (envelope['workAreas'] as CollabWorkArea[]).map(workArea => workArea.workAreaId),
      );
    case 'personal-settings':
      return assertUniqueIds(
        (envelope['settings'] as CollabPersonalSettingsFile['settings']).map(
          setting => setting.userId,
        ),
      );
    case 'agents': {
      const agents = envelope as unknown as CollabAgentsFile;
      assertUniqueIds(agents.modelProviders.map(provider => provider.id));
      assertUniqueIds(agents.agents.map(entry => entry.agent.id));
      assertUniqueIds(agents.workflows.map(workflow => workflow.id));
    }
  }
}

function assertUniqueIds(ids: readonly string[]): void {
  if (new Set(ids).size !== ids.length) {
    throw new CanonicalEnvelopeError('duplicate_id');
  }
}

function initialFileReceipts(
  request: TeamDirectoryReconciliationRequest,
): TeamDirectoryFileReceipt[] {
  return CANONICAL_FILE_ORDER.map(file => ({
    file,
    status: 'pending',
    retryable: false,
    entities: requestedEntityReceipts(file, request),
  }));
}

function requestedEntityReceipts(
  file: TeamDirectoryFileKey,
  request: TeamDirectoryReconciliationRequest,
): TeamDirectoryEntityReceipt[] {
  switch (file) {
    case 'users':
      return (request.users ?? []).map(record => pendingEntity('user', record.userId));
    case 'teams':
      return (request.teams ?? []).map(record => pendingEntity('team', record.teamId));
    case 'memberships':
      return (request.memberships ?? []).map(record =>
        pendingEntity('membership', membershipStableId(record.teamId, record.userId)),
      );
    case 'projects':
      return (request.projects ?? []).map(record => pendingEntity('project', record.projectId));
    case 'work-areas':
      return (request.workAreas ?? []).map(record => pendingEntity('work-area', record.workAreaId));
    case 'personal-settings':
    case 'agents':
      return [];
  }
}

function pendingEntity(
  kind: TeamDirectoryEntityKind,
  stableId: string,
): TeamDirectoryEntityReceipt {
  return {
    kind,
    stableId,
    status: 'pending',
    retryable: false,
  };
}

function validateRequestedStableIds(request: TeamDirectoryReconciliationRequest):
  | {
      readonly file: TeamDirectoryFileKey;
      readonly failureCode: 'duplicate_id' | 'malformed';
    }
  | undefined {
  const candidates: readonly [TeamDirectoryFileKey, readonly string[]][] = [
    ['teams', (request.teams ?? []).map(record => record.teamId)],
    ['users', (request.users ?? []).map(record => record.userId)],
    [
      'memberships',
      (request.memberships ?? []).map(record => membershipStableId(record.teamId, record.userId)),
    ],
    ['projects', (request.projects ?? []).map(record => record.projectId)],
    ['work-areas', (request.workAreas ?? []).map(record => record.workAreaId)],
  ];

  for (const [file, ids] of candidates) {
    if (ids.some(id => typeof id !== 'string' || id.trim().length === 0)) {
      return { file, failureCode: 'malformed' };
    }
    if (new Set(ids).size !== ids.length) {
      return { file, failureCode: 'duplicate_id' };
    }
  }
  return undefined;
}

function buildMutationPlans(
  request: TeamDirectoryReconciliationRequest,
  loaded: ReadonlyMap<TeamDirectoryFileKey, LoadedCanonicalFile>,
  receipts: readonly TeamDirectoryFileReceipt[],
): CanonicalMutationPlan[] {
  const teamsFile = loaded.get('teams')!.envelope as CollabTeamsFile;
  const usersFile = loaded.get('users')!.envelope as CollabUsersFile;
  const membershipsFile = loaded.get('memberships')!.envelope as CollabMembershipsFile;
  const projectsFile = loaded.get('projects')!.envelope as CollabProjectsFile;
  const workAreasFile = loaded.get('work-areas')!.envelope as CollabWorkAreasFile;

  const teams = reconcileStableRecords(
    'team',
    teamsFile.teams,
    request.teams ?? [],
    record => record.teamId,
    record => record.teamId,
    (record, existing) => teamStorageRecord(record, existing),
    (existing, requested) =>
      existing.name === requested.name && existing.short === requested.handle,
    sameTeamRecord,
  );
  const users = reconcileStableRecords(
    'user',
    usersFile.users,
    request.users ?? [],
    record => record.userId,
    record => record.userId,
    record => userStorageRecord(record),
    (existing, requested) => existing.displayName === requested.displayName,
    sameUserRecord,
  );
  const memberships = reconcileStableRecords(
    'membership',
    membershipsFile.memberships,
    request.memberships ?? [],
    record => membershipStableId(record.teamId, record.userId),
    record => membershipStableId(record.teamId, record.userId),
    record => membershipStorageRecord(record),
    () => true,
    sameMembershipRecord,
  );
  const projects = reconcileStableRecords(
    'project',
    projectsFile.projects,
    request.projects ?? [],
    record => record.projectId,
    record => record.projectId,
    (record, existing) => projectStorageRecord(record, existing),
    (existing, requested) =>
      existing.teamId === requested.teamId && existing.name === requested.name,
    sameProjectRecord,
  );
  const workAreas = reconcileStableRecords(
    'work-area',
    workAreasFile.workAreas,
    request.workAreas ?? [],
    record => record.workAreaId,
    record => record.workAreaId,
    (record, existing) => workAreaStorageRecord(record, existing),
    (existing, requested) => existing.label === requested.label,
    sameWorkAreaRecord,
  );

  const recordPlans = new Map<
    TeamDirectoryFileKey,
    {
      readonly plan: StableRecordPlan<unknown>;
      readonly envelope: CanonicalEnvelope;
      readonly recordsKey: string;
    }
  >([
    ['teams', { plan: teams, envelope: teamsFile, recordsKey: 'teams' }],
    ['users', { plan: users, envelope: usersFile, recordsKey: 'users' }],
    ['memberships', { plan: memberships, envelope: membershipsFile, recordsKey: 'memberships' }],
    ['projects', { plan: projects, envelope: projectsFile, recordsKey: 'projects' }],
    ['work-areas', { plan: workAreas, envelope: workAreasFile, recordsKey: 'workAreas' }],
  ]);

  return CANONICAL_FILE_ORDER.map((file, index) => {
    const recordPlan = recordPlans.get(file);
    if (!recordPlan) {
      return {
        file,
        receipt: {
          ...receipts[index]!,
          status: 'matched',
          retryable: false,
        },
        successOutcomes: new Map(),
      };
    }

    const receipt: TeamDirectoryFileReceipt = recordPlan.plan.conflict
      ? {
          ...receipts[index]!,
          status: 'conflict',
          retryable: false,
          failureCode: 'identity_conflict',
          entities: recordPlan.plan.entities,
        }
      : {
          ...receipts[index]!,
          status: recordPlan.plan.changed ? 'pending' : 'matched',
          retryable: false,
          entities: recordPlan.plan.entities,
        };
    const nextEnvelope = {
      ...(recordPlan.envelope as unknown as Record<string, unknown>),
      [recordPlan.recordsKey]: recordPlan.plan.records,
    };
    return {
      file,
      receipt,
      ...(recordPlan.plan.changed && !recordPlan.plan.conflict
        ? { content: stringify(nextEnvelope) }
        : {}),
      successOutcomes: recordPlan.plan.successOutcomes,
    };
  });
}

function reconcileStableRecords<TStored, TRequested>(
  kind: TeamDirectoryEntityKind,
  existingRecords: readonly TStored[],
  requestedRecords: readonly TRequested[],
  storedId: (record: TStored) => string,
  requestedId: (record: TRequested) => string,
  toStored: (record: TRequested, existing?: TStored) => TStored,
  immutableIdentityMatches: (existing: TStored, requested: TRequested) => boolean,
  recordsEqual: (left: TStored, right: TStored) => boolean,
): StableRecordPlan<TStored> {
  const records = [...existingRecords];
  const indices = new Map(records.map((record, index) => [storedId(record), index]));
  const entities: TeamDirectoryEntityReceipt[] = [];
  const successOutcomes = new Map<string, 'created' | 'updated'>();
  let changed = false;
  let conflict = false;

  for (const requested of requestedRecords) {
    const stableId = requestedId(requested);
    const index = indices.get(stableId);
    const existing = index === undefined ? undefined : records[index];
    if (!existing) {
      records.push(toStored(requested));
      indices.set(stableId, records.length - 1);
      changed = true;
      successOutcomes.set(stableId, 'created');
      entities.push(pendingEntity(kind, stableId));
      continue;
    }
    if (!immutableIdentityMatches(existing, requested)) {
      conflict = true;
      entities.push({
        kind,
        stableId,
        status: 'conflict',
        retryable: false,
        failureCode: 'identity_conflict',
      });
      continue;
    }

    const next = toStored(requested, existing);
    if (recordsEqual(existing, next)) {
      entities.push({
        kind,
        stableId,
        status: 'matched',
        retryable: false,
      });
      continue;
    }
    records[index!] = next;
    changed = true;
    successOutcomes.set(stableId, 'updated');
    entities.push(pendingEntity(kind, stableId));
  }

  return {
    records,
    entities,
    successOutcomes,
    changed,
    conflict,
  };
}

function userStorageRecord(record: TeamDirectoryUserRecord): CollabUser {
  return {
    userId: record.userId,
    displayName: record.displayName,
  };
}

function teamStorageRecord(record: TeamDirectoryTeamRecord, existing?: CollabTeam): CollabTeam {
  return {
    teamId: record.teamId,
    name: record.name,
    short: record.handle,
    accent: record.color ?? existing?.accent ?? '#6B7280',
    language: record.language ?? existing?.language ?? 'Korean',
    status: record.status,
  };
}

function membershipStorageRecord(record: TeamDirectoryMembershipRecord): CollabTeamMembership {
  return {
    teamId: record.teamId,
    userId: record.userId,
    role: record.role,
  };
}

function projectStorageRecord(
  record: TeamDirectoryProjectRecord,
  existing?: CollabProject,
): CollabProject {
  return {
    projectId: record.projectId,
    teamId: record.teamId,
    name: record.name,
    ...(record.description !== undefined
      ? { description: record.description }
      : existing?.description !== undefined
        ? { description: existing.description }
        : {}),
    ...(record.color !== undefined
      ? { color: record.color }
      : existing?.color !== undefined
        ? { color: existing.color }
        : {}),
    status: record.status,
    activeWorkAreaIds: [...record.activeWorkAreaIds],
  };
}

function workAreaStorageRecord(
  record: TeamDirectoryWorkAreaRecord,
  existing?: CollabWorkArea,
): CollabWorkArea {
  return {
    workAreaId: record.workAreaId,
    label: record.label,
    ...(record.description !== undefined
      ? { description: record.description }
      : existing?.description !== undefined
        ? { description: existing.description }
        : {}),
    ...(record.color !== undefined
      ? { color: record.color }
      : existing?.color !== undefined
        ? { color: existing.color }
        : {}),
    ...(record.order !== undefined
      ? { order: record.order }
      : existing?.order !== undefined
        ? { order: existing.order }
        : {}),
  };
}

function sameUserRecord(left: CollabUser, right: CollabUser): boolean {
  return left.userId === right.userId && left.displayName === right.displayName;
}

function sameTeamRecord(left: CollabTeam, right: CollabTeam): boolean {
  return (
    left.teamId === right.teamId &&
    left.name === right.name &&
    left.short === right.short &&
    left.accent === right.accent &&
    left.language === right.language &&
    left.status === right.status
  );
}

function sameMembershipRecord(left: CollabTeamMembership, right: CollabTeamMembership): boolean {
  return left.teamId === right.teamId && left.userId === right.userId && left.role === right.role;
}

function sameProjectRecord(left: CollabProject, right: CollabProject): boolean {
  return (
    left.projectId === right.projectId &&
    left.teamId === right.teamId &&
    left.name === right.name &&
    left.description === right.description &&
    left.color === right.color &&
    left.status === right.status &&
    sameStringArray(left.activeWorkAreaIds, right.activeWorkAreaIds)
  );
}

function sameWorkAreaRecord(left: CollabWorkArea, right: CollabWorkArea): boolean {
  return (
    left.workAreaId === right.workAreaId &&
    left.label === right.label &&
    left.description === right.description &&
    left.color === right.color &&
    left.order === right.order
  );
}

function sameStringArray(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function settleEntitySuccess(
  entities: readonly TeamDirectoryEntityReceipt[],
  outcomes: ReadonlyMap<string, 'created' | 'updated'>,
): TeamDirectoryEntityReceipt[] {
  return entities.map(entity => {
    const outcome = outcomes.get(entity.stableId);
    return outcome
      ? {
          ...entity,
          status: outcome,
          retryable: false,
        }
      : entity;
  });
}

function settleEntityFailure(
  entities: readonly TeamDirectoryEntityReceipt[],
  failureCode: TeamDirectoryReconciliationFailureCode,
  retryable: boolean,
): TeamDirectoryEntityReceipt[] {
  return entities.map(entity =>
    entity.status === 'pending'
      ? {
          ...entity,
          status:
            failureCode === 'conflict' || failureCode === 'identity_conflict'
              ? 'conflict'
              : 'failed',
          retryable,
          failureCode,
        }
      : entity,
  );
}

function stoppedFileReceipt(
  receipt: TeamDirectoryFileReceipt,
  failureCode: TeamDirectoryReconciliationFailureCode,
  retryable: boolean,
): TeamDirectoryFileReceipt {
  const blocker =
    failureCode === 'not_found' ? ('atomic_create_if_absent_unproven' as const) : undefined;
  return {
    ...receipt,
    status:
      failureCode === 'conflict' || failureCode === 'identity_conflict'
        ? 'conflict'
        : retryable
          ? 'failed'
          : 'stopped',
    retryable,
    failureCode,
    ...(blocker ? { blocker } : {}),
    entities: settleEntityFailure(receipt.entities, failureCode, retryable),
  };
}

function stoppedReceipt(
  files: readonly TeamDirectoryFileReceipt[],
  failureCode: TeamDirectoryReconciliationFailureCode,
  retryable: boolean,
): TeamDirectoryReconciliationReceipt {
  const blocker =
    failureCode === 'not_found' ? ('atomic_create_if_absent_unproven' as const) : undefined;
  return {
    status:
      failureCode === 'conflict' || failureCode === 'identity_conflict'
        ? 'conflict'
        : retryable
          ? 'failed'
          : 'stopped',
    retryable,
    ...(blocker ? { blocker } : {}),
    files,
  };
}

function failedMutationReceipt(
  files: readonly TeamDirectoryFileReceipt[],
  failure: ClassifiedFailure,
): TeamDirectoryReconciliationReceipt {
  if (failure.code === 'conflict') {
    return {
      status: 'conflict',
      retryable: false,
      files,
    };
  }
  const hasCompletedFile = files.some(
    file => file.status === 'matched' || file.status === 'updated',
  );
  const blocker =
    failure.code === 'not_found' ? ('atomic_create_if_absent_unproven' as const) : undefined;
  return {
    status: hasCompletedFile ? 'partial' : failure.retryable ? 'failed' : 'stopped',
    retryable: failure.retryable,
    ...(blocker ? { blocker } : {}),
    files,
  };
}

function classifyFailure(error: unknown): ClassifiedFailure {
  if (error instanceof CanonicalEnvelopeError) {
    return {
      code: error.code,
      retryable: false,
    };
  }
  if (error instanceof ObsidianVaultTransportError) {
    switch (error.kind) {
      case 'unsupported_version':
        return { code: 'unsupported_transport', retryable: false };
      case 'not_found':
      case 'unauthorized':
      case 'conflict':
      case 'read_only':
      case 'unavailable':
      case 'invalid_response':
        return {
          code: error.kind,
          retryable: error.kind === 'unavailable',
        };
    }
  }
  return {
    code: 'unavailable',
    retryable: true,
  };
}

function membershipStableId(teamId: string, userId: string): string {
  return `${teamId}:${userId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractFrontmatter(markdown: string): string | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown.trimStart());
  return match ? match[1] : null;
}
