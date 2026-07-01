import { z } from 'zod';
import { FoundTeamInputSchema } from './found-team.js';
import { defineInboundContract } from './inbound-contract.js';

// ── Domain schemas (mirrors domain types) ────────────────────────────────────

const MemberRoleSchema         = z.enum(['owner', 'member', 'observer']);
const RepositoryPurposeSchema  = z.enum(['docs', 'code', 'domain']);
const RepositoryKindSchema     = z.enum(['github', 'notion', 'gitlab', 'bitbucket', 'confluence', 'github-wiki', 'other']);
const SyncModeSchema           = z.enum(['bidirectional', 'pr-creation', 'read-only', 'manual']);
const KnowledgeSourceOriginSchema = z.enum(['upload', 'github', 'notion', 'url']);

const FlowLimitsSchema = z.object({
  triggerLimit: z.string(),
  contextLimit: z.string(),
  maxSessionWait: z.string(),
  maxCoordination: z.string(),
});

const AgentCollaborationFlowSchema = z.object({
  id: z.string(),
  fromAgentId: z.string(),
  toAgentId: z.string(),
  trigger: z.string(),
  handoff: z.string(),
  reviewGate: z.string(),
  conflictRule: z.string(),
  autoShare: z.boolean(),
  limits: FlowLimitsSchema,
});

const RuntimeEnvironmentSchema = z.enum(['ts5-node20', 'ts4-node18', 'js-node20', 'python312']);
const ImportOrderSchema = z.enum(['external-internal-relative', 'alphabetical', 'group-by-directory']);
const ApiSpecFormatSchema = z.enum(['openapi31', 'graphql-sdl', 'markdown-table']);

const ExecutionSettingsSchema = z.object({
  runtime: RuntimeEnvironmentSchema,
  formatterEnabled: z.boolean(),
  semicolons: z.boolean(),
  importOrder: ImportOrderSchema,
  prdTemplate: z.string(),
  apiSpecFormat: ApiSpecFormatSchema,
  mixedLanguageAllowed: z.boolean(),
  decisionAutomation: z.string(),
  decisionTimeout: z.string(),
});

const CommunicationSettingsSchema = z.object({
  requestStyle: z.string(),
  outputFormat: z.string(),
  detailLevel: z.string(),
  confirmBeforeExecute: z.boolean(),
  showAlternatives: z.boolean(),
});

// ── Command schema ────────────────────────────────────────────────────────────

export const TeamCommand = z.discriminatedUnion('type', [
  FoundTeamInputSchema.extend({ type: z.literal('FOUND_TEAM') }),
  z.object({ type: z.literal('ENROLL_MEMBER'),           teamId: z.string(), userId: z.string(), role: MemberRoleSchema, title: z.string().optional() }),
  z.object({ type: z.literal('DEPART_MEMBER'),           teamId: z.string(), userId: z.string() }),
  z.object({ type: z.literal('REASSIGN_ROLE'),           teamId: z.string(), userId: z.string(), role: MemberRoleSchema }),
  z.object({ type: z.literal('ARCHIVE_TEAM'),            teamId: z.string() }),
  z.object({ type: z.literal('ADD_CUSTOM_WORK_AREA'),    teamId: z.string(), id: z.string(), label: z.string(), desc: z.string() }),
  z.object({ type: z.literal('REMOVE_CUSTOM_WORK_AREA'), teamId: z.string(), areaId: z.string() }),
  z.object({ type: z.literal('ENROLL_PROJECT'),          id: z.string(), teamId: z.string(), name: z.string(), description: z.string().optional(), color: z.string().optional() }),
  z.object({ type: z.literal('ARCHIVE_PROJECT'),         projectId: z.string() }),
  z.object({ type: z.literal('CONNECT_REPOSITORY'),      projectId: z.string(), id: z.string(), purpose: RepositoryPurposeSchema, kind: RepositoryKindSchema, label: z.string(), target: z.string(), path: z.string().optional(), syncMode: SyncModeSchema }),
  z.object({ type: z.literal('DISCONNECT_REPOSITORY'),   projectId: z.string(), connectionId: z.string() }),
  z.object({ type: z.literal('ATTACH_KNOWLEDGE_SOURCE'), projectId: z.string(), id: z.string(), name: z.string(), origin: KnowledgeSourceOriginSchema, ref: z.string() }),
  z.object({ type: z.literal('DETACH_KNOWLEDGE_SOURCE'), projectId: z.string(), sourceId: z.string() }),
  z.object({ type: z.literal('ACTIVATE_AGENT'),          projectId: z.string(), agentId: z.string() }),
  z.object({ type: z.literal('DEACTIVATE_AGENT'),        projectId: z.string(), agentId: z.string() }),
  z.object({ type: z.literal('ENABLE_WORK_AREA'),        projectId: z.string(), areaId: z.string() }),
  z.object({ type: z.literal('DISABLE_WORK_AREA'),       projectId: z.string(), areaId: z.string() }),
  z.object({ type: z.literal('CONFIGURE_COLLABORATION_FLOW'), teamId: z.string(), flow: AgentCollaborationFlowSchema }),
  z.object({ type: z.literal('REMOVE_COLLABORATION_FLOW'),    teamId: z.string(), flowId: z.string() }),
  z.object({ type: z.literal('TOGGLE_QUALITY_METRIC'),        teamId: z.string(), metricId: z.string() }),
  z.object({ type: z.literal('UPDATE_EXECUTION_SETTINGS'),    teamId: z.string(), patch: ExecutionSettingsSchema.partial() }),
  z.object({ type: z.literal('UPDATE_COMMUNICATION_SETTINGS'), teamId: z.string(), patch: CommunicationSettingsSchema.partial() }),
]);

export const TeamCommandContract = defineInboundContract({
  id: 'team.command',
  version: 1,
  input: TeamCommand,
});

export type TeamCommand = z.infer<typeof TeamCommand>;
